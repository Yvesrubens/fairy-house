// Recalcul SERVEUR du prix d'une réservation avant paiement (Stripe).
// Le montant enregistré par le navigateur n'est jamais pris tel quel : on le
// recalcule à partir des données de référence (tarifs en base pour un séjour,
// configuration de l'événement pour une inscription).
//
// Module autonome (aucun import) : miroir de src/lib/booking.ts (computeQuote,
// splitPlan, pricesFromRow) et de src/lib/eventPricing.ts (computeEventQuote).
// La concordance est vérifiée par src/lib/serverPricing.test.ts.

const VAT_RATE = 10
const SPLIT_MIN_DAYS = 30

export interface Prices {
  litNuit: number
  linge: number
  pensionNuit: number
  maisonNuit: number
  taxeSejour: number
}

// Doit rester identique à DEFAULT_PRICES (src/lib/booking.ts).
export const DEFAULT_PRICES: Prices = { litNuit: 50, linge: 8, pensionNuit: 20, maisonNuit: 700, taxeSejour: 0 }

const round2 = (n: number) => Math.round(n * 100) / 100

export function pricesFromRow(
  row: Partial<Record<'lit_nuit_ttc' | 'linge_ttc' | 'pension_nuit_ttc' | 'maison_nuit_ttc' | 'taxe_sejour_nuit', unknown>> | null | undefined,
): Prices {
  const pick = (v: unknown, d: number) => {
    const n = Number(v)
    return v != null && v !== '' && Number.isFinite(n) && n >= 0 ? n : d
  }
  return {
    litNuit: pick(row?.lit_nuit_ttc, DEFAULT_PRICES.litNuit),
    linge: pick(row?.linge_ttc, DEFAULT_PRICES.linge),
    pensionNuit: pick(row?.pension_nuit_ttc, DEFAULT_PRICES.pensionNuit),
    maisonNuit: pick(row?.maison_nuit_ttc, DEFAULT_PRICES.maisonNuit),
    taxeSejour: pick(row?.taxe_sejour_nuit, DEFAULT_PRICES.taxeSejour),
  }
}

export function nights(arrival: string | null | undefined, departure: string | null | undefined): number {
  if (!arrival || !departure) return 0
  const a = Date.parse(arrival.slice(0, 10) + 'T00:00:00Z')
  const d = Date.parse(departure.slice(0, 10) + 'T00:00:00Z')
  if (Number.isNaN(a) || Number.isNaN(d) || d <= a) return 0
  return Math.round((d - a) / 86_400_000)
}

export interface Totals {
  totalHt: number
  totalTtc: number
}

export interface StayQuote extends Totals {
  quoteLines: { designation: string; qty: number; unitPrice: number; vatRate: number; unitPriceTtc: number }[]
  vatBreakdown: { rate: number; ht: number; vat: number; ttc: number }[]
}

/**
 * Miroir de computeQuote + storedQuote (tarifs TTC, HT recalculé ligne par
 * ligne ; taxe de séjour par adulte et par nuit, hors TVA).
 */
export function stayQuote(
  pers: number,
  nightsCount: number,
  opts: { linge?: boolean; pension?: boolean } | null | undefined,
  wholeHouse: boolean,
  prices: Prices,
  minors = 0,
): StayQuote {
  const lines: { label: string; qty: number; unitTtc: number; rate: number; ht: number; ttc: number }[] = []
  const add = (label: string, qty: number, unitTtc: number, rate = VAT_RATE) => {
    const ttc = round2(unitTtc * qty)
    const ht = rate === 0 ? ttc : round2(ttc / (1 + rate / 100))
    lines.push({ label, qty, unitTtc: round2(unitTtc), rate, ht, ttc })
  }
  if (wholeHouse) add('Maison complète (forfait)', nightsCount, prices.maisonNuit)
  else add('Séjour (nuitées)', pers * nightsCount, prices.litNuit)
  if (opts?.linge) add('Linge de maison', pers, prices.linge)
  if (opts?.pension) add('Pension complète', pers * nightsCount, prices.pensionNuit)
  const adults = Math.max(0, Math.floor(pers) - Math.max(0, Math.floor(Number(minors) || 0)))
  if (prices.taxeSejour > 0 && adults > 0 && nightsCount > 0) {
    add('Taxe de séjour', adults * nightsCount, prices.taxeSejour, 0)
  }

  let totalTtc = 0
  let totalHt = 0
  const byRate = new Map<number, { rate: number; ht: number; vat: number; ttc: number }>()
  for (const l of lines) {
    totalTtc = round2(totalTtc + l.ttc)
    totalHt = round2(totalHt + l.ht)
    const g = byRate.get(l.rate) ?? { rate: l.rate, ht: 0, vat: 0, ttc: 0 }
    g.ht = round2(g.ht + l.ht)
    g.ttc = round2(g.ttc + l.ttc)
    g.vat = round2(g.ttc - g.ht)
    byRate.set(l.rate, g)
  }
  return {
    totalHt,
    totalTtc,
    quoteLines: lines.map((l) => ({
      designation: l.label,
      qty: l.qty,
      unitPrice: l.rate === 0 ? l.unitTtc : Math.round((l.unitTtc / (1 + l.rate / 100)) * 10000) / 10000,
      vatRate: l.rate,
      unitPriceTtc: l.unitTtc,
    })),
    vatBreakdown: [...byRate.values()].sort((a, b) => b.rate - a.rate),
  }
}

