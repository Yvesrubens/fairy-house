// Devis (admin) — un seul endpoint, plusieurs actions :
//  - preview  : PDF d'aperçu, rien n'est enregistré ni numéroté ;
//  - save     : enregistre / met à jour un BROUILLON (sans numéro) ;
//  - download : finalise (numéro DEV-…) et renvoie le PDF, sans e-mail ;
//  - send     : finalise si besoin et envoie le PDF au client par e-mail ;
//  - pdf      : PDF d'un devis finalisé ;
//  - apply    : applique le total d'un devis finalisé à la réservation ;
//  - delete   : supprime un brouillon.
// Prix saisis en TTC (taux de TVA par ligne). À la finalisation, le total du
// devis devient le montant de la réservation.
import type { SupabaseClient } from '@supabase/supabase-js'
import { buildDevisPdf, eur } from './_lib/devis-pdf.js'
import { fetchOrgSettings } from './_lib/org-settings.js'
import { computeInvoice, totalsFromStored } from './_lib/invoice-lines.js'
import type { TtcLine } from './_lib/invoice-lines.js'
import { readBody, requireAdmin } from './_lib/admin-auth.js'
import { applyDocumentTotal } from './_lib/reservation-amount.js'

const RESEND_API_KEY = process.env.RESEND_API_KEY as string
const RESEND_FROM = process.env.RESEND_FROM as string

const ACTIONS = ['preview', 'save', 'download', 'send', 'pdf', 'apply', 'delete']

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>

async function loadDevis(supabase: SupabaseClient, id: string): Promise<Row | null> {
  const { data } = await supabase.from('devis').select('*').eq('id', id).maybeSingle()
  return data
}

async function loadReservation(supabase: SupabaseClient, id: string): Promise<Row | null> {
  const { data } = await supabase.from('reservations').select('*').eq('id', id).maybeSingle()
  return data
}

