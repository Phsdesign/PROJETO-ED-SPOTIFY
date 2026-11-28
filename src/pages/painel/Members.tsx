import { Plus, Repeat } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PhotoCropper, PhotoPicker } from '../../components/PhotoCropper'
import { Field, Sheet, btnGhost, btnPrimary, inputCls } from '../../components/Sheet'
import { Avatar, useToast } from '../../components/ui'
import { newId, useCycleView, useStore } from '../../data/store'
import type { Member } from '../../data/types'
import { currentYM, monthLabel } from '../../lib/format'
import { PageHeader } from './AdminShell'

export default function Members() {
  const { db } = useStore()
  const v = useCycleView()
  const [editing, setEditing] = useState<Member | null>(null)
  const monthsOf = (id: string) => v.rows.filter((r) => r.memberId === id)
  const sorted = [...db.members].sort((a, b) => Number(b.active) - Number(a.active))

  return (
    <div>
      <PageHeader eyebrow={`${db.members.filter((m) => m.active).length} ativos`} title="Membros">
        <button onClick={() => setEditing({ id: newId(), name: '', active: true })} className={`${btnPrimary} mt-5`}>
          <Plus size={18} strokeWidth={3} /> Adicionar membro
        </button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 px-3 sm:grid-cols-3 md:px-6 lg:grid-cols-4 xl:grid-cols-5">
        {sorted.map((m) => {
          const months = monthsOf(m.id)
          return (
            <button
              key={m.id}
              onClick={() => setEditing(m)}
              className={`group rounded-lg p-3 text-left transition hover:bg-surface shadow-soft md:p-4 ${m.active ? '' : 'opacity-50'}`}
            >
              <div className="relative">
                {m.photo ? (
                  <img src={m.photo} alt={m.name} className="aspect-square w-full rounded-full object-cover shadow-[0_8px_24px_rgba(0,0,0,0.5)]" />
                ) : (
                  <div className="grid aspect-square w-full place-items-center rounded-full bg-hover text-4xl font-bold text-muted">{m.name[0] ?? '?'}</div>
                )}
              </div>
              <p className="mt-3 truncate font-bold">{m.name}</p>
              <p className="truncate text-sm text-muted">
                {!m.active ? 'Inativo' : months.length ? months.map((r) => monthLabel(r.refMonth).slice(0, 3)).join(' e ') : 'Sem mês no ciclo'}
              </p>
            </button>
          )
        })}
      </div>

      {editing && <MemberSheet key={editing.id} member={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

function MemberSheet({ member, onClose }: { member: Member; onClose: () => void }) {
  const { db, upsertMember, replaceInSlot } = useStore()
  const v = useCycleView()
  const toast = useToast()
  const [draft, setDraft] = useState<Member>(member)
  const [raw, setRaw] = useState<string>()
  const isNew = !db.members.some((m) => m.id === member.id)

  // Troca de vaga
  const positions = useMemo(
    () => [...new Set(v.rows.filter((r) => r.memberId === member.id).map((r) => r.position))],
    [v.rows, member.id],
  )
  const futureMonths = v.rows.filter((r) => r.refMonth >= currentYM() && r.status === 'pendente')
  const [swapTo, setSwapTo] = useState('')
  const [swapFrom, setSwapFrom] = useState(futureMonths[0]?.refMonth ?? '')

  const save = () => {
    if (!draft.name.trim()) return toast('Digite o nome')
    upsertMember({ ...draft, name: draft.name.trim() })
    toast(isNew ? 'Membro adicionado' : 'Alterações salvas')
    onClose()
  }

  const doSwap = () => {
    if (!swapTo || !swapFrom) return
    positions.forEach((p) => replaceInSlot(v.cycle.id, p, swapTo, swapFrom))
    const to = db.members.find((m) => m.id === swapTo)
    toast(`${to?.name} assume a vaga a partir de ${monthLabel(swapFrom)}`)
    onClose()
  }

  return (
    <Sheet open onClose={onClose} title={isNew ? 'Novo membro' : 'Editar membro'}>
      {raw ? (
        <PhotoCropper
          src={raw}
          onCancel={() => setRaw(undefined)}
          onDone={(url) => {
            setDraft({ ...draft, photo: url })
            setRaw(undefined)
          }}
        />
      ) : (
        <>
          <div className="flex flex-col items-center gap-4">
            <Avatar member={draft} size={128} />
            <div className="w-full">
              <PhotoPicker onPick={setRaw} />
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <Field label="Nome">
              <input className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Nome do membro" autoFocus={isNew} />
            </Field>
            <label className="flex items-center justify-between rounded-lg bg-surface shadow-soft p-4">
              <span>
                <span className="block font-semibold">Membro ativo</span>
                <span className="block text-xs text-subtle">Inativos continuam no histórico.</span>
              </span>
              <input type="checkbox" className="peer sr-only" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} />
              <span className="relative h-6 w-11 rounded-full bg-line-strong transition peer-checked:bg-brand after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
            </label>
          </div>

          <button onClick={save} className={`${btnPrimary} mt-6 w-full`}>
            {isNew ? 'Adicionar' : 'Salvar'}
          </button>

          {!isNew && positions.length > 0 && futureMonths.length > 0 && (
            <div className="mt-8 rounded-xl border border-line p-4">
              <p className="flex items-center gap-2 font-bold">
                <Repeat size={17} /> Trocar {member.name} por outra pessoa
              </p>
              <p className="mt-1 text-xs text-subtle">A nova pessoa assume os meses pendentes da vaga. Os meses já pagos continuam no nome de {member.name}.</p>
              <div className="mt-4 space-y-3">
                <Field label="Quem entra">
                  <select className={inputCls} value={swapTo} onChange={(e) => setSwapTo(e.target.value)}>
                    <option value="">Escolha um membro</option>
                    {db.members
                      .filter((m) => m.id !== member.id)
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                  </select>
                </Field>
                <Field label="A partir de">
                  <select className={inputCls} value={swapFrom} onChange={(e) => setSwapFrom(e.target.value)}>
                    {futureMonths.map((r) => (
                      <option key={r.id} value={r.refMonth}>
                        {monthLabel(r.refMonth)}
                      </option>
                    ))}
                  </select>
                </Field>
                <button onClick={doSwap} disabled={!swapTo} className={`${btnGhost} w-full disabled:opacity-40`}>
                  Confirmar troca
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </Sheet>
  )
}
