import { useEffect, useState } from 'react'
import { Calendar } from '../components/icons'
import type { BookingState } from '../components/reservation/types'
import StepStayType from '../components/reservation/StepStayType'
import StepGroupSelection from '../components/reservation/StepGroupSelection'
import StepIndividualSelection from '../components/reservation/StepIndividualSelection'
import StepDetails from '../components/reservation/StepDetails'
import StepPayment from '../components/reservation/StepPayment'
import StepCustom from '../components/reservation/StepCustom'
import {
  createReservation,
  checkAvailability,
  createCheckoutSession,
} from '../lib/api'
import {
  canSplit,
  computeQuote,
  minIndividualDate,
  nights,
  splitPlan,
  storedQuote,
} from '../lib/booking'
import { usePrices } from '../lib/usePrices'

const INITIAL_STATE: BookingState = {
  mode: null,
  rooms: [],
  wholeHouse: false,
  wholeHouseGuests: 2,
  simpleBeds: 1,
  doubleBeds: 0,
  individualGuests: 1,
  customGuests: 1,
  minors: 0,
  arrival: '',
  departure: '',
  options: { linge: false, pension: false },
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  activitiesRequested: false,
  allergies: '',
  message: '',
  paymentPlan: 'once',
  paymentMethod: null,
}

const STEP_LABELS = ['Séjour', 'Sélection', 'Coordonnées', 'Paiement']
const CUSTOM_LABELS = ['Séjour', 'Votre demande']

