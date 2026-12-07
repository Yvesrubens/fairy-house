// Constantes et calculs purs du tunnel de réservation. Aucun effet de bord :
// entièrement testable (voir booking.test.ts).

export const ROOMS = [
  { name: 'Litha', capacity: 3 },
  { name: 'Mabbon', capacity: 5 },
  { name: 'Imbolc', capacity: 4 },
] as const

// Somme des capacités des 3 chambres nommées (invariant, cf. booking.test.ts).
export const HOUSE_CAPACITY = 12
// Capacité d'accueil en privatisation complète (forfait maison entière).
export const WHOLE_HOUSE_CAPACITY = 14
export const TOTAL_BEDS = 11
// Inventaire de lits pour le parcours individuel.
export const SIMPLE_BEDS = 10
export const DOUBLE_BEDS = 1

// Tarifs définis en TTC (ronds, pour éviter les factures à virgules). Le HT est
// recalculé à l'envers (TTC / 1 + TVA). TVA 10 %.
export const PRICE_PER_PERSON_NIGHT_TTC = 50
// Forfait « maison complète » : prix TTC par nuit, indépendant du nombre de
// personnes (ce n'est pas un tarif par personne).
export const WHOLE_HOUSE_NIGHT_TTC = 700
export const LINGE_PER_PERSON_TTC = 8 // forfait par personne (pas par nuit)
export const PENSION_PER_PERSON_NIGHT_TTC = 20
export const VAT_RATE = 10
export const SPLIT_MIN_DAYS = 30

/**
 * Tarifs TTC utilisés par le tunnel. Modifiables par l'admin (table `tarifs`,
 * cf. usePrices) ; les constantes ci-dessus servent de valeurs par défaut.
 */
export interface Prices {
  litNuit: number // par personne et par nuit (lit double = 2 ×)
  linge: number // par personne (forfait séjour)
  pensionNuit: number // par personne et par nuit
  maisonNuit: number // forfait maison complète, par nuit
  // Taxe de séjour : par adulte (18 ans et plus) et par nuit, hors TVA.
  // 0 = non appliquée.
  taxeSejour: number
}

export const DEFAULT_PRICES: Prices = {
  litNuit: PRICE_PER_PERSON_NIGHT_TTC,
  linge: LINGE_PER_PERSON_TTC,
  pensionNuit: PENSION_PER_PERSON_NIGHT_TTC,
  maisonNuit: WHOLE_HOUSE_NIGHT_TTC,
  taxeSejour: 0,
}

/**
 * Convertit la ligne `tarifs` (base) en Prices. Toute valeur absente ou
 * invalide retombe sur le tarif par défaut (le tunnel reste toujours chiffrable).
 */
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

export interface Options {
  linge: boolean
  pension: boolean
}

export interface QuoteLine {
  label: string
  qty: number
  unitPrice: number
  total: number
  vatRate: number // 10, ou 0 pour la taxe de séjour (hors TVA)
  unitTtc: number
  totalTtc: number
}

export interface Quote {
  lines: QuoteLine[]
  totalHt: number
  vat: number
  totalTtc: number
  taxeSejour: number // montant de la taxe de séjour (inclus dans totalTtc)
}

export const TAXE_SEJOUR_LABEL = 'Taxe de séjour'

/** Nombre de personnes soumises à la taxe de séjour (adultes). */
export function taxablePersons(pers: number, minors: number): number {
  return Math.max(0, Math.floor(pers) - Math.max(0, Math.floor(minors || 0)))
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}

/** Nombre de nuits entre deux dates ISO (YYYY-MM-DD). 0 si égales ou inversées. */
export function nights(arrival: string, departure: string): number {
  const a = Date.parse(arrival + 'T00:00:00Z')
  const d = Date.parse(departure + 'T00:00:00Z')
  if (Number.isNaN(a) || Number.isNaN(d) || d <= a) return 0
  return Math.round((d - a) / 86_400_000)
}

/** HT correspondant à un montant TTC (TVA incluse), arrondi au centime. */
function htFromTtc(ttc: number): number {
  return round2(ttc / (1 + VAT_RATE / 100))
}

/**
 * Devis chiffré pour `pers` personnes, `nightsCount` nuits et les options.
 * Les tarifs sont définis en TTC : le total TTC est donc toujours « rond »,
 * et le HT / la TVA sont recalculés à partir du TTC. Si `wholeHouse` est vrai,
 * le séjour est facturé au forfait maison complète ; sinon au tarif par
 * personne. Les options (linge, pension) restent par personne. `prices` :
 * tarifs en vigueur (par défaut DEFAULT_PRICES).
 * Les lignes exposent un prix unitaire et un total HT (pour le devis/la facture).
 */
