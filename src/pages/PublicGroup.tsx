import { Copy, LockKeyhole, Share2 } from 'lucide-react'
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
  const isActive = cycleId === activeCycle.id
  const activeMembers = db.members.filter((m) => m.active)
  const g = db.group

  const copyPix = async () => (await copyText(payload)) && toast('Código PIX copia e cola copiado')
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
      {/* Cabeçalho estilo página de playlist */}
      <header className="relative bg-gradient-to-b from-[#2d7a4f] via-[#1c4a31] to-page px-5 pt-8 pb-6 md:px-10 md:pt-16">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 pt-6 text-center md:flex-row md:items-end md:pt-10 md:text-left">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Plano compartilhado</p>
            <h1 className="mt-1 text-5xl leading-none font-black tracking-tighter md:mt-2 md:text-8xl">{g.name}</h1>
            <p className="mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm text-white/80 md:justify-start">
              <span className="font-bold text-white">{g.service}</span>
              <span className="text-white/50">•</span>
              <span>{view.cycle.label}</span>
              <span className="text-white/50">•</span>
              <span>{activeMembers.length} membros</span>
              <span className="hidden text-white/50 md:inline">•</span>
              <span className="hidden md:inline">{brl(g.priceCents)} por mês</span>
            </p>
          </div>
          <div className="hidden shrink-0 text-right md:block">
            <p className="text-sm font-semibold text-white/70">Ano</p>
            <p className="text-8xl leading-[0.85] font-black tracking-tighter">{view.cycle.yearNumber}</p>
          </div>
        </div>
      </header>

      {/* Barra de ações */}
      <div className="bg-gradient-to-b from-page/0 to-page px-5 md:px-10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 py-4 md:flex-nowrap md:gap-5">
          <button
            onClick={copyPix}
            className="hidden items-center gap-2 rounded-full bg-brand px-7 py-3.5 font-bold text-black shadow-lg transition hover:scale-105 hover:bg-[#3be477] md:flex"
          >
            <Copy size={18} /> Copiar PIX
          </button>
          <button
            onClick={share}
            className="grid size-11 place-items-center rounded-full text-muted transition hover:scale-105 hover:text-white"
            aria-label="Compartilhar link"
            title="Compartilhar link"
          >
            <Share2 size={22} />
          </button>
          <ExportButton cycleId={cycleId} />
          <div className="flex w-full gap-2 overflow-x-auto md:ml-auto md:w-auto">
            {db.cycles.map((c) => (
              <button
                key={c.id}
                onClick={() => setCycleId(c.id)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                  c.id === cycleId ? 'bg-white text-black' : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                Ano {c.yearNumber}
                {c.status === 'ativo' ? ' (atual)' : ''}
              </button>
            ))}
          </div>
        </div>
      </div>

      <main className="mx-auto grid max-w-6xl gap-6 px-3 md:px-10 lg:grid-cols-[1fr_360px] lg:gap-8">
        <div className="order-2 lg:order-1">
          <MonthList rows={view.rows} member={view.member} currentId={isActive ? view.current?.id : undefined} />
          <p className="mt-8 px-2 text-xs text-subtle">
            Validade da lista: 12 meses, de {monthLabel(view.rows[0]?.refMonth ?? view.cycle.startMonth)} a{' '}
            {monthLabel(view.rows[view.rows.length - 1]?.refMonth ?? view.cycle.startMonth)}. Cada membro paga o valor
            cheio no seu mês.
          </p>
        </div>

        <aside className="order-1 space-y-4 lg:sticky lg:top-6 lg:order-2 lg:self-start">
          {isActive && <NowCard />}
          <div className="lg:hidden">
            <PixCard compactQr />
          </div>
          <div className="hidden lg:block">
            <PixCard />
          </div>
        </aside>
      </main>

      <footer className="mx-auto mt-14 flex max-w-6xl items-center justify-between px-5 text-xs text-subtle md:px-10">
        <span>Atualizado pelo dono do grupo</span>
        <Link to="/painel" className="flex items-center gap-1.5 font-semibold hover:text-white">
          <LockKeyhole size={13} /> Área do dono
        </Link>
      </footer>

      {/* Barra fixa no celular */}
      <div className="safe-bottom fixed inset-x-0 bottom-0 z-40 bg-gradient-to-t from-black via-black/95 to-black/0 px-4 pt-6 pb-4 md:hidden">
        <button
          onClick={copyPix}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-brand py-4 text-base font-bold text-black shadow-[0_8px_24px_rgba(30,215,96,0.25)] active:scale-[0.98]"
        >
          <Copy size={18} /> Copiar PIX de {brl(g.priceCents)}
        </button>
      </div>
    </div>
  )
}
