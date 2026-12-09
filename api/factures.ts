// Factures (admin) — un seul endpoint pour les factures liées à une
// réservation ET les factures saisies à la main. Actions :
//  - preview  : PDF d'aperçu, rien n'est enregistré ni numéroté ;
//  - save     : enregistre / met à jour un BROUILLON (sans numéro) ;
//  - download : finalise (numéro FAC-… ou numéro repris) et renvoie le PDF,
//               sans e-mail ;
//  - send     : finalise si besoin et envoie la facture par e-mail ;
//  - delete   : supprime un brouillon.
// Prix saisis en TTC (taux de TVA par ligne). « Déjà réglée » enregistre le
// paiement à la finalisation. Une facture finalisée liée à une réservation
// fixe le montant de cette réservation.
import type { SupabaseClient } from '@supabase/supabase-js'
import { eur } from './_lib/devis-pdf.js'
import { fetchOrgSettings } from './_lib/org-settings.js'
import { computeInvoice } from './_lib/invoice-lines.js'
import type { TtcLine } from './_lib/invoice-lines.js'
import { readBody, requireAdmin } from './_lib/admin-auth.js'
import { applyDocumentTotal } from './_lib/reservation-amount.js'
import { facturePayments, facturePdf } from './_lib/facture-doc.js'
import type { PaymentLite } from './_lib/facture-doc.js'

const RESEND_API_KEY = process.env.RESEND_API_KEY as string
const RESEND_FROM = process.env.RESEND_FROM as string

const ACTIONS = ['preview', 'save', 'download', 'send', 'delete']
const METHODS = ['especes', 'virement', 'cb', 'cheque', 'autre']
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>

const today = () => new Date().toISOString().slice(0, 10)

