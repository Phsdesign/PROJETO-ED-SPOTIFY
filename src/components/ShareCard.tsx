// Cartão vertical para exportar em PNG e mandar no WhatsApp (substitui a arte feita à mão).
import { forwardRef } from 'react'
import { useStore, useCycleView } from '../data/store'
import { brl, formatPixKey, monthLabel } from '../lib/format'
import { usePix, QrImage } from './PixCard'

export const ShareCard = forwardRef<HTMLDivElement, { cycleId?: string }>(function ShareCard({ cycleId }, ref) {
  const { db } = useStore()
  const g = db.group
  const { cycle, rows, member, current } = useCycleView(cycleId)
  const payload = usePix()
  return (
    <div ref={ref} className="w-[540px] bg-page p-8 font-sans text-white" style={{ fontFamily: 'Figtree Variable, sans-serif' }}>
      <div className="rounded-2xl bg-gradient-to-br from-[#1f4d33] to-surface p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-bold tracking-widest text-brand uppercase">{g.service}</p>
            <h1 className="mt-1 text-4xl font-black tracking-tight">{g.name}</h1>
            <p className="mt-1 text-white/70">{cycle.label}</p>
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold text-white/70">Ano</p>
            <p className="text-5xl leading-none font-black">{cycle.yearNumber}</p>
          </div>
        </div>
        <div className="mt-6 flex items-center gap-5">
          <QrImage payload={payload} size={120} />
          <div className="space-y-2">
            <p className="text-sm text-white/70">
              Valor <strong className="block text-2xl text-white">{brl(g.priceCents)}</strong>
            </p>
            <p className="text-sm text-white/70">
              Vencimento <strong className="text-white">dia {g.dueDay}</strong>
            </p>
            <p className="text-sm text-white/70">
              PIX <strong className="text-white">{formatPixKey(g.pixKey, g.pixKeyType)}</strong>
            </p>
          </div>
        </div>
      </div>
      {[1, 2].map((s) => (
        <div key={s} className="mt-6">
          <p className="mb-2 px-1 text-sm font-bold text-muted">{s}º semestre</p>
          <div className="rounded-2xl bg-surface p-2">
            {rows
              .filter((r) => r.semester === s)
              .map((r) => {
                const m = member(r.memberId)
                const isCur = r.id === current?.id
                return (
                  <div key={r.id} className={`flex items-center gap-3 rounded-lg px-3 py-2 ${isCur ? 'bg-white/[0.07]' : ''}`}>
                    <img src={m?.photo} alt="" className="size-9 rounded-full object-cover" />
                    <span className={`flex-1 font-semibold ${isCur ? 'text-brand' : ''}`}>{m?.name}</span>
                    <span className="w-20 text-sm text-muted">{monthLabel(r.refMonth)}</span>
                    <span
                      className={`grid size-6 place-items-center rounded-full text-xs font-black ${
                        r.status === 'pago' ? 'bg-brand text-black' : 'border-2 border-[#535353]'
                      }`}
                    >
                      {r.status === 'pago' ? '✓' : ''}
                    </span>
                  </div>
                )
              })}
          </div>
        </div>
      ))}
      <p className="mt-5 text-center text-xs text-subtle">Validade da lista: 12 meses</p>
    </div>
  )
})
