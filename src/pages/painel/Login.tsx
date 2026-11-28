import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { btnPrimary, inputCls } from '../../components/Sheet'
import { remoteEnabled, supabase } from '../../lib/supabase'

export const BRAND = 'Família Spotify'

/** onLocalLogin só é usado no modo prévia (sem Supabase). */
export default function Login({ onLocalLogin }: { onLocalLogin?: (email: string) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [resetSent, setResetSent] = useState(false)
  const valid = /\S+@\S+\.\S+/.test(email) && password.length > 0

  const submit = async () => {
    setError('')
    if (!remoteEnabled) return onLocalLogin?.(email)
    setBusy(true)
    try {
      const { error } = await supabase!.auth.signInWithPassword({ email: email.trim(), password })
      if (error) throw error
    } catch (e) {
      const msg = (e as Error).message ?? ''
      setError(
        /invalid login/i.test(msg)
          ? 'E-mail ou senha incorretos.'
          : /rate limit|seconds/i.test(msg)
            ? 'Muitas tentativas. Espere um pouco e tente de novo.'
            : 'Não foi possível entrar. Tente de novo.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-dvh place-items-center bg-gradient-to-b from-brand/10 via-page to-deep px-5">
      <div className="w-full max-w-[420px] rounded-2xl bg-white p-8 shadow-soft md:p-10">
        <div className="flex items-center justify-center gap-2.5 text-2xl font-black tracking-tight">
          <span className="grid size-9 place-items-center rounded-full bg-brand">
            <span className="size-3.5 rounded-full bg-black" />
          </span>
          {BRAND}
        </div>
        <h1 className="mt-8 text-center text-3xl font-extrabold tracking-tight">Entrar no painel</h1>
        <p className="mt-2 text-center text-sm text-muted">Área do dono do grupo. Os membros não precisam de login.</p>

        <form
          className="mt-8 space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (valid && !busy) submit()
          }}
        >
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">E-mail</span>
            <input className={inputCls} type="email" autoComplete="username" placeholder="voce@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Senha</span>
            <input className={inputCls} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          {error && <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
          <button type="submit" disabled={!valid || busy} className={`${btnPrimary} w-full py-3.5`}>
            {busy ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        {remoteEnabled && (
          <div className="mt-5 text-center">
            {resetSent ? (
              <p className="rounded-md bg-brand/10 px-3 py-2 text-sm text-brand-dark">
                Enviamos um link para {email}. Abra o e-mail e crie sua senha.
              </p>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setError('')
                  if (!/\S+@\S+\.\S+/.test(email)) return setError('Digite seu e-mail acima primeiro.')
                  setBusy(true)
                  const { error } = await supabase!.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/painel` })
                  setBusy(false)
                  if (error) setError(/rate limit|seconds/i.test(error.message) ? 'Muitos pedidos. Espere alguns minutos.' : 'Não foi possível enviar o link.')
                  else setResetSent(true)
                }}
                className="text-sm font-semibold text-muted hover:text-ink"
              >
                Primeiro acesso ou esqueci a senha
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
