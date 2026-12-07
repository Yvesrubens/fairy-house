// @vitest-environment node
// Tests d'intégration des endpoints /api/devis et /api/factures sur une base
// Supabase simulée en mémoire : brouillons sans numéro, finalisation
// (numérotation, paiement « déjà réglée »), mise à jour du montant de la
// réservation, numéro en double refusé, suppression des seuls brouillons.
// (Hors de src/ : non vérifié par `tsc -b`, qui n'a pas les types Node.)
import { beforeEach, describe, expect, it, vi } from 'vitest'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>
let db: Record<string, Row[]>
let seq: Record<string, number>

function builder(table: string) {
  let op: 'select' | 'insert' | 'update' | 'delete' = 'select'
  let payload: Row | null = null
  const filters: ((r: Row) => boolean)[] = []
  const rows = () => (db[table] ??= [])
  const matched = () => rows().filter((r) => filters.every((f) => f(r)))
  const run = (): { data: unknown; error: unknown } => {
    if (op === 'insert') {
      const r = { id: `${table}-${rows().length + 1}`, created_at: '2026-12-07T10:00:00Z', ...payload }
      if (table === 'factures' && r.reference && rows().some((x) => x.reference === r.reference)) {
        return { data: null, error: { code: '23505', message: 'duplicate' } }
      }
      rows().push(r)
      return { data: [r], error: null }
    }
    if (op === 'update') {
      const m = matched()
      m.forEach((r) => Object.assign(r, payload))
      return { data: m, error: null }
    }
    if (op === 'delete') {
      db[table] = rows().filter((r) => !filters.every((f) => f(r)))
      return { data: null, error: null }
    }
    return { data: matched(), error: null }
  }
  const b = {
    select: () => b,
    order: () => b,
    insert: (p: Row) => ((op = 'insert'), (payload = p), b),
    update: (p: Row) => ((op = 'update'), (payload = p), b),
    delete: () => ((op = 'delete'), b),
    eq: (c: string, v: unknown) => (filters.push((r) => r[c] === v), b),
    in: (c: string, v: unknown[]) => (filters.push((r) => v.includes(r[c])), b),
    maybeSingle: async () => {
      const { data, error } = run()
      return { data: (data as Row[] | null)?.[0] ?? null, error }
    },
    single: async () => {
      const { data, error } = run()
      return { data: (data as Row[] | null)?.[0] ?? null, error }
    },
    then: (res: (v: unknown) => unknown, rej?: (e: unknown) => unknown) => Promise.resolve(run()).then(res, rej),
  }
  return b
}

const fake = {
  from: (t: string) => builder(t),
  rpc: async (name: string) => {
    seq[name] = (seq[name] ?? 0) + 1
    const p = name === 'next_devis_reference' ? 'DEV' : 'FAC'
    return { data: `${p}-2026-${String(seq[name]).padStart(5, '0')}`, error: null }
  },
  auth: { getUser: async () => ({ data: { user: { id: 'admin-1' } }, error: null }) },
}
vi.mock('@supabase/supabase-js', () => ({ createClient: () => fake }))

const { default: factures } = await import('../../api/factures')
const { default: devis } = await import('../../api/devis')

async function call(handler: (req: unknown, res: unknown) => Promise<void>, body: Row) {
  let status = 200
  let json: Row = {}
  const res = {
    status(s: number) {
      status = s
      return res
    },
    json(j: Row) {
      json = j
      return res
    },
  }
  await handler({ method: 'POST', headers: { authorization: 'Bearer t' }, body }, res)
  return { status, json }
}

const resa = {
  id: 'resa-1',
  reference: 'RES-2026-0042',
  client_name: 'Laure Launaro',
  client_email: 'laure@example.com',
  amount: 1400,
  total_ttc: 1400,
  total_ht: 1272.73,
  payment_plan: 'split',
  arrival_date: '2027-03-10',
  price_override: false,
}

beforeEach(() => {
  db = { admins: [{ id: 'admin-1' }], reservations: [{ ...resa }], factures: [], devis: [], facture_payments: [] }
  seq = { next_facture_reference: 2 } // FAC-2026-00001 et 00002 déjà émises
})

const manualLines = [
  { designation: 'Stage burlesque', qty: 1, unitPriceTtc: 300, vatRate: 20 },
  { designation: 'Hébergement', qty: 2, unitPriceTtc: 50, vatRate: 10 },
]

