import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** Sem chaves configuradas o app roda em modo prévia (dados no navegador). */
export const remoteEnabled = Boolean(url && key)

export const supabase: SupabaseClient | null = remoteEnabled
  ? createClient(url!, key!, { auth: { flowType: 'pkce', persistSession: true, detectSessionInUrl: true } })
  : null

export const useHashRouter = import.meta.env.VITE_ROUTER === 'hash'

export const photoUrl = (path?: string | null) =>
  path && supabase ? supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl : undefined

/** Link público do grupo, no formato do roteador em uso. */
export const publicLink = (slug: string, token: string) =>
  useHashRouter
    ? `${location.origin}${location.pathname}#/g/${slug}?t=${token}`
    : `${location.origin}/g/${slug}?t=${token}`