async function load(supabase: SupabaseClient, table: string, id: string): Promise<Row | null> {
  const { data } = await supabase.from(table).select('*').eq('id', id).maybeSingle()
  return data
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Méthode non autorisée' })
    return
  }
  const supabase = await requireAdmin(req, res)
  if (!supabase) return
  const body = readBody(req)
  const action = String(body.action || '')
  if (!ACTIONS.includes(action)) {
    res.status(400).json({ error: 'Action inconnue' })
    return
  }

  const existing = body.factureId ? await load(supabase, 'factures', body.factureId) : null
  if (body.factureId && !existing) {
    res.status(404).json({ error: 'Facture introuvable' })
    return
  }

  if (action === 'delete') {
    if (!existing || existing.status !== 'draft') {
      res.status(400).json({ error: 'Seul un brouillon peut être supprimé.' })
      return
    }
    const { error } = await supabase.from('factures').delete().eq('id', existing.id)
    res.status(error ? 500 : 200).json(error ? { error: error.message } : { ok: true })
    return
  }

  const reservationId: string | null = existing?.reservation_id ?? body.reservationId ?? null
  const resa = reservationId ? await load(supabase, 'reservations', reservationId) : null
  if (reservationId && !resa) {
    res.status(404).json({ error: 'Réservation introuvable' })
    return
  }

  // ----------------------------------------------------- Ligne de facture
  let f: Row
  let pendingPayment: PaymentLite | null = null
  if (existing && existing.status === 'final') {
    // Une facture finalisée ne se modifie pas ici : on peut seulement l'envoyer.
    if (action !== 'send') {
      res.status(400).json({ error: 'Cette facture est déjà finalisée.' })
      return
    }
    f = existing
  } else {
    const lines = Array.isArray(body.lines) ? (body.lines as TtcLine[]) : []
    if (lines.length === 0) {
      res.status(400).json({ error: 'Ajoutez au moins une ligne.' })
      return
    }
    const clientName = String(body.clientName ?? '').trim() || resa?.billing_name || resa?.client_name || ''
    const clientEmail = String(body.clientEmail ?? '').trim() || resa?.billing_email || resa?.client_email || ''
    if (!clientName) {
      res.status(400).json({ error: 'Le nom du client est requis.' })
      return
    }
    const payment = body.payment
    if (payment && !METHODS.includes(payment.method)) {
      res.status(400).json({ error: 'Mode de règlement invalide.' })
      return
    }
    const inv = computeInvoice(lines)
    const issuedAt = ISO_DATE.test(String(body.issuedAt || '')) ? String(body.issuedAt) : today()
    f = {
      ...(existing ?? {}),
      reservation_id: resa?.id ?? null,
      client_name: clientName,
      client_email: clientEmail || null,
      client_address: String(body.clientAddress ?? '').trim() || existing?.client_address || null,
      lines: inv.lines,
      total_ht: inv.totalHt,
      vat_rate: inv.mainRate,
      total_ttc: inv.totalTtc,
      issued_at: issuedAt,
      due_days: Number(body.dueDays) || 30,
      note: body.note ? String(body.note) : null,
      draft_payment: payment
        ? { method: payment.method, paid_at: ISO_DATE.test(String(payment.paid_at || '')) ? payment.paid_at : issuedAt }
        : null,
      updated_at: new Date().toISOString(),
    }
    if (f.draft_payment) {
      pendingPayment = { amount: inv.totalTtc, method: f.draft_payment.method, paid_at: f.draft_payment.paid_at }
    }
    if (action !== 'preview' && action !== 'save' && !(inv.totalTtc > 0)) {
      res.status(400).json({ error: 'Le total de la facture doit être supérieur à 0.' })
      return
    }
  }

  // ----------------------------------------------------------- Aperçu
  if (action === 'preview') {
    const label = String(body.reference || '').trim() || 'FACTURE (aperçu)'
    const pdf = await facturePdf(supabase, f, {
      reference: label,
      payments: pendingPayment ? [pendingPayment] : [],
    })
    res.status(200).json({ ok: true, preview: true, pdf: Buffer.from(pdf).toString('base64') })
    return
  }

  // --------------------------------------------------------- Brouillon
  if (action === 'save') {
    const row: Row = { ...f, status: 'draft', reference: null }
    delete row.id
    delete row.created_at
    const q = existing
      ? supabase.from('factures').update(row).eq('id', existing.id).select('id').single()
      : supabase.from('factures').insert(row).select('id').single()
    const { data, error } = await q
    if (error || !data) {
      res.status(500).json({ error: error?.message || 'Enregistrement impossible' })
      return
    }
    res.status(200).json({ ok: true, id: data.id })
    return
  }

  // ------------------------------------------- Finalisation (download / send)
  if (action === 'send') {
    if (!RESEND_API_KEY || !RESEND_FROM) {
      res.status(500).json({ error: 'Configuration email manquante (RESEND).' })
      return
    }
    if (!f.client_email) {
      res.status(400).json({ error: "Une adresse e-mail est nécessaire pour l'envoi." })
      return
    }
  }

  const now = new Date().toISOString()
  let id: string = existing?.id
  let reference: string = existing?.status === 'final' ? existing.reference : ''
  let warning: string | undefined

  if (!reference) {
    // Numéro repris (facture émise hors site) ou suite automatique.
    reference = String(body.reference || '').trim()
    if (reference) {
      const { data: dup } = await supabase
        .from('factures')
        .select('id')
        .eq('reference', reference)
        .maybeSingle()
      if (dup && dup.id !== existing?.id) {
        res.status(409).json({ error: `Le numéro ${reference} existe déjà.` })
        return
      }
    } else {
      const { data: ref, error: refErr } = await supabase.rpc('next_facture_reference')
      if (refErr || !ref) {
        res.status(500).json({ error: 'Numérotation de la facture impossible' })
        return
      }
      reference = ref as string
    }
    const row: Row = { ...f, status: 'final', reference, draft_payment: null }
    delete row.id
    delete row.created_at
    const q = existing
      ? supabase.from('factures').update(row).eq('id', existing.id).select('id').single()
      : supabase.from('factures').insert(row).select('id').single()
    const { data, error } = await q
    if (error || !data) {
      const dupe = error?.code === '23505'
      res
        .status(dupe ? 409 : 500)
        .json({ error: dupe ? `Le numéro ${reference} existe déjà.` : error?.message || 'Enregistrement impossible' })
      return
    }
    id = data.id
    f = { ...row, id }

    if (pendingPayment) {
      const { error: payErr } = await supabase.from('facture_payments').insert({
        facture_id: id,
        amount: pendingPayment.amount,
        method: pendingPayment.method,
        paid_at: pendingPayment.paid_at,
        note: 'Enregistré à la création de la facture',
      })
      if (payErr) warning = `Le règlement n'a pas pu être enregistré : ${payErr.message}`
    }
    if (resa) {
      const err = await applyDocumentTotal(supabase, resa.id, {
        totalHt: Number(f.total_ht) || 0,
        totalTtc: Number(f.total_ttc) || 0,
      })
      if (err) warning = `Le montant de la réservation n'a pas pu être mis à jour : ${err}`
    }
  }

  const payments = await facturePayments(supabase, id)
  const pdfBytes = await facturePdf(supabase, f, { reference, payments })
  const pdfBase64 = Buffer.from(pdfBytes).toString('base64')

  if (action === 'download') {
    res.status(200).json({ ok: true, id, reference, pdf: pdfBase64, warning })
    return
  }

  const org = await fetchOrgSettings(supabase)
  const html = `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#111">
    <div style="background:#c79c37;padding:20px;text-align:center">
      <h1 style="margin:0;color:#fff;font-size:22px;letter-spacing:2px">FAIRY HOUSE</h1>
    </div>
    <div style="padding:24px">
      <p>Bonjour ${f.client_name},</p>
      <p style="line-height:1.6;color:#333">
        Veuillez trouver ci-joint votre facture <strong>${reference}</strong>.
      </p>
      <p style="font-size:16px"><strong>Total TTC : ${eur(Number(f.total_ttc) || 0)}</strong></p>
      ${f.note ? `<p style="color:#555">${String(f.note).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string).replace(/\n/g, '<br/>')}</p>` : ''}
      <p style="line-height:1.6;color:#333">
        Pour toute question : ${org.contactEmail} · ${org.contactPhone}
      </p>
      <p style="margin-top:20px">Bien à vous,<br/><strong>Fairy House</strong></p>
    </div>
  </div>`
  const send = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: RESEND_FROM,
      to: [f.client_email],
      subject: `Votre facture Fairy House — ${reference}`,
      html,
      attachments: [{ filename: `${reference}.pdf`, content: pdfBase64 }],
    }),
  })
  if (!send.ok) {
    const detail = await send.text()
    res
      .status(502)
      .json({ error: `Facture ${reference} finalisée, mais l'envoi a échoué : ${detail}`, id, reference })
    return
  }
  await supabase.from('factures').update({ sent_at: now }).eq('id', id)
  res.status(200).json({ ok: true, id, reference, warning })
}
