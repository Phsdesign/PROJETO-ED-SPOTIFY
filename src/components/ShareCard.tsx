// Cartão vertical para exportar em PNG e mandar no WhatsApp, no mesmo visual da página.
import { Check, Music2 } from 'lucide-react'
import { forwardRef } from 'react'
import { useStore, useCycleView } from '../data/store'
import { brl, formatPixKey, monthLabel } from '../lib/format'
import { QrFrame, usePix } from './PixCard'

export const ShareCard = forwardRef<HTMLDivElement, { cycleId?: string }>(function ShareCard({ cycleId }, ref) {
  const { db } = useStore()
  const g = db.group
  const { cycle, rows, member, current } = useCycleView(cycleId)
  const payload = usePix()
  const isActive = cycle.status === 'ativo'
  return (
    <div ref={ref} className="w-[540px] bg-page p-7 text-ink" style={{ fontFamily: 'Figtree Variable, sans-serif' }}>
      <div className="flex items-center justify-between rounded-[26px] bg-white px-7 py-6 shadow-soft">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[34px] leading-none font-black tracking-tight">{g.name}</h1>
            <span className="grid size-8 place-items-center rounded-full bg-brand text-white">
              <Music2 size={17} strokeWidth={2.6} />
            </span>
          </div>
          <p className="mt-2 text-lg font-bold text-muted">{cycle.label}</p>
        </div>
        <div className="text-center leading-none">
          <p className="text-2xl font-black">Ano</p>
          <p className="text-5xl font-black">{cycle.yearNumber}</p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-[1fr_auto] items-center gap-5 rounded-[26px] bg-white p-6 shadow-soft">
        <div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="mb-1.5 text-center text-base font-extrabold">Venc.</p>
              <div className="grid h-[86px] place-items-center rounded-2xl bg-gradient-to-br from-[#ffa133] to-due text-center text-[22px] leading-tight font-extrabold text-white">
                <span>
                  Dia
                  <br />
                  {g.dueDay}
                </span>
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-center text-base font-extrabold">Valor</p>
              <div className="grid h-[86px] place-items-center rounded-2xl bg-gradient-to-br from-[#5b52ff] to-price text-lg font-extrabold text-white">
                {brl(g.priceCents).replace(/\s/g, '')}
              </div>
            </div>
          </div>
          <p className="mt-3 text-center text-sm font-semibold text-subtle">{g.service}</p>
        </div>
        <div className="flex flex-col items-center">
          <p className="mb-1.5 text-xs font-bold text-qr">
            Chave PIX: <span className="text-danger">{formatPixKey(g.pixKey, g.pixKeyType)}</span>
          </p>
          <QrFrame payload={payload} size={118} />
        </div>
      </div>

      {[1, 2].map((s) => (
        <div key={s} className="mt-5">
          <div className="mb-2 grid grid-cols-3 px-3 text-sm font-bold text-muted">
            <span>Membros</span>
            <span className="text-center text-ink">{s}º Semestre</span>
            <span className="text-right">Status</span>
          </div>
          <div className="overflow-hidden rounded-[22px] bg-white shadow-soft">
            {rows
              .filter((r) => r.semester === s)
              .map((r, i) => {
                const m = member(r.memberId)
                const isCur = isActive && r.id === current?.id
                const paid = r.status === 'pago'
                return (
                  <div key={r.id} className={`flex items-center gap-3.5 px-5 py-2.5 ${i ? 'border-t border-line' : ''} ${isCur ? 'bg-brand/[0.07]' : ''}`}>
                    <img src={m?.photo} alt="" className="size-10 rounded-full object-cover" />
                    <span className="flex-1 text-[15px] font-semibold">{m?.name}</span>
                    <span className="text-sm font-semibold text-muted">{monthLabel(r.refMonth)}</span>
                    <span className={`grid size-7 place-items-center rounded-lg ${paid ? 'bg-brand text-white' : 'border-2 border-line-strong'}`}>
                      {paid && <Check size={17} strokeWidth={3.5} />}
                    </span>
                  </div>
                )
              })}
          </div>
        </div>
      ))}
      <p className="mt-4 text-center text-xs font-semibold text-subtle">Validade da lista: 12 meses</p>
    </div>
  )
})
