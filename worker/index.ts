// Worker do Cloudflare: serve o site (Static Assets) e roda o cron diário.
// O cron consulta o Supabase para o projeto Free não pausar e, aos domingos,
// guarda um backup em JSON no R2 (opcional, só se o bucket estiver configurado).

interface Env {
  ASSETS: Fetcher
  SUPABASE_URL: string
  SUPABASE_ANON_KEY: string
  SUPABASE_SERVICE_ROLE_KEY?: string
  BACKUPS?: R2Bucket
}

async function keepAlive(env: Env) {
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/keep_alive`, {
    method: 'POST',
    headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${env.SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' },
    body: '{}',
  })
  if (!res.ok) throw new Error(`keep_alive falhou: ${res.status}`)
}

async function backup(env: Env) {
  if (!env.BACKUPS || !env.SUPABASE_SERVICE_ROLE_KEY) return
  const key = env.SUPABASE_SERVICE_ROLE_KEY
  const tables = ['groups', 'members', 'cycles', 'installments']
  const dump: Record<string, unknown> = { created_at: new Date().toISOString() }
  for (const t of tables) {
    const res = await fetch(`${env.SUPABASE_URL}/rest/v1/${t}?select=*`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })
    if (!res.ok) throw new Error(`backup ${t} falhou: ${res.status}`)
    dump[t] = await res.json()
  }
  const name = `backup-${new Date().toISOString().slice(0, 10)}.json`
  await env.BACKUPS.put(name, JSON.stringify(dump), { httpMetadata: { contentType: 'application/json' } })
}

export default {
  // Os arquivos do site são servidos antes do Worker; isto só cobre o que sobrar.
  async fetch(request, env) {
    return env.ASSETS.fetch(request)
  },

  async scheduled(_event, env, ctx) {
    ctx.waitUntil(
      (async () => {
        await keepAlive(env)
        if (new Date().getUTCDay() === 0) await backup(env)
      })(),
    )
  },
} satisfies ExportedHandler<Env>
