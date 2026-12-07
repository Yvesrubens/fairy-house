// Vérifie que la requête vient d'un admin connecté et renvoie un client
// Supabase agissant en son nom (les règles d'accès admin s'appliquent).
// En cas d'échec, la réponse HTTP est envoyée et la fonction renvoie null.
import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.SUPABASE_URL as string
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY as string

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function requireAdmin(req: any, res: any): Promise<SupabaseClient | null> {
  const auth = req.headers.authorization || ''
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : ''
  if (!token) {
    res.status(401).json({ error: 'Non authentifié' })
    return null
  }
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  })
  const { data: userData, error: userErr } = await supabase.auth.getUser(token)
  if (userErr || !userData.user) {
    res.status(401).json({ error: 'Session invalide' })
    return null
  }
  const { data: adminRow } = await supabase
    .from('admins')
    .select('id')
    .eq('id', userData.user.id)
    .maybeSingle()
  if (!adminRow) {
    res.status(403).json({ error: 'Accès réservé aux administrateurs' })
    return null
  }
  return supabase
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function readBody(req: any): Record<string, any> {
  return typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}
}
