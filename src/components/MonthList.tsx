import { Check } from 'lucide-react'
import type { Installment, Member, PayStatus } from '../data/types'
import { monthLabel } from '../lib/format'
import { Avatar } from './ui'

interface Props {
  rows: Installment[]
  member: (id: string) => Member | undefined
  currentId?: string
  onRowClick?: (row: Installment) => void
  actionLabel?: string
}

/** Caixinha de status no estilo do cartão: verde marcada (pago) ou vazia (pendente). */
export function StatusBox({ status, size = 28 }: { status: PayStatus; size?: number }) {
  const paid = status === 'pago'
  return (
    <span
      title={paid ? 'Pago' : 'Pendente'}
      aria-label={paid ? 'Pago' : 'Pendente'}
      className={`grid shrink-0 place-items-center rounded-lg transition ${
        paid ? 'bg-brand text-white shadow-[0_4px_10px_-2px_rgba(22,163,74,0.45)]' : 'border-2 border-line-strong bg-white'
      }`}
      style={{ width: size, height: size }}
    >
      {paid && <Check size={size * 0.62} strokeWidth={3.5} />}
    </span>
  )
}

export function MonthList({ rows, member, currentId, onRowClick, actionLabel }: Props) {
  return (
    <div className="space-y-7">
      {([1, 2] as const).map((s) => {
        const list = rows.filter((r) => r.semester === s)
        if (!list.length) return null
        const paid = list.filter((r) => r.status === 'pago').length
        return (
          <section key={s}>
            <div className="mb-2.5 grid grid-cols-[1fr_auto_1fr] items-end gap-3 px-2 text-sm font-bold text-muted">
              <span>Membros</span>
              <span className="text-center text-base font-extrabold text-ink">{s}º Semestre</span>
              <span className="text-right">
                Status <span className="font-semibold text-subtle">{paid}/{list.length}</span>
              </span>
            </div>
            <ul className="overflow-hidden rounded-3xl bg-surface shadow-soft">
              {list.map((r, idx) => {
                const m = member(r.memberId)
                const isCurrent = r.id === currentId
                const Tag = onRowClick ? 'button' : 'div'
                return (
                  <li key={r.id} className={idx ? 'border-t border-line' : ''}>
                    <Tag
                      onClick={onRowClick ? () => onRowClick(r) : undefined}
                      title={actionLabel}
                      className={`flex w-full items-center gap-3.5 px-4 py-3 text-left transition md:gap-5 md:px-6 ${
                        isCurrent ? 'bg-brand/[0.07]' : onRowClick ? 'hover:bg-black/[0.025]' : ''
                      }`}
                    >
                      <Avatar member={m} size={46} ring={isCurrent} />
                      <span className="flex min-w-0 flex-1 items-center gap-2">
                        <span className="truncate text-[15px] font-semibold text-ink md:text-base">{m?.name ?? 'Sem membro'}</span>
                        {isCurrent && <span className="shrink-0 rounded-full bg-brand px-2 py-0.5 text-[11px] font-bold text-white">Vez de agora</span>}
                      </span>
                      <span className="text-sm font-semibold text-muted tabular-nums">{monthLabel(r.refMonth)}</span>
                      <span className="flex w-10 justify-end md:w-14">
                        <StatusBox status={r.status} />
                      </span>
                    </Tag>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
