import { supabase } from './supabase'

// Appels admin aux endpoints de documents (/api/devis, /api/factures) avec la
// session de l'admin connecté.
export interface DocResult {
  ok?: boolean
  id?: string
  reference?: string
  pdf?: string
  warning?: string
  error?: string
}

export async function callDocApi(
  endpoint: '/api/devis' | '/api/factures',
  payload: Record<string, unknown>,
): Promise<DocResult> {
  const { data } = await supabase.auth.getSession()
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${data.session?.access_token}`,
    },
    body: JSON.stringify(payload),
  })
  const body = (await res.json().catch(() => ({}))) as DocResult
  if (!res.ok) throw new Error(body.error || 'Action impossible')
  return body
}
