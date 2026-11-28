import { Copy, LockKeyhole, Music2, Share2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ExportButton } from '../components/ExportButton'
import { MonthList } from '../components/MonthList'
import { NowCard } from '../components/NowCard'
import { PixCard, usePix } from '../components/PixCard'
import { copyText, useToast } from '../components/ui'
import { useCycleView, useStore } from '../data/store'
import { brl, monthLabel } from '../lib/format'

export default function PublicGroup() {
  const { db, activeCycle } = useStore()
  const [cycleId, setCycleId] = useState(activeCycle.id)
  const view = useCycleView(cycleId)
  const toast = useToast()
  const payload = usePix()
  const isActive = view.cycle.status === 'ativo'
  const activeMembers = db.members.filter((m) => m.active)
  const g = db.group

  const copyPix = async () => (await copyText(payload)) && toast('PIX copia e cola copiado')
  const share = async () => {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ title: g.name, url })
      else if (await copyText(url)) toast('Link copiado')
    } catch {
      /* compartilhamento cancelado */
    }
  }

  return (
    <div className="min-h-dvh bg-page pb-28 md:pb-12">
      <div className="mx-auto max-w-5xl px-3.5 pt-4 md:px-8 md:pt-10">
        {/* Cabeçalho: título e ano */}
        <header className="flex items-center justify-between gap-4 rounded-[28px] bg-surface px-6 py-6 shadow-soft md:px-10 md:py-9">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="text-[28px] leading-[1.05] font-black tracking-tight text-balance text-ink md:text-6xl">{g.name}</h1>
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand text-white md:size-11">
                <Music2 className="size-[17px] md:size-6" strokeWidth={2.6} />
              </span>
            </div>
            <p className="mt-2.5 text-base font-bold text-muted md:mt-3 md:text-xl">{view.cycle.label}</p>
            <p className="mt-1 hidden text-sm text-subtle md:block">
              {activeMembers.length} membros • {brl(g.priceCents)} por mês • cada um paga o valor cheio no seu mês
            </p>
          </div>
          <div className="shrink-0 text-center leading-none">
            <p className="text-xl font-black text-ink md:text-3xl">Ano</p>
            <p className="text-5xl font-black tracking-tight text-ink md:text-8xl">{view.cycle.yearNumber}</p>
          </div>
        </header>

        {/* Anos e ações */}
        <div className="mt-4 flex items-center gap-2">
          <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto py-1">
            {db.cycles.map((c) => (
              <button
                key={c.id}
                onClick={() => setCycleId(c.id)}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold transition ${
                  c.id === view.cycle.id ? 'bg-ink text-white shadow-soft' : 'bg-surface text-ink shadow-soft hover:bg-hover'
                }`}
              >
                Ano {c.yearNumber}
                {c.status === 'ativo' ? ' (atual)' : ''}
              </button>
            ))}
          </div>
          <button onClick={share} className="grid size-10 shrink-0 place-items-center rounded-full bg-surface text-muted shadow-soft hover:text-ink" aria-label="Compartilhar link" title="Compartilhar link">
            <Share2 size={18} />
          </button>
          <span className="shrink-0 rounded-full bg-surface shadow-soft">
            <ExportButton cycleId={view.cycle.id} />
          </span>
        </div>

        <main className="mt-4 grid gap-5 lg:grid-cols-[1fr_380px] lg:gap-7">
          <aside className="space-y-5 lg:sticky lg:top-6 lg:order-2 lg:self-start">
            {isActive && <NowCard />}
            <PixCard />
          </aside>

          <div className="lg:order-1">
            <MonthList rows={view.rows} member={view.member} currentId={isActive ? view.current?.id : undefined} />
            <p className="mt-6 px-2 text-center text-xs font-semibold text-subtle">
              Validade da lista: 12 meses, de {monthLabel(view.rows[0]?.refMonth ?? view.cycle.startMonth)} a{' '}
              {monthLabel(view.rows[view.rows.length - 1]?.refMonth ?? view.cycle.startMonth)}
            </p>
          </div>
        </main>

        <footer className="mt-10 flex items-center justify-center text-xs text-subtle">
          <Link to="/painel" className="flex items-center gap-1.5 rounded-full px-3 py-2 font-semibold hover:bg-surface hover:text-ink">
            <LockKeyhole size={13} /> Área do dono
          </Link>
        </footer>
      </div>

      {/* Barra fixa no celular */}
      <div className="safe-bottom fixed inset-x-0 bottom-0 z-40 bg-gradient-to-t from-page via-page/95 to-page/0 px-4 pt-6 pb-4 md:hidden">
        <button
          onClick={copyPix}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-brand py-4 text-base font-bold text-white shadow-[0_10px_24px_-8px_rgba(22,163,74,0.7)] active:scale-[0.98]"
        >
          <Copy size={18} /> Copiar PIX de {brl(g.priceCents)}
        </button>
      </div>
    </div>
  )
}
