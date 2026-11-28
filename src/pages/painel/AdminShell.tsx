import { CalendarRange, Cloud, CloudOff, ExternalLink, History, Home, Loader2, LogOut, Settings, Users } from 'lucide-react'
import { createContext, useContext } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { CoverMosaic } from '../../components/ui'
import { useStore } from '../../data/store'

import { BRAND } from './Login'
export { BRAND }

const NAV = [
  { to: '/painel', label: 'Início', icon: Home, end: true },
  { to: '/painel/membros', label: 'Membros', icon: Users },
  { to: '/painel/ciclo', label: 'Ciclo', icon: CalendarRange },
  { to: '/painel/historico', label: 'Histórico', icon: History },
  { to: '/painel/ajustes', label: 'Ajustes', icon: Settings },
]

const AuthCtx = createContext<{ logout: () => void; email: string }>({ logout: () => {}, email: '' })
export const AuthProvider = AuthCtx.Provider
export const useAuth = () => useContext(AuthCtx)

function SyncBadge() {
  const { mode, sync, retrySync } = useStore()
  if (mode === 'local') return <span className="rounded-full bg-black/[0.05] px-2 py-0.5 text-[11px] font-semibold text-muted">Prévia</span>
  if (sync === 'saving') return <span className="flex items-center gap-1 text-[11px] font-semibold text-muted"><Loader2 size={12} className="animate-spin" /> Salvando</span>
  if (sync === 'error')
    return (
      <button onClick={retrySync} className="flex items-center gap-1 text-[11px] font-semibold text-danger hover:underline" title="Tentar salvar de novo">
        <CloudOff size={12} /> Erro ao salvar. Tentar de novo
      </button>
    )
  return <span className="flex items-center gap-1 text-[11px] font-semibold text-brand"><Cloud size={12} /> Salvo</span>
}

export default function AdminShell() {
  const { email, logout } = useAuth()
  const { db } = useStore()
  const loc = useLocation()

  const active = db.members.filter((m) => m.active)
  const current = NAV.find((n) => (n.end ? loc.pathname === n.to : loc.pathname.startsWith(n.to)))

  return (
    <>
      <div className="flex min-h-dvh gap-2 bg-deep md:p-2">
        {/* Menu lateral (desktop) */}
        <aside className="sticky top-2 hidden h-[calc(100dvh-16px)] w-[280px] shrink-0 flex-col gap-2 md:flex">
          <div className="rounded-lg bg-page px-6 py-5">
            <Link to="/painel" className="flex items-center gap-2.5 text-xl font-black tracking-tight">
              <span className="grid size-8 place-items-center rounded-full bg-brand">
                <span className="size-3 rounded-full bg-black" />
              </span>
              {BRAND}
            </Link>
            <div className="mt-2"><SyncBadge /></div>
            <nav className="mt-6 space-y-1">
              {NAV.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex items-center gap-4 rounded-md px-3 py-2.5 font-bold transition ${isActive ? 'text-ink' : 'text-muted hover:text-ink'}`
                  }
                >
                  <Icon size={22} /> {label}
                </NavLink>
              ))}
            </nav>
          </div>
          <div className="flex flex-1 flex-col rounded-lg bg-page p-3">
            <p className="px-3 pt-2 pb-3 text-sm font-bold text-muted">Seu grupo</p>
            <Link to="/" className="flex items-center gap-3 rounded-md p-2 transition hover:bg-hover">
              <CoverMosaic members={active} size="sm" />
              <span className="min-w-0">
                <span className="block truncate font-semibold">{db.group.name}</span>
                <span className="block text-sm text-muted">Página do grupo • {active.length} membros</span>
              </span>
            </Link>
            <div className="mt-auto flex items-center justify-between gap-2 px-2 pt-4 text-xs text-subtle">
              <span className="truncate">{email}</span>
              <button onClick={logout} className="flex items-center gap-1 font-semibold hover:text-ink">
                <LogOut size={14} /> Sair
              </button>
            </div>
          </div>
        </aside>

        {/* Conteúdo */}
        <div className="min-w-0 flex-1 overflow-hidden bg-page md:rounded-lg">
          <header className="sticky top-0 z-30 flex items-center justify-between bg-white/90 border-b border-line px-5 py-3 backdrop-blur md:hidden">
            <span className="flex items-center gap-2 text-lg font-bold">{current?.label ?? BRAND} <SyncBadge /></span>
            <Link to="/" className="flex items-center gap-1.5 rounded-full bg-black/[0.05] px-3 py-1.5 text-xs font-bold">
              Página do grupo <ExternalLink size={13} />
            </Link>
          </header>
          <div className="pb-28 md:pb-10">
            <Outlet />
          </div>
        </div>

        {/* Abas inferiores (celular) */}
        <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 bg-gradient-to-t from-white via-white/95 to-white/90 border-t border-line pt-2 backdrop-blur md:hidden">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 pb-2 text-[11px] font-semibold ${isActive ? 'text-ink' : 'text-muted'}`
              }
            >
              <Icon size={23} /> {label}
            </NavLink>
          ))}
        </nav>
      </div>
    </>
  )
}

export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="bg-gradient-to-b from-brand/10 to-page px-5 pt-6 pb-6 md:px-8 md:pt-10">
      {eyebrow && <p className="text-sm font-semibold text-muted">{eyebrow}</p>}
      <h1 className="mt-1 text-3xl font-black tracking-tight md:text-5xl">{title}</h1>
      {children}
    </div>
  )
}
