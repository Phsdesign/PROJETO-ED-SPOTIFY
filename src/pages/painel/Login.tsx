import { ArrowLeft, Mail } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { btnPrimary, inputCls } from '../../components/Sheet'
import { remoteEnabled, supabase, useHashRouter } from '../../lib/supabase'

export const BRAND = 'Família Spotify'

/** onLocalLogin só é usado no modo prévia (sem Supabase). */
export default function Login({ onLocalLogin }: { onLocalLogin?: (email: string) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [usePassword, setUsePassword] = useState(false)
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const valid = /\S+@\S+\.\S+/.test(email) && (!usePassword || password.length >= 6)

  const submit = async () => {
    setError('')
    if (!remoteEnabled) return setSent(true)
    setBusy(true)
    try {
      if (usePassword) {
        const { error } = await supabase!.auth.signInWithPassword({ email, password })
        if (error) throw error
      } else {
        const redirect = useHashRouter ? `${location.origin}${location.pathname}` : `${location.origin}/painel`
        const { error } = await supabase!.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect, shouldCreateUser: false } })
        if (error) throw error
        setSent(true)
      }
    } catch (e) {
      const msg = (e as Error).message ?? ''
      setError(
        /invalid login/i.test(msg)
          ? 'E-mail ou senha incorretos.'
          : /rate limit|seconds/i.test(msg)
            ? 'Muitas tentativas. Espere um pouco e tente de novo.'
            : /signups not allowed|not found/i.test(msg)
              ? 'Este e-mail não tem acesso ao painel.'
              : 'Não foi possível entrar. Tente de novo.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-dvh place-items-center bg-gradient-to-b from-brand/10 via-page to-deep px-5">
      <div className="w-full max-w-[420px] rounded-2xl bg-white shadow-soft p-8 shadow-2xl md:p-10">
        <div className="flex items-center justify-center gap-2.5 text-2xl font-black tracking-tight">
          <span className="grid size-9 place-items-center rounded-full bg-brand">
            <span className="size-3.5 rounded-full bg-black" />
          </span>
          {BRAND}
        </div>
        <h1 className="mt-8 text-center text-3xl font-extrabold tracking-tight">Entrar no painel</h1>
        <p className="mt-2 text-center text-sm text-muted">Área do dono do grupo. Os membros não precisam de login.</p>

        {!sent ? (
          <form
            className="mt-8 space-y-4"
            onSubmit={(e) => {
              e.preventDefault()
              if (valid && !busy) submit()
            }}
          >
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">E-mail</span>
              <input className={inputCls} type="email" autoComplete="email" placeholder="voce@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            {usePassword && (
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold">Senha</span>
                <input className={inputCls} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
            )}
            {error && <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
            <button type="submit" disabled={!valid || busy} className={`${btnPrimary} w-full py-3.5`}>
              {busy ? 'Entrando...' : usePassword ? 'Entrar' : 'Receber link de acesso'}
            </button>
            {remoteEnabled && (
              <button type="button" onClick={() => setUsePassword((v) => !v)} className="w-full text-center text-sm font-semibold text-muted hover:text-ink">
                {usePassword ? 'Prefiro receber um link por e-mail' : 'Entrar com senha'}
              </button>
            )}
          </form>
        ) : (
          <div className="animate-rise mt-8 text-center">
            <div className="mx-auto grid size-14 place-items-center rounded-full bg-brand/15 text-brand">
              <Mail size={26} />
            </div>
            <p className="mt-4 text-sm text-muted">
              Enviamos um link para <strong className="text-ink">{email}</strong>. Abra o e-mail neste aparelho para entrar.
            </p>
            {!remoteEnabled && (
              <button onClick={() => onLocalLogin?.(email)} className={`${btnPrimary} mt-6 w-full py-3.5`}>
                Entrar (prévia)
              </button>
            )}
            {remoteEnabled && (
              <button onClick={() => setSent(false)} className="mt-6 text-sm font-semibold text-muted hover:text-ink">
                Usar outro e-mail
              </button>
            )}
          </div>
        )}

        <Link to="/" className="mt-8 flex items-center justify-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
          <ArrowLeft size={15} /> Voltar
        </Link>
      </div>
    </div>
  )
}
