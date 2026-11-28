import { Check, Clock } from 'lucide-react'
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { initials } from '../lib/format'
import type { Member, PayStatus } from '../data/types'

export function Avatar({ member, size = 40, ring = false }: { member?: Member; size?: number; ring?: boolean }) {
  const cls = `shrink-0 rounded-full object-cover bg-hover ${ring ? 'ring-2 ring-brand ring-offset-2 ring-offset-page' : ''}`
  if (member?.photo)
    return <img src={member.photo} alt={member.name} width={size} height={size} className={cls} style={{ width: size, height: size }} loading="lazy" />
  return (
    <div className={`${cls} grid place-items-center font-semibold text-muted`} style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {member ? initials(member.name) : '?'}
    </div>
  )
}

export function StatusPill({ status, compact = false }: { status: PayStatus; compact?: boolean }) {
  const paid = status === 'pago'
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold ${compact ? 'p-1' : 'px-2.5 py-1 text-xs'} ${
        paid ? 'bg-brand/15 text-brand' : 'bg-pending/15 text-pending'
      }`}
      title={paid ? 'Pago' : 'Pendente'}
    >
      {paid ? <Check size={compact ? 14 : 13} strokeWidth={3} /> : <Clock size={compact ? 14 : 13} strokeWidth={2.5} />}
      {!compact && (paid ? 'Pago' : 'Pendente')}
    </span>
  )
}

/** Barras animadas no estilo "tocando agora". */
export function Equalizer({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex h-3.5 items-end gap-[2px] ${className}`} aria-hidden>
      {[0, 0.25, 0.5].map((d) => (
        <span key={d} className="eq-bar block h-full w-[3px] rounded-sm bg-brand" style={{ animationDelay: `${d}s` }} />
      ))}
    </span>
  )
}

/** Capa em mosaico com as fotos do grupo, como capa de playlist. */
export function CoverMosaic({ members, size = 'lg' }: { members: Member[]; size?: 'sm' | 'lg' }) {
  const four = members.slice(0, 4)
  return (
    <div
      className={`grid shrink-0 grid-cols-2 overflow-hidden rounded-md shadow-[0_8px_40px_rgba(0,0,0,0.6)] ${
        size === 'lg' ? 'size-40 md:size-56' : 'size-12'
      }`}
    >
      {four.map((m) => (
        <img key={m.id} src={m.photo} alt="" className="size-full object-cover" />
      ))}
    </div>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-xl bg-surface shadow-soft p-5 ${className}`}>{children}</section>
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-lg font-bold tracking-tight md:text-xl">{children}</h2>
      {action}
    </div>
  )
}

/* Toast simples */
const ToastCtx = createContext<(msg: string) => void>(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null)
  const show = useCallback((m: string) => {
    setMsg(m)
    window.setTimeout(() => setMsg((cur) => (cur === m ? null : cur)), 2200)
  }, [])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center md:bottom-8">
        {msg && (
          <div className="animate-rise rounded-lg bg-ink px-4 py-3 text-sm font-semibold text-white shadow-2xl">{msg}</div>
        )}
      </div>
    </ToastCtx.Provider>
  )
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  }
}
