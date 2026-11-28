import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// Chave "publishable": é pública por definição e pode ficar no código do site.
// Pode ser trocada por VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY no .env.local.
const DEFAULT_URL = 'https://ermpwhgzkekwegowjzmf.supabase.co'
const DEFAULT_KEY = 'sb_publishable_tMFNQVxAAbYNT0P9rZyhrA_MACAMxOD'

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || DEFAULT_URL
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || DEFAULT_KEY

/** A prévia publicada no Claude (modo artifact) roda sem banco, com os dados no navegador. */
export const remoteEnabled = import.meta.env.MODE !== 'artifact' && Boolean(url && key)

/** Link de "criar/redefinir senha" vindo do e-mail (lido antes do cliente consumir a URL). */
export const isRecoveryLink = typeof location !== 'undefined' && /type=(recovery|invite)/.test(location.hash + location.search)

export const supabase: SupabaseClient | null = remoteEnabled
  ? createClient(url!, key!, { auth: { flowType: 'implicit', persistSession: true, detectSessionInUrl: true } })
  : null

export const useHashRouter = import.meta.env.VITE_ROUTER === 'hash'

export const photoUrl = (path?: string | null) =>
  path && supabase ? supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl : undefined

/** Link público do grupo, no formato do roteador em uso. */
export const publicLink = (slug: string, token: string) =>
  useHashRouter
    ? `${location.origin}${location.pathname}#/g/${slug}?t=${token}`
    : `${location.origin}/`
