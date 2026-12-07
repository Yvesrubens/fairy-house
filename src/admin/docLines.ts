import { formatDate } from '../lib/format'
import { lineTtc } from '../lib/invoice'
import type { TtcLine } from '../lib/invoice'
import type { DocLine, Reservation } from '../types/db'

// Lignes de départ d'un devis / d'une facture (saisie en TTC).

function nights(r: Reservation): number {
  if (!r.departure_date) return 1
  const a = new Date(r.arrival_date).getTime()
  const b = new Date(r.departure_date).getTime()
  return Math.max(1, Math.round((b - a) / 86400000))
}

/** Lignes enregistrées (PU HT) → lignes éditables en TTC. */
export function ttcLinesFromStored(lines: DocLine[], fallbackRate: number): TtcLine[] {
  return lines.map((l) => ({
    designation: l.designation,
    qty: l.qty,
    unitPriceTtc: lineTtc(l),
    vatRate: l.vatRate ?? fallbackRate,
  }))
}

/**
 * Pré-remplissage à partir de la réservation : le détail enregistré pour une
 * inscription événement (taux 20 % / 10 %), sinon une ligne « séjour » au
 * montant TTC actuel de la réservation.
 */
export function ttcLinesFromReservation(r: Reservation): TtcLine[] {
  if (Array.isArray(r.quote_lines) && r.quote_lines.length > 0) {
    return ttcLinesFromStored(r.quote_lines as DocLine[], 20)
  }
  const n = nights(r)
  const total = Number(r.total_ttc ?? r.amount) || 0
  return [
    {
      designation: `${r.type} — séjour du ${formatDate(r.arrival_date)}${
        r.departure_date ? ' au ' + formatDate(r.departure_date) : ''
      }`,
      qty: n,
      unitPriceTtc: total > 0 ? Math.round((total / n) * 100) / 100 : 0,
      vatRate: r.event_id ? 20 : 10,
    },
  ]
}
