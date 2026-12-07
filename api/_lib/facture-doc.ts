// PDF d'une facture à partir d'une ligne `factures` (finalisée, brouillon ou
// aperçu) : ventilation TVA, mention de règlement (« acquittée » / acompte),
// RIB masqué si soldée, date d'émission réelle, référence de réservation.
import type { SupabaseClient } from '@supabase/supabase-js'
import { buildDevisPdf } from './devis-pdf.js'
import { fetchOrgSettings } from './org-settings.js'
import { totalsFromStored } from './invoice-lines.js'

const METHOD_LABELS: Record<string, string> = {
  especes: 'espèces',
  virement: 'virement',
  cb: 'carte bancaire',
  cheque: 'chèque',
  autre: 'autre',
}
const fmtDate = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-')
  return `${d}/${m}/${y}`
}
const eurFr = (n: number) =>
  n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'

export interface PaymentLite {
  amount: number
  method: string
  paid_at: string
}

/** Paiements enregistrés d'une facture finalisée. */
export async function facturePayments(supabase: SupabaseClient, factureId: string): Promise<PaymentLite[]> {
  const { data } = await supabase
    .from('facture_payments')
    .select('amount, method, paid_at')
    .eq('facture_id', factureId)
    .order('paid_at', { ascending: true })
  return (data ?? []) as PaymentLite[]
}

export async function facturePdf(
  supabase: SupabaseClient,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  f: Record<string, any>,
  opts: { reference: string; payments: PaymentLite[] },
): Promise<Uint8Array> {
  const org = await fetchOrgSettings(supabase)
  const lines = (Array.isArray(f.lines) ? f.lines : []) as {
    designation: string
    qty: number
    unitPrice: number
    vatRate?: number
    unitPriceTtc?: number
  }[]
  const { vatBreakdown } = totalsFromStored(lines)

  const totalTtc = Number(f.total_ttc) || 0
  const paid = Math.round(opts.payments.reduce((s, p) => s + Number(p.amount), 0) * 100) / 100
  const remaining = Math.round(Math.max(0, totalTtc - paid) * 100) / 100
  const isPaid = paid > 0 && remaining <= 0
  let payNote = ''
  if (isPaid) {
    const last = opts.payments[opts.payments.length - 1]
    const modes = [...new Set(opts.payments.map((p) => METHOD_LABELS[p.method] ?? p.method))].join(', ')
    payNote = `Facture acquittée le ${fmtDate(last.paid_at)} (${modes}).`
  } else if (paid > 0) {
    payNote = `Déjà réglé : ${eurFr(paid)} — reste à régler : ${eurFr(remaining)}.`
  }
  const note = [f.note ? String(f.note) : '', payNote].filter(Boolean).join(' ')

  let reservationRef = ''
  if (f.reservation_id) {
    const { data: resa } = await supabase
      .from('reservations')
      .select('reference')
      .eq('id', f.reservation_id)
      .maybeSingle()
    reservationRef = resa?.reference ?? ''
  }

  return buildDevisPdf({
    reference: opts.reference,
    reservationRef,
    issueDate: f.issued_at || f.created_at || null,
    clientName: f.client_name || '',
    clientEmail: f.client_email || '',
    clientAddress: f.client_address || undefined,
    lines: lines.map((l) => ({ designation: l.designation, qty: l.qty, unitPrice: l.unitPrice })),
    totalHt: Number(f.total_ht) || 0,
    vatBreakdown,
    totalTtc,
    validityDays: Number(f.due_days) || 30,
    note: note || undefined,
    docType: 'facture',
    // Coordonnées bancaires inutiles sur une facture déjà acquittée.
    rib: isPaid ? undefined : org.rib,
    issuer: {
      email: org.contactEmail,
      phone: org.contactPhone,
      address: org.address,
      siret: org.siret,
      tva: org.tva,
    },
  })
}