export function computeQuote(
  pers: number,
  nightsCount: number,
  opts: Options,
  wholeHouse = false,
  prices: Prices = DEFAULT_PRICES,
  minors = 0,
): Quote {
  const lines: QuoteLine[] = []
  let totalTtc = 0

  function addLine(label: string, qty: number, unitTtc: number, rate = VAT_RATE) {
    const lineTtc = round2(unitTtc * qty)
    totalTtc = round2(totalTtc + lineTtc)
    const ht = (v: number) => (rate === 0 ? round2(v) : htFromTtc(v))
    lines.push({
      label,
      qty,
      unitPrice: ht(unitTtc),
      total: ht(lineTtc),
      vatRate: rate,
      unitTtc: round2(unitTtc),
      totalTtc: lineTtc,
    })
  }

  if (wholeHouse) {
    addLine('Maison complète (forfait)', nightsCount, prices.maisonNuit)
  } else {
    addLine('Séjour (nuitées)', pers * nightsCount, prices.litNuit)
  }
  if (opts.linge) {
    // Forfait linge : facturé par personne, une seule fois (pas par nuit).
    addLine('Linge de maison', pers, prices.linge)
  }
  if (opts.pension) {
    addLine('Pension complète', pers * nightsCount, prices.pensionNuit)
  }
  // Taxe de séjour : par adulte et par nuit, non soumise à la TVA.
  const adults = taxablePersons(pers, minors)
  let taxeSejour = 0
  if (prices.taxeSejour > 0 && adults > 0 && nightsCount > 0) {
    addLine(TAXE_SEJOUR_LABEL, adults * nightsCount, prices.taxeSejour, 0)
    taxeSejour = lines[lines.length - 1].totalTtc
  }

  const totalHt = round2(lines.reduce((s, l) => s + l.total, 0))
  const vat = round2(totalTtc - totalHt)
  return { lines, totalHt, vat, totalTtc, taxeSejour }
}

/**
 * Détail enregistré sur la réservation (quote_lines / vat_breakdown), repris
 * tel quel par le devis virement et le pré-remplissage des devis/factures.
 */
export function storedQuote(q: Quote): {
  quoteLines: { designation: string; qty: number; unitPrice: number; vatRate: number; unitPriceTtc: number }[]
  vatBreakdown: { rate: number; ht: number; vat: number; ttc: number }[]
} {
  const quoteLines = q.lines.map((l) => ({
    designation: l.label,
    qty: l.qty,
    unitPrice: l.vatRate === 0 ? l.unitTtc : Math.round((l.unitTtc / (1 + l.vatRate / 100)) * 10000) / 10000,
    vatRate: l.vatRate,
    unitPriceTtc: l.unitTtc,
  }))
  const byRate = new Map<number, { rate: number; ht: number; vat: number; ttc: number }>()
  for (const l of q.lines) {
    const g = byRate.get(l.vatRate) ?? { rate: l.vatRate, ht: 0, vat: 0, ttc: 0 }
    g.ht = round2(g.ht + l.total)
    g.ttc = round2(g.ttc + l.totalTtc)
    g.vat = round2(g.ttc - g.ht)
    byRate.set(l.vatRate, g)
  }
  return { quoteLines, vatBreakdown: [...byRate.values()].sort((a, b) => b.rate - a.rate) }
}

function addDays(iso: string, days: number): string {
  const d = new Date(iso + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/**
 * Date minimale d'arrivée pour une réservation « Séjour Individuel » (lit seul) :
 * un lit ne peut être réservé qu'à partir de 2 mois à l'avance. Renvoie cette
 * date (YYYY-MM-DD) — toute arrivée strictement antérieure est refusée. Les
 * séjours de groupe / maison entière ne sont pas concernés.
 */
export function minIndividualDate(from: Date = new Date()): string {
  const d = new Date(from)
  d.setMonth(d.getMonth() + 2)
  return d.toISOString().slice(0, 10)
}

/** Le paiement en 2 fois est-il possible ? (arrivée à plus de 30 j de `today`) */
export function canSplit(arrival: string, today: string): boolean {
  return nights(today, arrival) > SPLIT_MIN_DAYS
}

/** Échéancier 50/50 ; solde dû 30 jours avant l'arrivée. */
export function splitPlan(
  totalTtc: number,
  arrival: string,
): { deposit: number; balance: number; balanceDueDate: string } {
  const deposit = round2(totalTtc / 2)
  const balance = round2(totalTtc - deposit)
  return { deposit, balance, balanceDueDate: addDays(arrival, -SPLIT_MIN_DAYS) }
}
