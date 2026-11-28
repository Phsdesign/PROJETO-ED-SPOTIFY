import { CalendarRange, Check, ChevronRight, Pencil, Settings, Users } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ExportButton } from '../../components/ExportButton'
import { NowCard } from '../../components/NowCard'
import { PaymentSheet } from '../../components/PaymentSheet'
import { Field, Sheet, btnPrimary, inputCls } from '../../components/Sheet'
import { Avatar, SectionTitle, StatusPill, useToast } from '../../components/ui'
import { useCycleView, useStore } from '../../data/store'
import type { Installment } from '../../data/types'
import { brl, currentYM, monthLabel } from '../../lib/format'

const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
}

export default function Home() {
  const { db, toggleStatus } = useStore()
  const v = useCycleView()
  const [sel, setSel] = useState<Installment | null>(null)
  const [renaming, setRenaming] = useState(false)
  const now = currentYM()
  const upcoming = v.rows.filter((r) => r.status === 'pendente' && r.refMonth >= now).slice(0, 4)
  const pct = Math.round((v.paidCents / v.totalCents) * 100)

  const shortcuts = [
    { to: '/painel/ciclo', label: `Ano ${v.cycle.yearNumber} • ${v.cycle.label}`, icon: CalendarRange },
    { to: '/painel/membros', label: 'Membros e fotos', icon: Users },
    { to: '/painel/ajustes', label: 'Valor, vencimento e PIX', icon: Settings },
  ]

  return (
    <div className="bg-gradient-to-b from-brand/10 via-page to-page px-5 pt-6 md:px-8 md:pt-10" style={{ backgroundSize: '100% 420px', backgroundRepeat: 'no-repeat' }}>
      <h1 className="text-3xl font-black tracking-tight md:text-4xl">{greeting()}</h1>
      <button onClick={() => setRenaming(true)} className="group mt-1 flex items-center gap-2 text-left text-sm text-muted hover:text-ink">
        <span>
          {db.group.name} • {v.cycle.label}
        </span>
        <span className="flex items-center gap-1 rounded-full bg-black/[0.05] px-2.5 py-1 text-xs font-bold text-ink group-hover:bg-black/10">
          <Pencil size={12} /> Renomear
        </span>
      </button>

      {/* Atalhos estilo Spotify */}
      <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {shortcuts.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} className="group flex items-center gap-3 overflow-hidden rounded-md bg-black/[0.05] pr-3 transition hover:bg-black/10">
            <span className="grid size-14 shrink-0 place-items-center bg-black/[0.05]">
              <Icon size={22} />
            </span>
            <span className="flex-1 truncate text-sm font-bold">{label}</span>
            <ChevronRight size={18} className="text-muted transition group-hover:translate-x-0.5" />
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        <NowCard />

        <div className="rounded-xl bg-surface shadow-soft p-5">
          <p className="text-xs font-bold tracking-wider text-muted uppercase">Recebido no ciclo</p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight">{brl(v.paidCents)}</p>
          <p className="text-sm text-muted">de {brl(v.totalCents)} no ano</p>
          <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-hover">
            <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${pct}%` }} />
          </div>
          <div className="mt-2 flex justify-between text-xs text-muted">
            <span>{v.paidCount} de {v.rows.length} meses pagos</span>
            <span>{pct}%</span>
          </div>
        </div>

        <div className="rounded-xl bg-surface shadow-soft p-5">
          <p className="text-xs font-bold tracking-wider text-muted uppercase">Situação</p>
          {v.overdue.length ? (
            <>
              <p className="mt-2 text-3xl font-extrabold tracking-tight text-danger">{v.overdue.length} em atraso</p>
              <p className="text-sm text-muted">{v.overdue.map((o) => `${v.member(o.memberId)?.name} (${monthLabel(o.refMonth)})`).join(', ')}</p>
            </>
          ) : (
            <>
              <p className="mt-2 text-3xl font-extrabold tracking-tight text-brand">Em dia</p>
              <p className="text-sm text-muted">Nenhum mês atrasado.</p>
            </>
          )}
          <div className="mt-5">
            <ExportButton variant="full" />
          </div>
        </div>
      </div>

      <div className="mt-10">
        <SectionTitle action={<Link to="/painel/ciclo" className="text-sm font-bold text-muted hover:text-ink hover:underline">Ver ciclo</Link>}>
          Próximos pagamentos
        </SectionTitle>
        <ul className="divide-y divide-line rounded-xl bg-surface shadow-soft">
          {upcoming.map((r) => {
            const m = v.member(r.memberId)
            return (
              <li key={r.id} className="flex items-center gap-3 px-4 py-3">
                <button onClick={() => setSel(r)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                  <Avatar member={m} size={44} />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{m?.name}</span>
                    <span className="block text-sm text-muted">{monthLabel(r.refMonth)} • {brl(r.amountCents)}</span>
                  </span>
                </button>
                <StatusPill status={r.status} />
                <button
                  onClick={() => toggleStatus(r.id)}
                  className="hidden items-center gap-1.5 rounded-full bg-brand px-3.5 py-2 text-sm font-bold text-white transition hover:scale-105 sm:inline-flex"
                >
                  <Check size={15} strokeWidth={3} /> Marcar pago
                </button>
              </li>
            )
          })}
          {!upcoming.length && <li className="px-4 py-6 text-center text-sm text-muted">Todos os meses do ciclo estão pagos.</li>}
        </ul>
      </div>

      <PaymentSheet row={sel} onClose={() => setSel(null)} />
      {renaming && <RenameGroupSheet onClose={() => setRenaming(false)} />}
    </div>
  )
}

function RenameGroupSheet({ onClose }: { onClose: () => void }) {
  const { db, updateGroup } = useStore()
  const toast = useToast()
  const [name, setName] = useState(db.group.name)
  const [service, setService] = useState(db.group.service)
  return (
    <Sheet open onClose={onClose} title="Renomear grupo">
      <div className="space-y-4">
        <Field label="Nome do grupo" hint="É o título grande da página do grupo.">
          <input className={inputCls} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} autoFocus />
        </Field>
        <Field label="Serviço" hint="Aparece abaixo do título.">
          <input className={inputCls} value={service} onChange={(e) => setService(e.target.value)} />
        </Field>
        <button
          disabled={!name.trim()}
          onClick={() => {
            updateGroup({ name: name.trim(), service: service.trim() })
            toast('Grupo renomeado')
            onClose()
          }}
          className={`${btnPrimary} w-full`}
        >
          Salvar
        </button>
      </div>
      <p className="mt-6 text-xs text-subtle">
        Para renomear um membro, abra Membros e toque na pessoa. Para renomear um ano, abra Ciclo e toque em Editar ano.
      </p>
    </Sheet>
  )
}