describe('factures', () => {
  it('brouillon : enregistré sans numéro, puis finalisé avec le numéro suivant et le paiement', async () => {
    const saved = await call(factures, {
      action: 'save',
      clientName: 'Client sur place',
      lines: manualLines,
      issuedAt: '2026-08-15',
      payment: { method: 'especes', paid_at: '2026-08-15' },
    })
    expect(saved.status).toBe(200)
    expect(db.factures).toHaveLength(1)
    expect(db.factures[0]).toMatchObject({ status: 'draft', reference: null, total_ttc: 400 })
    expect(db.facture_payments).toHaveLength(0) // pas de paiement sur un brouillon

    const done = await call(factures, { action: 'download', factureId: saved.json.id, ...{ clientName: 'Client sur place', lines: manualLines, issuedAt: '2026-08-15', payment: { method: 'especes', paid_at: '2026-08-15' } } })
    expect(done.status).toBe(200)
    expect(done.json.reference).toBe('FAC-2026-00003')
    expect(typeof done.json.pdf).toBe('string')
    expect(db.factures).toHaveLength(1)
    expect(db.factures[0]).toMatchObject({ status: 'final', reference: 'FAC-2026-00003', draft_payment: null })
    expect(db.facture_payments).toEqual([
      expect.objectContaining({ facture_id: db.factures[0].id, amount: 400, method: 'especes', paid_at: '2026-08-15' }),
    ])
  })

  it('aperçu : rien n’est enregistré ni numéroté', async () => {
    const r = await call(factures, { action: 'preview', clientName: 'X', lines: manualLines })
    expect(r.status).toBe(200)
    expect(db.factures).toHaveLength(0)
    expect(seq.next_facture_reference).toBe(2)
  })

  it('facture sur réservation : le total devient le montant de la réservation (échéancier inclus)', async () => {
    const r = await call(factures, {
      action: 'download',
      reservationId: 'resa-1',
      lines: [{ designation: 'Séjour', qty: 1, unitPriceTtc: 1496, vatRate: 10 }],
    })
    expect(r.status).toBe(200)
    expect(db.reservations[0]).toMatchObject({
      amount: 1496,
      total_ttc: 1496,
      price_override: true,
      deposit_amount: 748,
      balance_amount: 748,
    })
    expect(db.factures[0]).toMatchObject({ client_name: 'Laure Launaro', client_email: 'laure@example.com' })
  })

  it('numéro repris déjà utilisé : refusé', async () => {
    db.factures.push({ id: 'f-old', reference: 'F2026-07-01', status: 'final' })
    const r = await call(factures, { action: 'download', clientName: 'X', lines: manualLines, reference: 'F2026-07-01' })
    expect(r.status).toBe(409)
  })

  it('seul un brouillon peut être supprimé', async () => {
    db.factures.push({ id: 'f-final', reference: 'FAC-2026-00001', status: 'final' })
    db.factures.push({ id: 'f-draft', reference: null, status: 'draft' })
    expect((await call(factures, { action: 'delete', factureId: 'f-final' })).status).toBe(400)
    expect((await call(factures, { action: 'delete', factureId: 'f-draft' })).status).toBe(200)
    expect(db.factures.map((f) => f.id)).toEqual(['f-final'])
  })

  it('une facture finalisée ne se modifie plus', async () => {
    db.factures.push({ id: 'f-final', reference: 'FAC-2026-00001', status: 'final' })
    const r = await call(factures, { action: 'save', factureId: 'f-final', clientName: 'X', lines: manualLines })
    expect(r.status).toBe(400)
  })
})

describe('devis', () => {
  const lines = [{ designation: 'Séjour', qty: 1, unitPriceTtc: 1496, vatRate: 10 }]

  it('brouillon puis téléchargement : numéro attribué à la finalisation, montant de la réservation mis à jour', async () => {
    const saved = await call(devis, { action: 'save', reservationId: 'resa-1', lines })
    expect(db.devis[0]).toMatchObject({ status: 'draft', reference: null, total_ttc: 1496 })
    expect(db.reservations[0].amount).toBe(1400) // un brouillon ne change rien

    const done = await call(devis, { action: 'download', devisId: saved.json.id, lines })
    expect(done.status).toBe(200)
    expect(done.json.reference).toBe('DEV-2026-00001')
    expect(db.devis).toHaveLength(1)
    expect(db.devis[0]).toMatchObject({ status: 'final', reference: 'DEV-2026-00001' })
    expect(db.devis[0].downloaded_at).toBeTruthy()
    expect(db.reservations[0]).toMatchObject({ amount: 1496, price_override: true })
  })

  it('« Appliquer à la réservation » pour un devis déjà envoyé (cas Laure Launaro)', async () => {
    db.devis.push({ id: 'd-old', reference: 'DEV-2026-00007', status: 'final', reservation_id: 'resa-1', total_ttc: 1496, total_ht: 1360 })
    const r = await call(devis, { action: 'apply', devisId: 'd-old' })
    expect(r.status).toBe(200)
    expect(db.reservations[0]).toMatchObject({ amount: 1496, total_ht: 1360, price_override: true })
  })

  it('un brouillon ne peut pas être appliqué à la réservation', async () => {
    db.devis.push({ id: 'd-draft', reference: null, status: 'draft', reservation_id: 'resa-1', total_ttc: 1 })
    expect((await call(devis, { action: 'apply', devisId: 'd-draft' })).status).toBe(400)
    expect(db.reservations[0].amount).toBe(1400)
  })
})
