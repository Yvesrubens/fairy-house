import { useState } from 'react'
import { callDocApi } from '../../lib/docsApi'
import { downloadPdfBase64, openPdfBase64 } from '../../lib/pdf'
import type { TtcLine } from '../../lib/invoice'
import type { FactureRow, Reservation } from '../../types/db'
import TtcLinesEditor, { DocActionBar } from '../components/TtcLinesEditor'
import { ttcLinesFromReservation, ttcLinesFromStored } from '../docLines'

// Facture sur une réservation : prix saisis en TTC (TVA par ligne), brouillon
// enregistrable et reprenable, finalisation par téléchargement (sans e-mail)
// ou envoi. À la finalisation, le total devient le montant de la réservation.

export default function FactureForm({
  reservation,
  draft,
  onDone,
  onCancel,
}: {
  reservation: Reservation
  draft?: FactureRow | null
  onDone: (message: string) => void
  onCancel: () => void
}) {
  const [factureId, setFactureId] = useState<string | undefined>(draft?.id)
  const [lines, setLines] = useState<TtcLine[]>(() =>
    draft
      ? ttcLinesFromStored(draft.lines, reservation.event_id ? 20 : 10)
      : ttcLinesFromReservation(reservation),
  )
  const [dueDays, setDueDays] = useState(draft?.due_days ?? 30)
  const [note, setNote] = useState(draft?.note ?? '')
  const [running, setRunning] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  async function onAction(action: 'preview' | 'save' | 'download' | 'send') {
    setError('')
    setInfo('')
    if (action === 'send' && !confirm(`Finaliser la facture et l'envoyer à ${reservation.billing_email || reservation.client_email} ?`)) return
    const win = action === 'preview' ? window.open('', '_blank') : null
    setRunning(action)
    try {
      const r = await callDocApi('/api/factures', {
        action,
        factureId,
        reservationId: reservation.id,
        lines,
        dueDays,
        note: note || undefined,
      })
      if (action === 'preview' && r.pdf) openPdfBase64(r.pdf, win)
      if (action === 'save') {
        setFactureId(r.id)
        setInfo('Brouillon enregistré. Retrouvez-le dans Admin → Factures.')
      }
      const warn = r.warning ? ` ${r.warning}` : ''
      if (action === 'download' && r.pdf) {
        downloadPdfBase64(r.pdf, r.reference || 'facture')
        onDone(`Facture ${r.reference} finalisée et téléchargée. Le montant de la réservation a été mis à jour.${warn}`)
      }
      if (action === 'send') {
        onDone(`Facture ${r.reference} envoyée au client. Le montant de la réservation a été mis à jour.${warn}`)
      }
    } catch (err) {
      if (win) win.close()
      setError((err as Error).message)
    } finally {
      setRunning(null)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-6">
      <div className="w-full max-w-3xl rounded-2xl bg-white p-8 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">
            {factureId ? 'Brouillon de facture' : 'Générer une facture'} — {reservation.client_name}
          </h2>
          <button type="button" onClick={onCancel} className="text-gray-400 hover:text-gray-600">
            ✕
          </button>
        </div>
        <p className="mt-1 text-sm text-gray-500">
          Réservation {reservation.reference} · {reservation.billing_email || reservation.client_email}
        </p>

        {error && <p className="mt-4 rounded bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
        {info && <p className="mt-4 rounded bg-green-50 px-3 py-2 text-sm text-green-700">{info}</p>}

        <div className="mt-6">
          <TtcLinesEditor lines={lines} onChange={setLines} defaultRate={reservation.event_id ? 20 : 10} />
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-gray-700">
            Échéance de paiement (jours)
            <input
              type="number"
              min={1}
              value={dueDays}
              onChange={(e) => setDueDays(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border px-3 py-2 outline-none focus:border-purple-500"
            />
          </label>
          <label className="block text-sm font-medium text-gray-700">
            Note (optionnel)
            <textarea
              rows={5}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Conditions, précisions, déroulé… (les retours à la ligne sont conservés)"
              className="mt-1 w-full rounded-lg border px-3 py-2 outline-none focus:border-purple-500"
            />
          </label>
        </div>

        <DocActionBar running={running} onAction={onAction} onCancel={onCancel} canSend />
      </div>
    </div>
  )
}
