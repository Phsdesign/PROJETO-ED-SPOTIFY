import { Check, Clock } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useStore } from '../data/store'
import type { Installment } from '../data/types'
import { brl, dueDate, monthLong } from '../lib/format'
import { Field, Sheet, btnPrimary, inputCls } from './Sheet'
import { Avatar, useToast } from './ui'

export function PaymentSheet({ row, onClose }: { row: Installment | null; onClose: () => void }) {
  const { db, updateInstallment } = useStore()
  const toast = useToast()
  const [paidAt, setPaidAt] = useState('')
  const [note, setNote] = useState('')
  const [memberId, setMemberId] = useState('')

  useEffect(() => {
    if (!row) return
    setPaidAt(row.paidAt ?? new Date().toISOString().slice(0, 10))
    setNote(row.note ?? '')
    setMemberId(row.memberId)
  }, [row])

  if (!row) return null
  const m = db.members.find((x) => x.id === memberId)

  const save = (status: Installment['status']) => {
    updateInstallment(row.id, { status, memberId, note: note || undefined, paidAt: status === 'pago' ? paidAt : undefined })
    toast(status === 'pago' ? `${m?.name}: marcado como pago` : `${m?.name}: marcado como pendente`)
    onClose()
  }

  return (
    <Sheet open={!!row} onClose={onClose} title="Pagamento do mês">
      <div className="flex items-center gap-4 rounded-xl bg-surface shadow-soft p-4">
        <Avatar member={m} size={56} />
        <div>
          <p className="text-lg font-bold">{m?.name}</p>
          <p className="text-sm text-muted">{monthLong(row.refMonth)}</p>
          <p className="text-sm text-muted">
            {brl(row.amountCents)} • vence {dueDate(row.refMonth, db.group.dueDay)}
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        <Field label="Quem paga este mês" hint="Use para uma troca pontual. Para trocar um membro de vez, vá em Membros.">
          <select className={inputCls} value={memberId} onChange={(e) => setMemberId(e.target.value)}>
            {db.members.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
                {x.active ? '' : ' (inativo)'}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Data do pagamento">
          <input type="date" className={inputCls} value={paidAt} onChange={(e) => setPaidAt(e.target.value)} />
        </Field>
        <Field label="Observação">
          <input className={inputCls} placeholder="Ex.: pagou em duas vezes" value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <button
          onClick={() => save('pendente')}
          className={`inline-flex items-center justify-center gap-2 rounded-full border px-4 py-3 font-bold transition ${
            row.status === 'pendente' ? 'border-pending text-pending' : 'border-line-strong text-ink hover:border-ink'
          }`}
        >
          <Clock size={17} /> Pendente
        </button>
        <button onClick={() => save('pago')} className={btnPrimary}>
          <Check size={18} strokeWidth={3} /> Pago
        </button>
      </div>
    </Sheet>
  )
}
