import type { Installment, Member } from '../data/types'
import { monthLabel } from '../lib/format'
import { Avatar, Equalizer, StatusPill } from './ui'

interface Props {
  rows: Installment[]
  member: (id: string) => Member | undefined
  currentId?: string
  onRowClick?: (row: Installment) => void
  actionLabel?: string
}

export function MonthList({ rows, member, currentId, onRowClick, actionLabel }: Props) {
  const semesters = [1, 2] as const
  return (
    <div className="space-y-8">
      {semesters.map((s) => {
        const list = rows.filter((r) => r.semester === s)
        if (!list.length) return null
        return (
          <div key={s}>
            <div className="mb-2 flex items-baseline justify-between px-2">
              <h3 className="text-base font-bold md:text-lg">{s}º semestre</h3>
              <span className="text-xs text-muted">
                {monthLabel(list[0].refMonth)} a {monthLabel(list[list.length - 1].refMonth)}
              </span>
            </div>
            <div className="hidden grid-cols-[32px_1fr_120px_110px] gap-4 border-b border-line px-4 pb-2 text-xs font-semibold tracking-wider text-muted uppercase md:grid">
              <span>#</span>
              <span>Membro</span>
              <span>Mês</span>
              <span className="text-right">Status</span>
            </div>
            <ul className="mt-1">
              {list.map((r, idx) => {
                const m = member(r.memberId)
                const isCurrent = r.id === currentId
                const Tag = onRowClick ? 'button' : 'div'
                return (
                  <li key={r.id}>
                    <Tag
                      onClick={onRowClick ? () => onRowClick(r) : undefined}
                      className={`group grid w-full grid-cols-[24px_1fr_auto] items-center gap-3 rounded-md px-2 py-2 text-left transition md:grid-cols-[32px_1fr_120px_110px] md:gap-4 md:px-4 ${
                        isCurrent ? 'bg-white/[0.07]' : 'hover:bg-white/[0.05]'
                      }`}
                      title={actionLabel}
                    >
                      <span className="text-center text-sm text-muted tabular-nums md:text-left md:text-base">
                        {isCurrent ? <Equalizer /> : (s - 1) * 6 + idx + 1}
                      </span>
                      <span className="flex min-w-0 items-center gap-3">
                        <Avatar member={m} size={44} />
                        <span className="min-w-0">
                          <span className={`block truncate font-semibold ${isCurrent ? 'text-brand' : 'text-white'}`}>{m?.name ?? 'Sem membro'}</span>
                          <span className="block text-sm text-muted md:hidden">{monthLabel(r.refMonth)}</span>
                          {isCurrent && <span className="hidden text-xs text-muted md:block">Vez de agora</span>}
                        </span>
                      </span>
                      <span className="hidden text-sm text-muted tabular-nums md:block">{monthLabel(r.refMonth)}</span>
                      <span className="flex justify-end">
                        <span className="md:hidden">
                          <StatusPill status={r.status} compact />
                        </span>
                        <span className="hidden md:inline-flex">
                          <StatusPill status={r.status} />
                        </span>
                      </span>
                    </Tag>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </div>
  )
}
