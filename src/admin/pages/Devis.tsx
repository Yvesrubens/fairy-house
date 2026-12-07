import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { getReservation, listDevis } from '../../lib/api'
import { callDocApi } from '../../lib/docsApi'
import { formatDate, formatEuro2 } from '../../lib/format'
import { openPdfBase64 } from '../../lib/pdf'
import type { DevisRow, Reservation } from '../../types/db'
import DevisForm from './DevisForm'

// Devis : brouillons à reprendre, devis finalisés (envoyés ou téléchargés),
// contrôle du montant de la réservation liée.

type ResaLite = Pick<Reservation, 'id' | 'reference' | 'client_name' | 'amount'>

export default function Devis() {
  const [rows, setRows] = useState<DevisRow[]>([])
  const [resas, setResas] = useState<Record<string, ResaLite>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [acting, setActing] = useState<string | null>(null)
  const [resuming, setResuming] = useState<{ devis: DevisRow; reservation: Reservation } | null>(null)

  async function load() {
    setLoading(true)
    try {
      const list = await listDevis()
      setRows(list)
      const ids = [...new Set(list.map((d) => d.reservation_id).filter(Boolean))] as string[]
      if (ids.length) {
        const { data } = await supabase
          .from('reservations')
          .select('id, reference, client_name, amount')
          .in('id', ids)
        setResas(Object.fromEntries(((data ?? []) as ResaLite[]).map((r) => [r.id, r])))
      }
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    load()
  }, [])

  async function act(d: DevisRow, action: 'pdf' | 'send' | 'apply' | 'delete') {
    if (action === 'delete' && !confirm('Supprimer ce brouillon de devis ?')) return
    if (action === 'send' && !confirm(`Envoyer le devis ${d.reference} à ${d.client_email} ?`)) return
    if (
      action === 'apply' &&
      !confirm(`Mettre le montant de la réservation à ${formatEuro2(d.total_ttc)} (total du devis ${d.reference}) ?`)
    )
      return
    const win = action === 'pdf' ? window.open('', '_blank') : null
    setActing(d.id + action)
    setError('')
    try {
      const r = await callDocApi('/api/devis', { action, devisId: d.id })
      if (action === 'pdf' && r.pdf) openPdfBase64(r.pdf, win)
      if (action === 'send') setNotice(`Devis ${d.reference} envoyé à ${d.client_email}.`)
      if (action === 'apply') setNotice(`Montant de la réservation mis à jour : ${formatEuro2(d.total_ttc)}.`)
      if (action === 'delete') setNotice('Brouillon supprimé.')
      if (action !== 'pdf') await load()
    } catch (e) {
      if (win) win.close()
      setError((e as Error).message)
    } finally {
      setActing(null)
    }
  }

  async function resume(d: DevisRow) {
    try {
      const reservation = d.reservation_id ? await getReservation(d.reservation_id) : null
      if (!reservation) throw new Error('Réservation liée introuvable.')
      setResuming({ devis: d, reservation })
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const link = 'text-sm font-medium disabled:opacity-50'

  return (
    <div>
      {resuming && (
        <DevisForm
          reservation={resuming.reservation}
          draft={resuming.devis}
          onCancel={async () => {
            setResuming(null)
            await load()
          }}
          onDone={async (msg) => {
            setResuming(null)
            setNotice(msg)
            await load()
          }}
        />
      )}

      <h1 className="text-3xl font-bold text-gray-900">Devis</h1>
      <p className="mt-2 text-sm text-gray-600">
        Pour créer un devis, ouvrez la réservation concernée (Réservations → « Devis »).
        Ici : reprendre un brouillon, revoir, envoyer ou télécharger un devis.
      </p>

      {notice && <p className="mt-4 rounded bg-green-50 px-3 py-2 text-sm text-green-700">{notice}</p>}
      {error && <p className="mt-4 rounded bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

      <div className="mt-6 overflow-x-auto rounded-2xl border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b text-xs uppercase tracking-wider text-gray-500">
            <tr>
              <th className="px-6 py-4">N°</th>
              <th className="px-6 py-4">Client</th>
              <th className="px-6 py-4">Total TTC</th>
              <th className="px-6 py-4">Réservation</th>
              <th className="px-6 py-4">Statut</th>
              <th className="px-6 py-4">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-6 py-10 text-center text-gray-500">Chargement…</td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-10 text-center text-gray-500">Aucun devis.</td>
              </tr>
            ) : (
              rows.map((d) => {
                const resa = d.reservation_id ? resas[d.reservation_id] : undefined
                const mismatch =
                  d.status === 'final' && resa && Math.abs(Number(resa.amount) - Number(d.total_ttc)) > 0.01
                return (
                  <tr key={d.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-800">
                      {d.status === 'draft' ? (
                        <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600">Brouillon</span>
                      ) : (
                        d.reference
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-800">{d.client_name}</div>
                      <div className="text-gray-500">{d.client_email}</div>
                    </td>
                    <td className="px-6 py-4 font-semibold text-gray-900">{formatEuro2(d.total_ttc)}</td>
                    <td className="px-6 py-4">
                      {resa ? (
                        <>
                          <div className="text-gray-700">{resa.reference}</div>
                          <div className={mismatch ? 'text-xs font-semibold text-amber-700' : 'text-xs text-gray-400'}>
                            montant : {formatEuro2(resa.amount)}
                            {mismatch ? ' ≠ devis' : ''}
                          </div>
                        </>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-gray-700">
                      {d.status === 'draft'
                        ? `modifié le ${formatDate(d.updated_at || d.created_at)}`
                        : d.sent_at
                          ? `envoyé le ${formatDate(d.sent_at)}`
                          : d.downloaded_at
                            ? `téléchargé le ${formatDate(d.downloaded_at)}`
                            : 'finalisé'}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-3">
                        {d.status === 'draft' ? (
                          <>
                            <button onClick={() => resume(d)} className={`${link} text-purple-600 hover:text-purple-700`}>
                              Reprendre
                            </button>
                            <button
                              onClick={() => act(d, 'delete')}
                              disabled={acting !== null}
                              className={`${link} text-rose-500 hover:text-rose-600`}
                            >
                              Supprimer
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => act(d, 'pdf')}
                              disabled={acting !== null}
                              className={`${link} text-purple-600 hover:text-purple-700`}
                            >
                              Voir le PDF
                            </button>
                            {d.client_email && (
                              <button
                                onClick={() => act(d, 'send')}
                                disabled={acting !== null}
                                className={`${link} text-purple-600 hover:text-purple-700`}
                              >
                                {acting === d.id + 'send' ? 'Envoi…' : d.sent_at ? 'Renvoyer' : 'Envoyer'}
                              </button>
                            )}
                            {mismatch && (
                              <button
                                onClick={() => act(d, 'apply')}
                                disabled={acting !== null}
                                className={`${link} text-amber-700 hover:text-amber-800`}
                              >
                                Appliquer à la réservation
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