export default function Reservation() {
  const [step, setStep] = useState(0)
  const [state, setStateRaw] = useState<BookingState>(INITIAL_STATE)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  // Tarifs en vigueur (Admin → Tarifs) : mêmes prix que ceux affichés.
  const prices = usePrices()
  const [busy, setBusy] = useState(false)

  // Retour depuis Stripe Checkout (paiement carte réussi).
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('paid') === '1') {
      setDone(true)
    }
  }, [])

  const setState = (patch: Partial<BookingState>) =>
    setStateRaw((s) => ({ ...s, ...patch }))

  const onNext = () => setStep((s) => s + 1)
  const onBack = () => setStep((s) => s - 1)

  async function onSubmit() {
    // Parcours sur mesure : aucune tarification ni paiement. On enregistre la
    // demande (statut pending) ; l'équipe établit et envoie le devis ensuite.
    if (state.mode === 'sur-mesure') {
      try {
        setBusy(true)
        const { id } = await createReservation({
          client_name: `${state.firstName} ${state.lastName}`.trim(),
          client_email: state.email,
          client_phone: state.phone || undefined,
          type: 'Séjour sur mesure',
          arrival_date: state.arrival,
          departure_date: state.departure || undefined,
          guests: state.customGuests,
          message: state.message || undefined,
          mode: 'sur-mesure',
        })
        fetch('/api/book', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reservationId: id }),
        }).catch(() => {})
        setDone(true)
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setBusy(false)
      }
      return
    }

    const pers = state.wholeHouse
      ? state.wholeHouseGuests
      : state.mode === 'groupe'
        ? state.rooms.reduce((s, r) => s + r.guests, 0)
        : state.individualGuests
    const bedsSummary = [
      state.simpleBeds > 0 &&
        `${state.simpleBeds} lit${state.simpleBeds > 1 ? 's' : ''} simple${state.simpleBeds > 1 ? 's' : ''}`,
      state.doubleBeds > 0 &&
        `${state.doubleBeds} lit${state.doubleBeds > 1 ? 's' : ''} double${state.doubleBeds > 1 ? 's' : ''}`,
    ]
      .filter(Boolean)
      .join(', ')
    // Règle : la réservation de lit(s) (parcours « Séjour Individuel ») n'est
    // possible qu'à partir de 2 mois à l'avance. La maison entière et les séjours
    // de groupe restent réservables à toute date, y compris plus tôt.
    if (state.mode === 'individuel' && state.arrival < minIndividualDate()) {
      setError(
        'La réservation d’un lit (Séjour Individuel) n’est possible qu’à partir de 2 mois à l’avance. Pour une date plus proche, optez pour la privatisation (chambres ou maison complète).',
      )
      return
    }
    const n = nights(state.arrival, state.departure)
    const minors = Math.min(state.minors, pers)
    const quote = computeQuote(pers, n, state.options, state.wholeHouse, prices, minors)
    const detail = storedQuote(quote)
    const today = new Date().toISOString().slice(0, 10)
    const split =
      state.paymentPlan === 'split' && canSplit(state.arrival, today)
        ? splitPlan(quote.totalTtc, state.arrival)
        : null
    const typeLabel =
      state.mode === 'groupe'
        ? state.wholeHouse
          ? 'Séjour groupe — Maison complète'
          : `Séjour groupe — ${state.rooms.map((r) => r.room).join(', ')}`
        : `Séjour individuel — ${bedsSummary} — ${pers} personne${pers > 1 ? 's' : ''}`
    try {
      setBusy(true)
      // B1/B2 : refuse la demande si les dates ne sont plus disponibles pour le
      // nombre de lits voulu (une privatisation confirmée bloque tout).
      const available = await checkAvailability(
        state.arrival,
        state.departure || undefined,
        pers,
        state.wholeHouse,
      )
      if (!available) {
        setError(
          state.wholeHouse
            ? 'Ces dates ne sont plus disponibles pour une privatisation (des lits ou une autre réservation sont déjà pris).'
            : 'Il ne reste plus assez de lits disponibles sur ces dates. Essayez d’autres dates ou réduisez le nombre de personnes.',
        )
        setBusy(false)
        return
      }
      const { id } = await createReservation({
        client_name: `${state.firstName} ${state.lastName}`.trim(),
        client_email: state.email,
        client_phone: state.phone || undefined,
        type: typeLabel,
        arrival_date: state.arrival,
        departure_date: state.departure || undefined,
        guests: pers,
        minors,
        message: state.message || undefined,
        mode: state.mode ?? undefined,
        rooms: state.wholeHouse ? { wholeHouse: true } : state.rooms,
        beds:
          state.mode === 'individuel'
            ? state.simpleBeds + state.doubleBeds
            : undefined,
        options: state.options,
        activities_requested: state.activitiesRequested,
        allergies: state.allergies || undefined,
        payment_method: state.paymentMethod ?? undefined,
        payment_plan: split ? 'split' : 'once',
        total_ht: quote.totalHt,
        vat_rate: 10,
        total_ttc: quote.totalTtc,
        quote_lines: detail.quoteLines,
        vat_breakdown: detail.vatBreakdown,
        deposit_amount: split?.deposit,
        balance_amount: split?.balance,
        balance_due_date: split?.balanceDueDate,
      })
      // Carte : redirection vers Stripe Checkout (la confirmation/e-mail se fait
      // via le webhook après paiement).
      if (state.paymentMethod === 'cb') {
        const origin = window.location.origin
        const { url } = await createCheckoutSession({
          reservationId: id,
          successUrl: `${origin}/reserver?paid=1`,
          cancelUrl: `${origin}/reserver`,
          label: typeLabel,
        })
        window.location.href = url
        return
      }
      // Virement : e-mail immédiat (devis + RIB). Non bloquant pour l'affichage.
      fetch('/api/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reservationId: id }),
      }).catch(() => {})
      setDone(true)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="flex-1">
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white pt-28 pb-24">
        <div className="container mx-auto px-4">
          {/* En-tête */}
          <div className="max-w-2xl mx-auto text-center mb-10">
            <div className="w-16 h-16 bg-fairy-gold/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Calendar className="w-8 h-8 text-fairy-gold" />
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Réserver votre séjour
            </h1>
            <p className="text-gray-600">
              Choisissez vos dates, votre hébergement et le nombre de personnes.
              Nous revenons vers vous sous 48h pour confirmer la disponibilité.
            </p>
          </div>

          {/* Tunnel de réservation */}
          <div className="max-w-2xl mx-auto bg-white rounded-3xl shadow-xl overflow-hidden">
            <div className="bg-gradient-to-r from-fairy-gold to-fairy-gold-light px-8 py-6">
              <h2 className="text-2xl font-bold text-black">
                Votre demande de réservation
              </h2>
              {!done && (
                <div className="mt-4 flex items-center gap-2">
                  {(() => {
                    const labels =
                      state.mode === 'sur-mesure' ? CUSTOM_LABELS : STEP_LABELS
                    return labels.map((label, i) => (
                    <div key={label} className="flex-1 flex items-center gap-2">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                          i <= step
                            ? 'bg-black text-fairy-gold'
                            : 'bg-black/20 text-black/50'
                        }`}
                      >
                        {i + 1}
                      </div>
                      <span
                        className={`text-xs font-semibold hidden sm:inline ${
                          i <= step ? 'text-black' : 'text-black/50'
                        }`}
                      >
                        {label}
                      </span>
                      {i < labels.length - 1 && (
                        <div className="flex-1 h-0.5 bg-black/20" />
                      )}
                    </div>
                    ))
                  })()}
                </div>
              )}
            </div>

            <div className="p-8">
              {done ? (
                <div className="text-center py-4">
                  <h3 className="text-2xl font-bold text-gray-900">
                    Votre demande a bien été envoyée !
                  </h3>
                  <p className="mt-4 text-gray-600">
                    {state.mode === 'sur-mesure'
                      ? 'Nous avons bien reçu votre demande de séjour sur mesure. Un email de confirmation vous a été adressé ; nous établissons votre devis personnalisé et revenons vers vous rapidement.'
                      : state.paymentMethod === 'virement'
                        ? 'Un email de confirmation vous a été adressé, ainsi qu’un devis avec nos coordonnées bancaires pour le règlement par virement.'
                        : 'Votre paiement (simulation) a bien été pris en compte et un email de confirmation vous a été adressé.'}
                  </p>
                </div>
              ) : (
                <>
                  {error && (
                    <p className="mb-6 rounded bg-red-50 px-3 py-2 text-sm text-red-600">
                      {error}
                    </p>
                  )}
                  {step === 0 && (
                    <StepStayType
                      state={state}
                      setState={setState}
                      onNext={onNext}
                      onBack={onBack}
                    />
                  )}
                  {step === 1 && state.mode === 'groupe' && (
                    <StepGroupSelection
                      state={state}
                      setState={setState}
                      onNext={onNext}
                      onBack={onBack}
                    />
                  )}
                  {step === 1 && state.mode === 'individuel' && (
                    <StepIndividualSelection
                      state={state}
                      setState={setState}
                      onNext={onNext}
                      onBack={onBack}
                    />
                  )}
                  {step === 1 && state.mode === 'sur-mesure' && (
                    <StepCustom
                      state={state}
                      setState={setState}
                      onNext={onNext}
                      onBack={onBack}
                      onSubmit={onSubmit}
                      busy={busy}
                    />
                  )}
                  {step === 2 && (
                    <StepDetails
                      state={state}
                      setState={setState}
                      onNext={onNext}
                      onBack={onBack}
                    />
                  )}
                  {step === 3 && (
                    <StepPayment
                      state={state}
                      setState={setState}
                      onNext={onNext}
                      onBack={onBack}
                      onSubmit={onSubmit}
                      busy={busy}
                    />
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
