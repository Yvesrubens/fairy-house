import { describe, it, expect, vi, beforeEach } from 'vitest'
import { PDFDocument } from 'pdf-lib'
import { buildGiftPdf, giftBuyerEmail } from '../../api/_lib/gift'

// Bon cadeau « événement » : le montant est fixé par le serveur d'après
// l'événement, et le nom de l'événement figure sur le bon.

const ev = {
  id: 'ev1',
  title: 'Stage Tarot & Lune',
  event_date: '2099-05-10',
  published: true,
  reservation_type: 'interne',
  event_price_ttc: 280,
  accommodation_tente_ttc: 60,
  accommodation_chambre_ttc: 0,
  shuttle_enabled: true,
  shuttle_price_ttc: 15,
}

let inserted: Record<string, unknown>[] = []
let stripeArgs: Record<string, unknown> | null = null

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from(table: string) {
      let filterId: unknown = null
      const b = {
        select: () => b,
        eq: (_c: string, v: unknown) => {
          filterId = v
          return table === 'gift_vouchers' ? Promise.resolve({ error: null }) : b
        },
        maybeSingle: () => Promise.resolve({ data: filterId === ev.id ? ev : null, error: null }),
        insert: (row: Record<string, unknown>) => {
          inserted.push(row)
          return { select: () => ({ single: () => Promise.resolve({ data: { id: 'v1', code: 'FH-TEST' }, error: null }) }) }
        },
        update: () => b,
      }
      return b
    },
  }),
}))

vi.mock('stripe', () => ({
  default: class {
    checkout = {
      sessions: {
        create: async (args: Record<string, unknown>) => {
          stripeArgs = args
          return { id: 'cs_1', url: 'https://stripe.test/pay' }
        },
      },
    }
  },
}))

process.env.STRIPE_SECRET_KEY = 'sk_test'
process.env.SUPABASE_SERVICE_ROLE_KEY = 'srv'
process.env.SUPABASE_URL = 'http://db'

async function call(body: Record<string, unknown>) {
  const { default: handler } = await import('../../api/gift-checkout')
  let status = 0
  let json: Record<string, unknown> = {}
  const res = {
    status(s: number) {
      status = s
      return res
    },
    json(j: Record<string, unknown>) {
      json = j
    },
  }
  await handler(
    {
      method: 'POST',
      headers: { origin: 'https://site' },
      body: {
        buyerName: 'Alice',
        buyerEmail: 'alice@example.com',
        successUrl: 'https://site/ok',
        cancelUrl: 'https://site/ko',
        ...body,
      },
    },
    res,
  )
  return { status, json }
}

describe('bon cadeau événement', () => {
  beforeEach(() => {
    inserted = []
    stripeArgs = null
  })

  it('montant fixé par le serveur (inscription + tente), montant client ignoré', async () => {
    const r = await call({ eventId: 'ev1', accommodation: 'tente', amount: 1 })
    expect(r.status).toBe(200)
    expect(inserted[0]).toMatchObject({
      amount: 340,
      balance: 340,
      event_id: 'ev1',
      event_title: 'Stage Tarot & Lune (hébergement en tente)',
    })
    const li = (stripeArgs!.line_items as { price_data: { unit_amount: number } }[])[0]
    expect(li.price_data.unit_amount).toBe(34000)
  })

  it('hébergement non proposé : refusé', async () => {
    const r = await call({ eventId: 'ev1', accommodation: 'chambre' })
    expect(r.status).toBe(400)
    expect(inserted).toHaveLength(0)
  })

  it('événement inconnu : refusé', async () => {
    const r = await call({ eventId: 'nope' })
    expect(r.status).toBe(400)
  })

  it('bon montant libre inchangé', async () => {
    const r = await call({ amount: 120 })
    expect(r.status).toBe(200)
    expect(inserted[0]).toMatchObject({ amount: 120 })
    expect(inserted[0].event_id).toBeUndefined()
  })

  it('PDF et e-mail mentionnent l’événement', async () => {
    const v = {
      code: 'FH-TEST',
      amount: 340,
      buyer_name: 'Alice',
      recipient_name: 'Bob',
      message: 'Bon stage !',
      expires_at: '2027-12-07',
      event_title: 'Stage Tarot & Lune (hébergement en tente)',
    }
    const pdf = await buildGiftPdf(v, { headerJpg: new Uint8Array() })
    expect((await PDFDocument.load(pdf)).getPageCount()).toBe(1)
    expect(giftBuyerEmail(v).html).toContain('Stage Tarot &amp; Lune')
  })
})