export function stayTotals(
  pers: number,
  nightsCount: number,
  opts: { linge?: boolean; pension?: boolean } | null | undefined,
  wholeHouse: boolean,
  prices: Prices,
  minors = 0,
): Totals {
  const q = stayQuote(pers, nightsCount, opts, wholeHouse, prices, minors)
  return { totalHt: q.totalHt, totalTtc: q.totalTtc }
}

export interface EventPriceRow {
  event_price_ttc: number | null
  accommodation_tente_ttc: number | null
  accommodation_chambre_ttc: number | null
  shuttle_enabled: boolean | null
  shuttle_price_ttc: number | null
}

const DEFAULT_SHUTTLE_TTC = 15

// Doit rester identique à ACCOMMODATION_LABELS (src/lib/eventPricing.ts).
const ACCOMMODATION_LABELS: Record<string, string> = {
  tente: 'Hébergement — en tente',
  chambre: 'Hébergement — chambre mixte partagée',
}

export interface EventQuote extends Totals {
  // Lignes stockées sur la réservation (quote_lines) : PU HT, 1 unité.
  quoteLines: { designation: string; qty: number; unitPrice: number; vatRate: number }[]
  // TVA par taux (vat_breakdown), taux décroissant.
  vatBreakdown: { rate: number; ht: number; vat: number; ttc: number }[]
}

/** Miroir de computeEventQuote (animation 20 %, hébergement/navette 10 %). */
export function eventQuote(
  ev: EventPriceRow,
  choices: { accommodation: string | null | undefined; shuttle: boolean | null | undefined },
): EventQuote {
  const lines: { label: string; ttc: number; rate: number; ht: number; vat: number }[] = []
  const push = (label: string, ttc: number, rate: number) => {
    const t = round2(ttc)
    const ht = round2(t / (1 + rate / 100))
    lines.push({ label, ttc: t, rate, ht, vat: round2(t - ht) })
  }
  const eventPrice = ev.event_price_ttc ?? 0
  if (eventPrice > 0) push('Inscription événement', eventPrice, 20)
  const acc = choices.accommodation
  const accTtc =
    acc === 'tente' ? ev.accommodation_tente_ttc ?? 0 : acc === 'chambre' ? ev.accommodation_chambre_ttc ?? 0 : 0
  if (accTtc > 0 && (acc === 'tente' || acc === 'chambre')) push(ACCOMMODATION_LABELS[acc], accTtc, 10)
  const shuttlePrice = ev.shuttle_price_ttc ?? DEFAULT_SHUTTLE_TTC
  if (choices.shuttle && (ev.shuttle_enabled ?? false) && shuttlePrice > 0) {
    push('Navette gare de Nogent-sur-Vernisson (A/R)', shuttlePrice, 10)
  }

  const byRate = new Map<number, { rate: number; ht: number; vat: number; ttc: number }>()
  for (const l of lines) {
    const g = byRate.get(l.rate) ?? { rate: l.rate, ht: 0, vat: 0, ttc: 0 }
    g.ht = round2(g.ht + l.ht)
    g.vat = round2(g.vat + l.vat)
    g.ttc = round2(g.ttc + l.ttc)
    byRate.set(l.rate, g)
  }
  const vatBreakdown = [...byRate.values()].sort((a, b) => b.rate - a.rate)
  return {
    totalTtc: round2(lines.reduce((s, l) => s + l.ttc, 0)),
    totalHt: round2(vatBreakdown.reduce((s, g) => s + g.ht, 0)),
    quoteLines: lines.map((l) => ({ designation: l.label, qty: 1, unitPrice: l.ht, vatRate: l.rate })),
    vatBreakdown,
  }
}

export function eventTotals(
  ev: EventPriceRow,
  choices: { accommodation: string | null | undefined; shuttle: boolean | null | undefined },
): Totals {
  const q = eventQuote(ev, choices)
  return { totalHt: q.totalHt, totalTtc: q.totalTtc }
}

/** Miroir de splitPlan : 50/50, solde dû 30 jours avant l'arrivée. */
export function splitPlan(totalTtc: number, arrival: string) {
  const deposit = round2(totalTtc / 2)
  const balance = round2(totalTtc - deposit)
  const d = new Date(arrival.slice(0, 10) + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() - SPLIT_MIN_DAYS)
  return { deposit, balance, balanceDueDate: d.toISOString().slice(0, 10) }
}
