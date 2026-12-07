import { computeInvoice } from '../../lib/invoice'
import type { TtcLine } from '../../lib/invoice'

// Éditeur de lignes de devis / facture SAISIES EN TTC, avec un taux de TVA par
// ligne et la ventilation HT / TVA / TTC calculée automatiquement.

const eur = (v: number) =>
  v.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'

export default function TtcLinesEditor({
  lines,
  onChange,
  defaultRate,
}: {
  lines: TtcLine[]
  onChange: (lines: TtcLine[]) => void
  defaultRate: number
}) {
  const inv = computeInvoice(lines)
  const setLine = (i: number, patch: Partial<TtcLine>) =>
    onChange(lines.map((l, idx) => (idx === i ? { ...l, ...patch } : l)))

  return (
    <div>
      <div className="space-y-3">
        <div className="grid grid-cols-[1fr_70px_100px_70px_100px_32px] gap-2 text-xs font-medium uppercase text-gray-400">
          <span>Désignation</span>
          <span>Qté</span>
          <span>PU TTC</span>
          <span>TVA</span>
          <span className="text-right">Total TTC</span>
          <span />
        </div>
        {lines.map((l, i) => (
          <div key={i} className="grid grid-cols-[1fr_70px_100px_70px_100px_32px] items-center gap-2">
            <input
              required
              value={l.designation}
              onChange={(e) => setLine(i, { designation: e.target.value })}
              className="rounded-lg border px-3 py-2 text-sm outline-none focus:border-purple-500"
            />
            <input
              type="number"
              min={0}
              step="0.5"
              value={l.qty}
              onChange={(e) => setLine(i, { qty: Number(e.target.value) })}
              className="rounded-lg border px-2 py-2 text-sm outline-none focus:border-purple-500"
            />
            <input
              type="number"
              min={0}
              step="0.01"
              value={l.unitPriceTtc}
              onChange={(e) => setLine(i, { unitPriceTtc: Number(e.target.value) })}
              className="rounded-lg border px-2 py-2 text-sm outline-none focus:border-purple-500"
            />
            <select
              value={l.vatRate}
              onChange={(e) => setLine(i, { vatRate: Number(e.target.value) })}
              className="rounded-lg border px-1 py-2 text-sm outline-none focus:border-purple-500"
            >
              <option value={10}>10 %</option>
              <option value={20}>20 %</option>
              <option value={0}>0 % (taxe de séjour)</option>
            </select>
            <span className="text-right text-sm font-medium">{eur(l.qty * l.unitPriceTtc)}</span>
            <button
              type="button"
              onClick={() => onChange(lines.filter((_, idx) => idx !== i))}
              disabled={lines.length === 1}
              className="text-gray-400 hover:text-rose-500 disabled:opacity-30"
              aria-label="Supprimer la ligne"
            >
              ✕
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            onChange([...lines, { designation: '', qty: 1, unitPriceTtc: 0, vatRate: defaultRate }])
          }
          className="text-sm font-medium text-purple-600 hover:text-purple-700"
        >
          + Ajouter une ligne
        </button>
        <p className="text-xs text-gray-400">
          Prix saisis TTC. TVA : 10 % pour l'hébergement, 20 % pour l'animation / les ateliers, 0 % pour la taxe de séjour (hors TVA).
        </p>
      </div>

      <div className="mt-6 ml-auto w-64 space-y-1 text-sm">
        <div className="flex justify-between text-gray-600">
          <span>Total HT</span>
          <span>{eur(inv.totalHt)}</span>
        </div>
        {inv.vatBreakdown.filter((g) => g.rate > 0).map((g) => (
          <div key={g.rate} className="flex justify-between text-gray-600">
            <span>TVA {g.rate} %</span>
            <span>{eur(g.vat)}</span>
          </div>
        ))}
        <div className="flex justify-between rounded-lg bg-purple-50 px-3 py-2 font-bold text-purple-700">
          <span>Total TTC</span>
          <span>{eur(inv.totalTtc)}</span>
        </div>
      </div>
    </div>
  )
}

/** Barre d'actions commune : aperçu, brouillon, téléchargement, envoi. */
export function DocActionBar({
  running,
  onAction,
  onCancel,
  canSend,
  sendHint,
}: {
  running: string | null
  onAction: (action: 'preview' | 'save' | 'download' | 'send') => void
  onCancel: () => void
  canSend: boolean
  sendHint?: string
}) {
  const busy = running !== null
  const btn = 'rounded-lg px-5 py-2.5 text-sm font-semibold disabled:opacity-60'
  return (
    <div className="mt-8 space-y-3">
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={busy} onClick={() => onAction('preview')} className={`${btn} border border-purple-300 text-purple-700 hover:bg-purple-50`}>
          {running === 'preview' ? 'Génération…' : 'Aperçu PDF'}
        </button>
        <button type="button" disabled={busy} onClick={() => onAction('save')} className={`${btn} border border-gray-300 text-gray-700 hover:bg-gray-50`}>
          {running === 'save' ? 'Enregistrement…' : 'Enregistrer le brouillon'}
        </button>
        <button type="button" disabled={busy} onClick={() => onAction('download')} className={`${btn} bg-purple-100 text-purple-800 hover:bg-purple-200`}>
          {running === 'download' ? 'Finalisation…' : 'Finaliser et télécharger'}
        </button>
        <button type="button" disabled={busy || !canSend} onClick={() => onAction('send')} title={!canSend ? sendHint : undefined} className={`${btn} bg-purple-600 text-white hover:bg-purple-700`}>
          {running === 'send' ? 'Envoi…' : 'Finaliser et envoyer par e-mail'}
        </button>
        <button type="button" onClick={onCancel} className={`${btn} border text-gray-600 hover:bg-gray-50`}>
          Annuler
        </button>
      </div>
      <p className="text-xs text-gray-400">
        Le brouillon n'a pas encore de numéro : il est attribué à la finalisation.
        « Télécharger » finalise sans envoyer d'e-mail (pour un envoi par votre propre messagerie).
      </p>
    </div>
  )
}
