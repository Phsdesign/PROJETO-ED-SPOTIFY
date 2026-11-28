import { useStore, useCycleView } from '../data/store'
import { currentYM, dueDate, monthLong } from '../lib/format'
import { StatusBox } from './MonthList'
import { Avatar, Equalizer } from './ui'

export function NowCard({ cycleId }: { cycleId?: string }) {
  const { db } = useStore()
  const { current, member } = useCycleView(cycleId)
  if (!current) return null
  const m = member(current.memberId)
  const late = current.status === 'pendente' && current.refMonth < currentYM()
  return (
    <div className="rounded-3xl bg-surface p-5 shadow-soft">
      <div className="flex items-center gap-2 text-sm font-bold text-brand">
        <Equalizer /> Vez de agora
      </div>
      <div className="mt-4 flex items-center gap-4">
        <Avatar member={m} size={68} ring />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[28px] leading-tight font-extrabold text-ink">{m?.name}</p>
          <p className="text-sm font-medium text-muted">{monthLong(current.refMonth)}</p>
        </div>
        <StatusBox status={current.status} size={34} />
      </div>
      <div className="mt-4 flex items-center justify-between rounded-2xl bg-page px-4 py-3 text-sm">
        <span className="text-muted">
          Vence em <strong className="text-ink">{dueDate(current.refMonth, db.group.dueDay)}</strong>
        </span>
        {late ? (
          <span className="rounded-full bg-danger/10 px-2.5 py-1 text-xs font-bold text-danger">Em atraso</span>
        ) : (
          <span className={`text-xs font-bold ${current.status === 'pago' ? 'text-brand' : 'text-pending'}`}>
            {current.status === 'pago' ? 'Pago' : 'Aguardando'}
          </span>
        )}
      </div>
    </div>
  )
}
