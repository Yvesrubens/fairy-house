// Achat d'un bon cadeau (public) : crée le bon « en attente » puis une session
// Stripe Checkout. Le bon devient actif et est envoyé par e-mail une fois le
// paiement confirmé par le webhook Stripe (api/stripe-webhook.ts).
import { createClient } from '@supabase/supabase-js'
import Stripe from 'stripe'
import { GIFT_MAX, GIFT_MIN, newGiftCode, parseGiftAmount } from './_lib/gift.js'
import { eventQuote } from './_lib/server-pricing.js'

const SUPABASE_URL = process.env.SUPABASE_URL as string
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY as string
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY as string

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const clean = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max)

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Méthode non autorisée' })
    return
  }
  if (!STRIPE_SECRET_KEY || !SUPABASE_SERVICE_ROLE_KEY) {
    res.status(500).json({ error: 'Configuration paiement manquante.' })
    return
  }
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

  // Bon « événement » : le montant est fixé par le serveur d'après la
  // configuration de l'événement (jamais le montant envoyé par le navigateur).
  let amount: number | null
  let eventId: string | null = null
  let eventTitle: string | null = null
  if (body.eventId) {
    const { data: ev } = await supabase
      .from('events')
      .select(
        'id,title,event_date,published,reservation_type,event_price_ttc,accommodation_tente_ttc,accommodation_chambre_ttc,shuttle_enabled,shuttle_price_ttc',
      )
      .eq('id', String(body.eventId))
      .maybeSingle()
    const today = new Date().toISOString().slice(0, 10)
    if (
      !ev ||
      !ev.published ||
      ev.reservation_type === 'externe' ||
      !ev.event_date ||
      String(ev.event_date).slice(0, 10) < today
    ) {
      res.status(400).json({ error: 'Cet événement n’est pas disponible en bon cadeau.' })
      return
    }
    const acc = ['tente', 'chambre'].includes(body.accommodation) ? String(body.accommodation) : 'aucun'
    const accPrice =
      acc === 'tente' ? ev.accommodation_tente_ttc : acc === 'chambre' ? ev.accommodation_chambre_ttc : 0
    if (acc !== 'aucun' && !(Number(accPrice) > 0)) {
      res.status(400).json({ error: 'Cet hébergement n’est pas proposé pour cet événement.' })
      return
    }
    const q = eventQuote(ev, { accommodation: acc, shuttle: false })
    if (!(q.totalTtc > 0)) {
      res.status(400).json({ error: 'Cet événement n’a pas de tarif en ligne.' })
      return
    }
    amount = q.totalTtc
    eventId = ev.id
    eventTitle =
      ev.title +
      (acc === 'tente' ? ' (hébergement en tente)' : acc === 'chambre' ? ' (chambre partagée)' : '')
  } else {
    amount = parseGiftAmount(body.amount)
    if (amount == null) {
      res.status(400).json({ error: `Le montant doit être un nombre entier entre ${GIFT_MIN} et ${GIFT_MAX} €.` })
      return
    }
  }
  const buyerName = clean(body.buyerName, 80)
  const buyerEmail = clean(body.buyerEmail, 160).toLowerCase()
  const recipientName = clean(body.recipientName, 80)
  const message = clean(body.message, 300)
  if (!buyerName || !EMAIL_RE.test(buyerEmail)) {
    res.status(400).json({ error: 'Merci d’indiquer votre nom et une adresse e-mail valide.' })
    return
  }

  const { successUrl, cancelUrl } = body
  const origin = req.headers.origin || ''
  if (
    !successUrl ||
    !cancelUrl ||
    (origin && (!String(successUrl).startsWith(origin) || !String(cancelUrl).startsWith(origin)))
  ) {
    res.status(400).json({ error: 'URLs de retour invalides.' })
    return
  }

  // Numéro unique (nouvel essai en cas de collision, très improbable).
  let voucher: { id: string; code: string } | null = null
  for (let i = 0; i < 5 && !voucher; i++) {
    const { data, error } = await supabase
      .from('gift_vouchers')
      .insert({
        code: newGiftCode(),
        amount,
        balance: amount,
        buyer_name: buyerName,
        buyer_email: buyerEmail,
        recipient_name: recipientName || null,
        message: message || null,
        status: 'pending',
        ...(eventId ? { event_id: eventId, event_title: eventTitle } : {}),
      })
      .select('id, code')
      .single()
    if (!error && data) voucher = data
    else if (error && error.code !== '23505') {
      console.error('gift-checkout insert error', error)
      res.status(500).json({ error: 'Impossible de créer le bon cadeau.' })
      return
    }
  }
  if (!voucher) {
    res.status(500).json({ error: 'Impossible de créer le bon cadeau.' })
    return
  }

  const stripe = new Stripe(STRIPE_SECRET_KEY)
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: 'eur',
          unit_amount: Math.round(amount * 100),
          product_data: {
            name: eventTitle
              ? `Bon cadeau Fairy House — ${eventTitle}`.slice(0, 250)
              : `Bon cadeau Fairy House — ${amount} €`,
            description: recipientName ? `Pour ${recipientName}` : undefined,
          },
        },
      },
    ],
    success_url: successUrl,
    cancel_url: cancelUrl,
    client_reference_id: voucher.id,
    metadata: { kind: 'gift', voucherId: voucher.id },
    customer_email: buyerEmail,
  })

  await supabase.from('gift_vouchers').update({ stripe_session_id: session.id }).eq('id', voucher.id)

  res.status(200).json({ url: session.url })
}
