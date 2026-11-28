// Decide de onde vêm os dados: prévia local ou Supabase.
import type { Session } from '@supabase/supabase-js'
import { Loader2, SearchX } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { fetchHome, fetchOwner, fetchPublic } from '../data/remote'
import { StoreProvider } from '../data/store'
import type { DB } from '../data/types'
import { isRecoveryLink, remoteEnabled, supabase } from '../lib/supabase'
import { btnPrimary, inputCls } from '../components/Sheet'
import AdminShell, { AuthProvider } from './painel/AdminShell'
import Login from './painel/Login'
import PublicGroup from './PublicGroup'

function Splash({ text = 'Carregando...' }: { text?: string }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-page text-muted">
      <span className="flex items-center gap-2 text-sm font-semibold">
        <Loader2 size={18} className="animate-spin text-brand" /> {text}
      </span>
    </div>
  )
}

function Message({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-gradient-to-b from-brand/10 via-page to-deep px-6 text-center">
      <div className="max-w-sm">
        <SearchX size={40} className="mx-auto text-muted" />
        <h1 className="mt-4 text-2xl font-extrabold">{title}</h1>
        <p className="mt-2 text-sm text-muted">{text}</p>
        {action && <div className="mt-6">{action}</div>}
      </div>
    </div>
  )
}

/* ---------------- Página pública ---------------- */

export function PublicGate({ home = false }: { home?: boolean }) {
  const { slug = '' } = useParams()
  const [params] = useSearchParams()
  const token = params.get('t') ?? ''
  const navigate = useNavigate()
  const [state, setState] = useState<{ db?: DB | null; error?: boolean }>({})

  useEffect(() => {
    if (!remoteEnabled) return
    ;(home ? fetchHome() : fetchPublic(slug, token))
      .then((db) => setState({ db }))
      .catch(() => setState({ error: true }))
  }, [home, slug, token])

  // Quem volta do link de login do e-mail cai na página inicial: manda para o painel.
  useEffect(() => {
    if (!home || !supabase) return
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN') navigate('/painel', { replace: true })
    })
    return () => data.subscription.unsubscribe()
  }, [home, navigate])

  if (!remoteEnabled) return <PublicGroup />
  if (state.error) return <Message title="Sem conexão" text="Não foi possível carregar o grupo agora. Tente de novo em instantes." />
  if (state.db === undefined) return <Splash />
  if (state.db === null)
    return <Message title="Link inválido" text="Este link não existe ou foi trocado pelo dono do grupo. Peça o link novo no grupo." />
  return (
    <StoreProvider initial={state.db} mode="readonly">
      <PublicGroup />
    </StoreProvider>
  )
}

/* ---------------- Painel do dono ---------------- */

function LocalAdmin() {
  const read = () => {
    try {
      return sessionStorage.getItem('rodizio-email') ?? ''
    } catch {
      return ''
    }
  }
  const [email, setEmail] = useState(read)
  const save = (v: string) => {
    try {
      if (v) sessionStorage.setItem('rodizio-email', v)
      else sessionStorage.removeItem('rodizio-email')
    } catch {
      /* sem armazenamento */
    }
    setEmail(v)
  }
  if (!email) return <Login onLocalLogin={save} />
  return (
    <AuthProvider value={{ email, logout: () => save('') }}>
      <AdminShell />
    </AuthProvider>
  )
}

function RemoteAdmin() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [db, setDb] = useState<DB | null | undefined>(undefined)
  const [error, setError] = useState(false)
  const [mustSetPassword, setMustSetPassword] = useState(isRecoveryLink)

  useEffect(() => {
    supabase!.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase!.auth.onAuthStateChange((e, s) => {
      setSession(s)
      if (e === 'PASSWORD_RECOVERY') setMustSetPassword(true)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user.id
  useEffect(() => {
    if (!userId) return
    setDb(undefined)
    fetchOwner()
      .then(setDb)
      .catch(() => setError(true))
  }, [userId])

  if (session === undefined) return <Splash />
  if (!session) return <Login />
  if (mustSetPassword) return <SetPassword onDone={() => setMustSetPassword(false)} />
  const logout = () => {
    supabase!.auth.signOut()
  }
  if (error) return <Message title="Sem conexão" text="Não foi possível carregar seus dados. Tente de novo em instantes." />
  if (db === undefined) return <Splash text="Carregando seu grupo..." />
  if (db === null)
    return (
      <Message
        title="Nenhum grupo nesta conta"
        text={`A conta ${session.user.email} ainda não tem grupo. Rode o seed.sql no Supabase com este e-mail.`}
        action={
          <button onClick={logout} className="rounded-full border border-line-strong px-5 py-2.5 text-sm font-bold hover:border-ink">
            Sair
          </button>
        }
      />
    )
  return (
    <AuthProvider value={{ email: session.user.email ?? '', logout }}>
      <StoreProvider initial={db} mode="remote">
        <AdminShell />
      </StoreProvider>
    </AuthProvider>
  )
}

export function AdminGate() {
  return remoteEnabled ? <RemoteAdmin /> : <LocalAdmin />
}

export function RootRedirect() {
  const navigate = useNavigate()
  // Quem chega pelo link de convite ou de login já fica com sessão: vai direto ao painel.
  useEffect(() => {
    if (!supabase) return
    const go = (has: boolean) => has && navigate('/painel', { replace: true })
    supabase.auth.getSession().then(({ data }) => go(!!data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => go(!!s))
    return () => data.subscription.unsubscribe()
  }, [navigate])
  return (
    <Message
      title="Família Spotify"
      text="Abra o link do grupo que o dono mandou. Se você é o dono, entre no painel."
      action={
        <Link to="/painel" className="rounded-full bg-brand px-6 py-3 font-bold text-white">
          Área do dono
        </Link>
      }
    />
  )
}

/** Tela que aparece ao abrir o link de "criar/redefinir senha" do e-mail. */
function SetPassword({ onDone }: { onDone: () => void }) {
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const ok = pw.length >= 6 && pw === pw2

  return (
    <div className="grid min-h-dvh place-items-center bg-gradient-to-b from-brand/10 via-page to-deep px-5">
      <form
        className="w-full max-w-[420px] space-y-4 rounded-2xl bg-white p-8 shadow-soft md:p-10"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!ok || busy) return
          setBusy(true)
          setError('')
          const { error } = await supabase!.auth.updateUser({ password: pw })
          setBusy(false)
          if (error) setError(/weak|short|length/i.test(error.message) ? 'Senha muito fraca. Use pelo menos 6 caracteres.' : 'Não foi possível salvar a senha.')
          else {
            history.replaceState(null, '', location.pathname)
            onDone()
          }
        }}
      >
        <h1 className="text-center text-2xl font-extrabold tracking-tight">Crie sua senha</h1>
        <p className="text-center text-sm text-muted">Mínimo de 6 caracteres. Você vai usar essa senha para entrar no painel.</p>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Nova senha</span>
          <input className={inputCls} type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Repita a senha</span>
          <input className={inputCls} type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
        </label>
        {pw2 && pw !== pw2 && <p className="text-sm text-danger">As senhas não são iguais.</p>}
        {error && <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
        <button type="submit" disabled={!ok || busy} className={`${btnPrimary} w-full py-3.5`}>
          {busy ? 'Salvando...' : 'Salvar senha e entrar'}
        </button>
      </form>
    </div>
  )
}
