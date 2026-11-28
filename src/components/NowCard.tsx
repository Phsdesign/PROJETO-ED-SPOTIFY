import { useStore, useCycleView } from '../data/store'
import { currentYM, dueDate, monthLong } from '../lib/format'
import { Avatar, Equalizer, StatusPill } from './ui'

export function NowCard({ cycleId }: { cycleId?: string }) {
  const { db } = useStore()
  const { current, member } = useCycleView(cycleId)
  if (!current) return null
  const m = member(current.memberId)
  const late = current.status === 'pendente' && current.refMonth < currentYM()
  return (
    <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-[#1f4d33] via-[#173826] to-surface p-5">
      <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-brand uppercase">
        <Equalizer /> Vez de agora
      </div>
      <div className="mt-4 flex items-center gap-4">
        <Avatar member={m} size={72} ring />
        <div className="min-w-0">
          <p className="truncate text-3xl font-extrabold tracking-tight">{m?.name}</p>
          <p className="mt-0.5 text-sm text-white/70">{monthLong(current.refMonth)}</p>
        </div>
      </div>
      <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-sm">
        <span className="text-white/70">
          Vence em <strong className="text-white">{dueDate(current.refMonth, db.group.dueDay)}</strong>
        </span>
        {late ? (
          <span className="rounded-full bg-danger/15 px-2.5 py-1 text-xs font-semibold text-danger">Em atraso</span>
        ) : (
          <StatusPill status={current.status} />
        )}
      </div>
    </div>
  )
}
