// Fonction serverless Vercel : régénère le PDF d'une facture finalisée (à
// partir des données stockées), pour visualisation/récupération au back-office.
// Réservée aux admins.
import { readBody, requireAdmin } from './_lib/admin-auth.js'
import { facturePayments, facturePdf } from './_lib/facture-doc.js'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Méthode non autorisée' })
    return
  }
  const supabase = await requireAdmin(req, res)
  if (!supabase) return

  const { factureId } = readBody(req)
  if (!factureId) {
    res.status(400).json({ error: 'factureId manquant' })
    return
  }
  const { data: f, error: fErr } = await supabase
    .from('factures')
    .select('*')
    .eq('id', factureId)
    .maybeSingle()
  if (fErr || !f) {
    res.status(404).json({ error: 'Facture introuvable' })
    return
  }
  if (f.status === 'draft' || !f.reference) {
    res.status(400).json({ error: 'Cette facture est un brouillon : utilisez l’aperçu.' })
    return
  }

  const pdf = await facturePdf(supabase, f, {
    reference: f.reference,
    payments: await facturePayments(supabase, f.id),
  })
  res.status(200).json({ ok: true, pdf: Buffer.from(pdf).toString('base64') })
}