/** PDF d'un devis à partir de ses lignes enregistrées. */
async function pdfFor(supabase: SupabaseClient, d: Row, reference: string, resaRef: string) {
  const org = await fetchOrgSettings(supabase)
  const lines = (Array.isArray(d.lines) ? d.lines : []) as Row[]
  const { vatBreakdown } = totalsFromStored(lines as never)
  return buildDevisPdf({
    reference,
    reservationRef: resaRef,
    clientName: d.client_name || '',
    clientEmail: d.client_email || '',
    clientAddress: d.client_address || undefined,
    lines: lines.map((l) => ({ designation: l.designation, qty: l.qty, unitPrice: l.unitPrice })),
    totalHt: Number(d.total_ht) || 0,
    vatBreakdown,
    totalTtc: Number(d.total_ttc) || 0,
    validityDays: Number(d.validity_days) || 30,
    note: d.note || undefined,
    rib: org.rib,
    issueDate: d.finalized_at || null,
    issuer: {
      email: org.contactEmail,
      phone: org.contactPhone,
      address: org.address,
      siret: org.siret,
      tva: org.tva,
    },
  })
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

  // ---------------------------------------------- Actions sur un devis existant
  if (action === 'pdf' || action === 'apply' || action === 'delete') {
    const d = body.devisId ? await loadDevis(supabase, body.devisId) : null
    if (!d) {
      res.status(404).json({ error: 'Devis introuvable' })
      return
    }
    if (action === 'delete') {
      if (d.status !== 'draft') {
        res.status(400).json({ error: 'Seul un brouillon peut être supprimé.' })
        return
      }
      const { error } = await supabase.from('devis').delete().eq('id', d.id)
      res.status(error ? 500 : 200).json(error ? { error: error.message } : { ok: true })
      return
    }
    if (d.status !== 'final') {
      res.status(400).json({ error: "Ce devis est un brouillon : finalisez-le d'abord." })
      return
    }
    if (action === 'apply') {
      if (!d.reservation_id) {
        res.status(400).json({ error: "Ce devis n'est lié à aucune réservation." })
        return
      }
      const err = await applyDocumentTotal(supabase, d.reservation_id, {
        totalHt: Number(d.total_ht) || 0,
        totalTtc: Number(d.total_ttc) || 0,
      })
      res.status(err ? 500 : 200).json(err ? { error: err } : { ok: true })
      return
    }
    const resa = d.reservation_id ? await loadReservation(supabase, d.reservation_id) : null
    const pdf = await pdfFor(supabase, d, d.reference, resa?.reference ?? '')
    res.status(200).json({ ok: true, pdf: Buffer.from(pdf).toString('base64') })
    return
  }

  // ------------------------- Aperçu / brouillon / finalisation à partir du formulaire
  const existing = body.devisId ? await loadDevis(supabase, body.devisId) : null
  if (body.devisId && !existing) {
    res.status(404).json({ error: 'Devis introuvable' })
    return
  }
  const reservationId: string | undefined = existing?.reservation_id || body.reservationId
  const resa = reservationId ? await loadReservation(supabase, reservationId) : null
  if (!resa) {
    res.status(404).json({ error: 'Réservation introuvable' })
    return
  }

  // Un devis déjà finalisé ne se modifie plus : on peut seulement l'envoyer.
  let d: Row
  if (existing && existing.status === 'final') {
    if (action !== 'send') {
      res.status(400).json({ error: 'Ce devis est déjà finalisé.' })
      return
    }
    d = existing
  } else {
    const lines = Array.isArray(body.lines) ? (body.lines as TtcLine[]) : []
    if (lines.length === 0) {
      res.status(400).json({ error: 'Ajoutez au moins une ligne.' })
      return
    }
    const inv = computeInvoice(lines)
    d = {
      ...(existing ?? {}),
      reservation_id: resa.id,
      client_name: resa.billing_name || resa.client_name,
      client_email: resa.billing_email || resa.client_email,
      lines: inv.lines,
      total_ht: inv.totalHt,
      vat_rate: inv.mainRate,
      total_ttc: inv.totalTtc,
      validity_days: Number(body.validityDays) || 30,
      note: body.note ? String(body.note) : null,
      updated_at: new Date().toISOString(),
    }
    if (action !== 'preview' && action !== 'save' && !(inv.totalTtc > 0)) {
      res.status(400).json({ error: 'Le total du devis doit être supérieur à 0.' })
      return
    }
  }

  if (action === 'preview') {
    const pdf = await pdfFor(supabase, d, 'DEVIS (aperçu)', resa.reference)
    res.status(200).json({ ok: true, preview: true, pdf: Buffer.from(pdf).toString('base64') })
    return
  }

  if (action === 'save') {
    const row: Row = { ...d, status: 'draft', reference: null }
    delete row.id
    delete row.created_at
    const q = existing
      ? supabase.from('devis').update(row).eq('id', existing.id).select('id').single()
      : supabase.from('devis').insert(row).select('id').single()
    const { data, error } = await q
    if (error || !data) {
      res.status(500).json({ error: error?.message || 'Enregistrement impossible' })
      return
    }
    res.status(200).json({ ok: true, id: data.id })
    return
  }

  // ---------------------------------------------- download / send : finalisation
  if (action === 'send' && (!RESEND_API_KEY || !RESEND_FROM)) {
    res.status(500).json({ error: 'Configuration email manquante (RESEND).' })
    return
  }
  let id: string = existing?.id
  let reference: string = existing?.status === 'final' ? existing.reference : ''
  const now = new Date().toISOString()
  if (!reference) {
    const { data: ref, error: refErr } = await supabase.rpc('next_devis_reference')
    if (refErr || !ref) {
      res.status(500).json({ error: 'Numérotation du devis impossible' })
      return
    }
    reference = ref as string
    const row: Row = { ...d, status: 'final', reference, finalized_at: now }
    delete row.id
    delete row.created_at
    const q = existing
      ? supabase.from('devis').update(row).eq('id', existing.id).select('id').single()
      : supabase.from('devis').insert(row).select('id').single()
    const { data, error } = await q
    if (error || !data) {
      res.status(500).json({ error: error?.message || 'Enregistrement impossible' })
      return
    }
    id = data.id
    d = { ...row, id }
    // Le devis finalisé fixe le montant de la réservation.
    const err = await applyDocumentTotal(supabase, resa.id, {
      totalHt: Number(d.total_ht) || 0,
      totalTtc: Number(d.total_ttc) || 0,
    })
    if (err) console.error('devis: mise à jour du montant de la réservation impossible', err)
  }

  const pdfBytes = await pdfFor(supabase, d, reference, resa.reference)
  const pdfBase64 = Buffer.from(pdfBytes).toString('base64')

  if (action === 'download') {
    await supabase.from('devis').update({ downloaded_at: now }).eq('id', id)
    res.status(200).json({ ok: true, id, reference, pdf: pdfBase64 })
    return
  }

  const org = await fetchOrgSettings(supabase)
  const validityDays = Number(d.validity_days) || 30
  const html = `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#111">
    <div style="background:#c79c37;padding:20px;text-align:center">
      <h1 style="margin:0;color:#fff;font-size:22px;letter-spacing:2px">FAIRY HOUSE</h1>
    </div>
    <div style="padding:24px">
      <p>Bonjour ${d.client_name},</p>
      <p style="line-height:1.6;color:#333">
        Veuillez trouver ci-joint votre devis <strong>${reference}</strong> pour votre
        séjour à la Fairy House. Il est valable ${validityDays} jours.
      </p>
      <p style="font-size:16px"><strong>Total TTC : ${eur(Number(d.total_ttc) || 0)}</strong></p>
      ${d.note ? `<p style="color:#555">${String(d.note).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string).replace(/\n/g, '<br/>')}</p>` : ''}
      <p style="line-height:1.6;color:#333">
        Pour toute question : ${org.contactEmail} · ${org.contactPhone}
      </p>
      <p style="margin-top:20px">Avec toute notre douceur,<br/><strong>L'équipe Fairy House</strong></p>
    </div>
  </div>`
  const send = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: RESEND_FROM,
      to: [d.client_email],
      subject: `Votre devis Fairy House — ${reference}`,
      html,
      attachments: [{ filename: `${reference}.pdf`, content: pdfBase64 }],
    }),
  })
  if (!send.ok) {
    const detail = await send.text()
    // Le devis reste finalisé (numéro attribué) : on peut le renvoyer plus tard.
    res.status(502).json({ error: `Devis ${reference} finalisé, mais l'envoi a échoué : ${detail}` })
    return
  }
  await supabase.from('devis').update({ sent_at: now }).eq('id', id)
  res.status(200).json({ ok: true, id, reference })
}
