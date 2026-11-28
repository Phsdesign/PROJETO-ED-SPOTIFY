import { ArrowDown, ArrowUp, CalendarPlus, Pencil, Star, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { ExportButton } from '../../components/ExportButton'
import { MonthList } from '../../components/MonthList'
import { PaymentSheet } from '../../components/PaymentSheet'
import { Field, Sheet, btnGhost, btnPrimary, inputCls } from '../../components/Sheet'
import { Avatar, SectionTitle, useToast } from '../../components/ui'
import { useCycleView, useStore } from '../../data/store'
import type { Cycle as CycleT, Installment } from '../../data/types'
import { addMonths, brl, monthLabel } from '../../lib/format'
import { PageHeader } from './AdminShell'

export default function Cycle() {
  const { db, activeCycle, movePosition } = useStore()
  const [cycleId, setCycleId] = useState(activeCycle.id)
  // Se o ano escolhido sumir (excluído), volta para o atual.
  useEffect(() => {
    if (!db.cycles.some((c) => c.id === cycleId)) setCycleId(activeCycle.id)
  }, [db.cycles, cycleId, activeCycle.id])

  const v = useCycleView(cycleId)
  const [sel, setSel] = useState<Installment | null>(null)
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<CycleT | null>(null)
  const [pendingYear, setPendingYear] = useState<number | null>(null)
  useEffect(() => {
    if (pendingYear === null) return
    const c = db.cycles.find((x) => x.yearNumber === pendingYear)
    if (c) {
      setCycleId(c.id)
      setPendingYear(null)
    }
  }, [db.cycles, pendingYear])
  const isCurrent = v.cycle.status === 'ativo'
  const order = v.rows.filter((r) => r.semester === 2).sort((a, b) => a.position - b.position)

  return (
    <div>
      <PageHeader eyebrow={`${v.cycle.label}${isCurrent ? ' • ano atual' : ''}`} title={`Ano ${v.cycle.yearNumber}`}>
        <p className="mt-2 text-sm text-muted">
          {v.paidCount} de {v.rows.length} meses pagos • {brl(v.paidCents)} recebidos
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button onClick={() => setAdding(true)} className={btnPrimary}>
            <CalendarPlus size={18} /> Adicionar ano
          </button>
          <button onClick={() => setEditing(v.cycle)} className={btnGhost}>
            <Pencil size={15} /> Editar ano
          </button>
          <ExportButton cycleId={v.cycle.id} variant="full" />
        </div>
        <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
          {db.cycles.map((c) => (
            <button
              key={c.id}
              onClick={() => setCycleId(c.id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                c.id === v.cycle.id ? 'bg-ink text-white' : 'bg-black/[0.05] hover:bg-black/10'
              }`}
            >
              Ano {c.yearNumber}
              {c.status === 'ativo' ? ' (atual)' : ''}
            </button>
          ))}
        </div>
      </PageHeader>

      <div className="grid gap-8 px-3 md:px-6 xl:grid-cols-[1fr_340px]">
        <div>
          <p className="mb-4 px-2 text-sm text-muted">Toque em um mês para marcar pago, pendente ou trocar quem paga.</p>
          <MonthList rows={v.rows} member={v.member} currentId={isCurrent ? v.current?.id : undefined} onRowClick={setSel} actionLabel="Editar pagamento" />
        </div>

        <div className="xl:sticky xl:top-6 xl:self-start">
          <div className="rounded-xl bg-surface shadow-soft p-5">
            <SectionTitle>Ordem do rodízio</SectionTitle>
            <p className="-mt-2 mb-4 text-xs text-subtle">Vale para os meses ainda pendentes deste ano. Cada vaga paga um mês em cada semestre.</p>
            <ol className="space-y-1">
              {order.map((r, i) => {
                const m = v.member(r.memberId)
                const first = v.rows.find((x) => x.position === r.position && x.semester === 1)
                return (
                  <li key={r.position} className="flex items-center gap-3 rounded-md px-2 py-1.5 hover:bg-black/[0.03]">
                    <span className="w-4 text-sm text-muted tabular-nums">{r.position}</span>
                    <Avatar member={m} size={36} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{m?.name}</span>
                      <span className="block text-xs text-muted">
                        {first && monthLabel(first.refMonth).slice(0, 3)} e {monthLabel(r.refMonth).slice(0, 3)}
                      </span>
                    </span>
                    <button disabled={i === 0} onClick={() => movePosition(v.cycle.id, r.position, -1)} className="grid size-8 place-items-center rounded-full text-muted hover:bg-hover hover:text-ink disabled:opacity-20" aria-label="Subir">
                      <ArrowUp size={16} />
                    </button>
                    <button disabled={i === order.length - 1} onClick={() => movePosition(v.cycle.id, r.position, 1)} className="grid size-8 place-items-center rounded-full text-muted hover:bg-hover hover:text-ink disabled:opacity-20" aria-label="Descer">
                      <ArrowDown size={16} />
                    </button>
                  </li>
                )
              })}
            </ol>
          </div>
        </div>
      </div>

      <PaymentSheet row={sel} onClose={() => setSel(null)} />
      {adding && <AddYearSheet onClose={() => setAdding(false)} onCreated={setPendingYear} />}
      {editing && <EditYearSheet key={editing.id} cycle={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

/* ---------------- Adicionar ano ---------------- */

function AddYearSheet({ onClose, onCreated }: { onClose: () => void; onCreated: (yearNumber: number) => void }) {
  const { db, addCycle } = useStore()
  const toast = useToast()
  const sorted = [...db.cycles].sort((a, b) => a.yearNumber - b.yearNumber)
  const first = sorted[0]
  const last = sorted[sorted.length - 1]
  const [kind, setKind] = useState<'proximo' | 'anterior'>('proximo')

  const suggestion = useMemo(() => {
    const start = kind === 'proximo' ? addMonths(last.startMonth, 12) : addMonths(first.startMonth, -12)
    const y = Number(start.slice(0, 4))
    return { yearNumber: kind === 'proximo' ? last.yearNumber + 1 : first.yearNumber - 1, start, label: `${y}-${y + 1}` }
  }, [kind, first, last])

  const [yearNumber, setYearNumber] = useState(suggestion.yearNumber)
  const [label, setLabel] = useState(suggestion.label)
  const [start, setStart] = useState(suggestion.start)
  const [copyFrom, setCopyFrom] = useState(kind === 'proximo' ? last.id : first.id)
  const [allPaid, setAllPaid] = useState(false)
  const [makeCurrent, setMakeCurrent] = useState(true)

  useEffect(() => {
    setYearNumber(suggestion.yearNumber)
    setLabel(suggestion.label)
    setStart(suggestion.start)
    setCopyFrom(kind === 'proximo' ? last.id : first.id)
    setAllPaid(kind === 'anterior')
    setMakeCurrent(kind === 'proximo')
  }, [suggestion, kind, first.id, last.id])

  const taken = db.cycles.some((c) => c.yearNumber === yearNumber)
  const invalid = taken || yearNumber < 1 || !label.trim() || !/^\d{4}-\d{2}$/.test(start)

  const create = () => {
    if (invalid) return
    addCycle({ yearNumber, label: label.trim(), startMonth: start, priceCents: db.group.priceCents, copyFrom, allPaid, makeCurrent })
    toast(`Ano ${yearNumber} criado`)
    onCreated(yearNumber)
    onClose()
  }

  return (
    <Sheet open onClose={onClose} title="Adicionar ano">
      <div className="grid grid-cols-2 gap-2 rounded-full bg-surface shadow-soft p-1">
        {(['proximo', 'anterior'] as const).map((k) => (
          <button
            key={k}
            onClick={() => setKind(k)}
            className={`rounded-full py-2.5 text-sm font-bold transition ${kind === k ? 'bg-ink text-white' : 'text-muted hover:text-ink'}`}
          >
            {k === 'proximo' ? `Próximo (Ano ${last.yearNumber + 1})` : `Anterior (Ano ${first.yearNumber - 1})`}
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs text-subtle">
        {kind === 'proximo' ? 'Para começar um novo ciclo de 12 meses.' : 'Para registrar anos antigos no histórico (Ano 6, Ano 5...).'}
      </p>

      <div className="mt-5 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Número do ano">
            <input className={inputCls} type="number" min={1} value={yearNumber} onChange={(e) => setYearNumber(Number(e.target.value))} />
          </Field>
          <Field label="Nome do ciclo">
            <input className={inputCls} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="2027-2028" />
          </Field>
        </div>
        {taken && <p className="text-sm text-danger">Já existe um Ano {yearNumber}.</p>}
        <Field label="Primeiro mês" hint={`Vai de ${monthLabel(start)} a ${monthLabel(addMonths(start, 11))}.`}>
          <input className={inputCls} type="month" value={start} onChange={(e) => setStart(e.target.value)} />
        </Field>
        <Field label="Ordem dos membros">
          <select className={inputCls} value={copyFrom} onChange={(e) => setCopyFrom(e.target.value)}>
            {db.cycles.map((c) => (
              <option key={c.id} value={c.id}>
                Copiar do Ano {c.yearNumber} ({c.label})
              </option>
            ))}
          </select>
        </Field>
        <Toggle label="Marcar todos os meses como pagos" hint="Use para anos que já terminaram." checked={allPaid} onChange={setAllPaid} />
        <Toggle label="Tornar este o ano atual" hint="É o ano que aparece primeiro na página do grupo." checked={makeCurrent} onChange={setMakeCurrent} />
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <button onClick={onClose} className={btnGhost}>
          Cancelar
        </button>
        <button onClick={create} disabled={invalid} className={btnPrimary}>
          Criar Ano {yearNumber}
        </button>
      </div>
    </Sheet>
  )
}

/* ---------------- Editar / renomear ano ---------------- */

function EditYearSheet({ cycle, onClose }: { cycle: CycleT; onClose: () => void }) {
  const { db, updateCycle, setCurrentCycle, deleteCycle } = useStore()
  const toast = useToast()
  const [label, setLabel] = useState(cycle.label)
  const [yearNumber, setYearNumber] = useState(cycle.yearNumber)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const taken = db.cycles.some((c) => c.id !== cycle.id && c.yearNumber === yearNumber)
  const invalid = taken || yearNumber < 1 || !label.trim()
  const isCurrent = cycle.status === 'ativo'

  return (
    <Sheet open onClose={onClose} title={`Editar Ano ${cycle.yearNumber}`}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Número do ano">
            <input className={inputCls} type="number" min={1} value={yearNumber} onChange={(e) => setYearNumber(Number(e.target.value))} />
          </Field>
          <Field label="Nome do ciclo">
            <input className={inputCls} value={label} onChange={(e) => setLabel(e.target.value)} />
          </Field>
        </div>
        {taken && <p className="text-sm text-danger">Já existe um Ano {yearNumber}.</p>}
        <button
          disabled={invalid}
          onClick={() => {
            updateCycle(cycle.id, { label: label.trim(), yearNumber })
            toast('Ano renomeado')
            onClose()
          }}
          className={`${btnPrimary} w-full`}
        >
          Salvar
        </button>
      </div>

      <div className="mt-8 space-y-3 border-t border-line pt-6">
        {!isCurrent && (
          <button
            onClick={() => {
              setCurrentCycle(cycle.id)
              toast(`Ano ${cycle.yearNumber} agora é o ano atual`)
              onClose()
            }}
            className={`${btnGhost} w-full`}
          >
            <Star size={15} /> Tornar o ano atual
          </button>
        )}
        {db.cycles.length > 1 &&
          (!confirmDelete ? (
            <button onClick={() => setConfirmDelete(true)} className="flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-sm font-bold text-danger hover:bg-danger/10">
              <Trash2 size={15} /> Excluir este ano
            </button>
          ) : (
            <div className="rounded-xl bg-danger/10 p-4">
              <p className="text-sm">
                Excluir o Ano {cycle.yearNumber} apaga os 12 meses e os pagamentos registrados nele. Não dá para desfazer.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button onClick={() => setConfirmDelete(false)} className={btnGhost}>
                  Manter
                </button>
                <button
                  onClick={() => {
                    deleteCycle(cycle.id)
                    toast(`Ano ${cycle.yearNumber} excluído`)
                    onClose()
                  }}
                  className="rounded-full bg-danger py-2.5 text-sm font-bold text-white"
                >
                  Excluir
                </button>
              </div>
            </div>
          ))}
        {db.cycles.length <= 1 && <p className="text-center text-xs text-subtle">O único ano do grupo não pode ser excluído.</p>}
      </div>
    </Sheet>
  )
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg bg-surface shadow-soft p-4">
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        {hint && <span className="block text-xs text-subtle">{hint}</span>}
      </span>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="relative h-6 w-11 shrink-0 rounded-full bg-line-strong transition peer-checked:bg-brand after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
    </label>
  )
}
