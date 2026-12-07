// Le dernier devis / la dernière facture FINALISÉ(E) sur une réservation fixe
// son montant : la réservation affiche le même total que le document, et le
// recalcul automatique du prix ne le remplace plus (price_override).
import type { SupabaseClient } from '@supabase/supabase-js'
import { splitPlan } from './server-pricing.js'

export async function applyDocumentTotal(
  supabase: SupabaseClient,
  reservationId: string,
  totals: { totalHt: number; totalTtc: number },
): Promise<string | null> {
  const { data: r } = await supabase
    .from('reservations')
    .select('id, payment_plan, arrival_date')
    .eq('id', reservationId)
    .maybeSingle()
  if (!r) return 'Réservation introuvable'
  const patch: Record<string, unknown> = {
    amount: totals.totalTtc,
    total_ttc: totals.totalTtc,
    total_ht: totals.totalHt,
    price_override: true,
  }
  // Paiement en 2 fois : échéancier recalculé sur le nouveau total.
  if (r.payment_plan === 'split' && r.arrival_date) {
    const plan = splitPlan(totals.totalTtc, r.arrival_date)
    patch.deposit_amount = plan.deposit
    patch.balance_amount = plan.balance
    patch.balance_due_date = plan.balanceDueDate
  }
  const { error } = await supabase.from('reservations').update(patch).eq('id', reservationId)
  return error ? error.message : null
}
