import { useState } from 'react'
import { callDocApi } from '../../lib/docsApi'
import { downloadPdfBase64, openPdfBase64 } from '../../lib/pdf'
import { PAYMENT_METHOD_LABELS } from '../../lib/invoice'
import type { TtcLine } from '../../lib/invoice'
import type { FactureRow, PaymentMethod } from '../../types/db'
import TtcLinesEditor, { DocActionBar } from '../components/TtcLinesEditor'
import { ttcLinesFromStored } from '../docLines'

// Facture SAISIE À LA MAIN, sans réservation liée : reprise des factures
// émises hors site, règlements sur place… Prix en TTC, numéro repris ou
// automatique, date d'émission libre, règlement optionnel. Brouillon
// enregistrable ; finalisation par téléchargement (sans e-mail) ou envoi.

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

const field =
  'mt-1 w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-purple-500'

export default function ManualFactureForm({
  draft,
  onDone,
  onCancel,
}: {
  draft?: FactureRow | null
  onDone: (message: string) => void
  onCancel: () => void
}) {
  const [factureId, setFactureId] = useState<string | undefined>(draft?.id)
  const [clientName, setClientName] = useState(draft?.client_name ?? '')
  const [clientEmail, setClientEmail] = useState(draft?.client_email ?? '')
  const [clientAddress, setClientAddress] = useState(draft?.client_address ?? '')
  const [issuedAt, setIssuedAt] = useState(draft?.issued_at?.slice(0, 10) ?? today())
  const [reference, setReference] = useState('')
  const [lines, setLines] = useState<TtcLine[]>(() =>
    draft ? ttcLinesFromStored(draft.lines, 20) : [{ designation: '', qty: 1, unitPriceTtc: 0, vatRate: 20 }],
  )
  const [dueDays, setDueDays] = useState(draft?.due_days ?? 30)
  const [note, setNote] = useState(draft?.note ?? '')
  const [alreadyPaid, setAlreadyPaid] = useState(Boolean(draft?.draft_payment))
  const [payMethod, setPayMethod] = useState<PaymentMethod>(draft?.draft_payment?.method ?? 'especes')
  const [paidAt, setPaidAt] = useState(draft?.draft_payment?.paid_at ?? today())
  const [running, setRunning] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  async function onAction(action: 'preview' | 'save' | 'download' | 'send') {
    setError('')
    setInfo('')
    if (!clientName.trim()) {
      setError('Le nom du client est requis.')
      return
    }
    if (action === 'send' && !confirm(`Finaliser la facture et l'envoyer à ${clientEmail} ?`)) return
    const win = action === 'preview' ? window.open('', '_blank') : null
    setRunning(action)
    try {
      const r = await callDocApi('/api/factures', {
        action,
        factureId,
        clientName,
        clientEmail,
        clientAddress,
        lines,
        issuedAt,
        reference: reference.trim() || undefined,
        dueDays,
        note: note || undefined,
        payment: alreadyPaid ? { method: payMethod, paid_at: paidAt } : undefined,
      })
      if (action === 'preview' && r.pdf) openPdfBase64(r.pdf, win)
      if (action === 'save') {
        setFactureId(r.id)
        setInfo('Brouillon enregistré. Retrouvez-le dans la liste des factures (statut « Brouillon »).')
      }
      const warn = r.warning ? ` ${r.warning}` : ''
      if (action === 'download' && r.pdf) {
        downloadPdfBase64(r.pdf, r.reference || 'facture')
        onDone(`Facture ${r.reference} finalisée et téléchargée.${warn}`)
      }
      if (action === 'send') onDone(`Facture ${r.reference} envoyée au client.${warn}`)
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
            {factureId ? 'Brouillon de facture (saisie manuelle)' : 'Nouvelle facture (saisie manuelle)'}
          </h2>
          <button type="button" onClick={onCancel} className="text-gray-400 hover:text-gray-600">
            ✕
          </button>
        </div>
        <p className="mt-1 text-sm text-gray-500">
          Pour une facture sans réservation sur le site : reprise d'une facture émise à
          la main, prestation réglée sur place…
        </p>

        {error && <p className="mt-4 rounded bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
        {info && <p className="mt-4 rounded bg-green-50 px-3 py-2 text-sm text-green-700">{info}</p>}

        {/* Client */}
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-medium text-gray-700">
            Nom du client *
            <input value={clientName} onChange={(e) => setClientName(e.target.value)} className={field} />
          </label>
          <label className="block text-sm font-medium text-gray-700">
            E-mail du client
            <input type="email" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} className={field} />
          </label>
          <label className="block text-sm font-medium text-gray-700 sm:col-span-2">
            Adresse du client
            <textarea rows={2} value={clientAddress} onChange={(e) => setClientAddress(e.target.value)} className={field} />
          </label>
        </div>

        {/* Numéro + date */}
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <label className="block text-sm font-medium text-gray-700">
            Date d'émission
            <input type="date" value={issuedAt} onChange={(e) => setIssuedAt(e.target.value)} className={field} />
          </label>
          <label className="block text-sm font-medium text-gray-700 sm:col-span-2">
            N° de facture
            <input
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="Laisser vide pour un numéro automatique (FAC-AAAA-NNNNN)"
              className={field}
            />
            <span className="mt-1 block text-xs text-gray-400">
              Pour reprendre une facture déjà émise, saisissez son numéro d'origine (attribué à la finalisation).
            </span>
          </label>
        </div>

        <div className="mt-6">
          <TtcLinesEditor lines={lines} onChange={setLines} defaultRate={20} />
        </div>

        {/* Options */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-gray-700">
            Échéance de paiement (jours)
            <input type="number" min={1} value={dueDays} onChange={(e) => setDueDays(Number(e.target.value))} className={field} />
          </label>
          <label className="block text-sm font-medium text-gray-700">
            Note (optionnel)
            <textarea
              rows={5}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Conditions, précisions… (les retours à la ligne sont conservés)"
              className={field}
            />
          </label>
        </div>

        <div className="mt-4 rounded-xl border border-gray-200 p-4">
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
            <input type="checkbox" checked={alreadyPaid} onChange={(e) => setAlreadyPaid(e.target.checked)} />
            Facture déjà réglée (le montant total sera enregistré comme payé à la finalisation)
          </label>
          {alreadyPaid && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="block text-sm text-gray-700">
                Mode de règlement
                <select value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentMethod)} className={field}>
                  {Object.entries(PAYMENT_METHOD_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm text-gray-700">
                Date du règlement
                <input type="date" value={paidAt} onChange={(e) => setPaidAt(e.target.value)} className={field} />
              </label>
            </div>
          )}
        </div>

        <DocActionBar
          running={running}
          onAction={onAction}
          onCancel={onCancel}
          canSend={Boolean(clientEmail.trim())}
          sendHint="Renseignez l'e-mail du client pour l'envoi."
        />
      </div>
    </div>
  )
}
