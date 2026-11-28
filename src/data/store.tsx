// Camada de dados da prévia: guarda tudo no navegador.
// Na fase do banco, estas mesmas ações passam a chamar o Supabase.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { addMonths, currentYM } from '../lib/format'
import { syncDiff } from './remote'
import { seed } from './seed'
import type { Cycle, DB, Group, Installment, Member } from './types'

const KEY = 'rodizio-preview-v1'

const load = (): DB => {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as DB
  } catch {
    /* armazenamento indisponível */
  }
  return seed()
}

export type StoreMode = 'local' | 'remote' | 'readonly'
export type SyncState = 'idle' | 'saving' | 'error'

export const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => ((Math.random() * 16) | 0).toString(16))

export interface NewCycle {
  yearNumber: number
  label: string
  startMonth: string
  priceCents: number
  copyFrom?: string
  allPaid: boolean
  makeCurrent: boolean
}

interface Store {
  db: DB
  mode: StoreMode
  sync: SyncState
  retrySync: () => void
  activeCycle: Cycle
  updateGroup: (patch: Partial<Group>) => void
  upsertMember: (m: Member) => void
  toggleStatus: (installmentId: string) => void
  updateInstallment: (id: string, patch: Partial<Installment>) => void
  replaceInSlot: (cycleId: string, position: number, memberId: string, fromMonth: string) => void
  movePosition: (cycleId: string, position: number, dir: -1 | 1) => void
  addCycle: (o: NewCycle) => void
  updateCycle: (id: string, patch: Partial<Pick<Cycle, 'label' | 'yearNumber' | 'priceCents'>>) => void
  setCurrentCycle: (id: string) => void
  deleteCycle: (id: string) => void
  reset: () => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children, initial, mode = 'local' }: { children: ReactNode; initial?: DB; mode?: StoreMode }) {
  const [db, setDb] = useState<DB>(() => initial ?? load())
  const [sync, setSync] = useState<SyncState>('idle')
  // Último estado confirmado pelo banco: se um envio falhar, o próximo reenvia tudo o que ficou pendente.
  const syncedRef = useRef(db)
  const lastLocalRef = useRef(db)
  const queue = useRef(Promise.resolve())
  const [retryTick, setRetryTick] = useState(0)

  useEffect(() => {
    if (mode === 'local') {
      if (lastLocalRef.current === db) return
      lastLocalRef.current = db
      try {
        localStorage.setItem(KEY, JSON.stringify(db))
      } catch {
        /* fotos grandes podem estourar o limite; a prévia segue em memória */
      }
      return
    }
    if (mode !== 'remote') return
    const target = db
    queue.current = queue.current.then(async () => {
      if (syncedRef.current === target) return
      setSync('saving')
      try {
        await syncDiff(syncedRef.current, target, (id, patch) =>
          setDb((d) => ({ ...d, members: d.members.map((m) => (m.id === id ? { ...m, ...patch } : m)) })),
        )
        syncedRef.current = target
        setSync('idle')
      } catch (e) {
        console.error(e)
        setSync('error')
      }
    })
  }, [db, mode, retryTick])

  const retrySync = useCallback(() => setRetryTick((n) => n + 1), [])

  const activeCycle = useMemo(
    () => db.cycles.find((c) => c.status === 'ativo') ?? db.cycles[0],
    [db.cycles],
  )

  const updateGroup = useCallback((patch: Partial<Group>) => setDb((d) => ({ ...d, group: { ...d.group, ...patch } })), [])

  const upsertMember = useCallback(
    (m: Member) =>
      setDb((d) => ({
        ...d,
        members: d.members.some((x) => x.id === m.id) ? d.members.map((x) => (x.id === m.id ? m : x)) : [...d.members, m],
      })),
    [],
  )

  const updateInstallment = useCallback(
    (id: string, patch: Partial<Installment>) =>
      setDb((d) => ({ ...d, installments: d.installments.map((i) => (i.id === id ? { ...i, ...patch } : i)) })),
    [],
  )

  const toggleStatus = useCallback(
    (id: string) =>
      setDb((d) => ({
        ...d,
        installments: d.installments.map((i) =>
          i.id === id
            ? i.status === 'pago'
              ? { ...i, status: 'pendente', paidAt: undefined }
              : { ...i, status: 'pago', paidAt: new Date().toISOString().slice(0, 10) }
            : i,
        ),
      })),
    [],
  )

  const replaceInSlot = useCallback(
    (cycleId: string, position: number, memberId: string, fromMonth: string) =>
      setDb((d) => ({
        ...d,
        installments: d.installments.map((i) =>
          i.cycleId === cycleId && i.position === position && i.refMonth >= fromMonth ? { ...i, memberId } : i,
        ),
      })),
    [],
  )

  const movePosition = useCallback(
    (cycleId: string, position: number, dir: -1 | 1) =>
      setDb((d) => {
        const target = position + dir
        if (target < 1 || target > 6) return d
        const rows = d.installments.filter((i) => i.cycleId === cycleId)
        const memberAt = (pos: number, sem: 1 | 2) => rows.find((r) => r.position === pos && r.semester === sem)?.memberId
        return {
          ...d,
          installments: d.installments.map((i) => {
            if (i.cycleId !== cycleId || i.status === 'pago') return i
            if (i.position === position) return { ...i, memberId: memberAt(target, i.semester) ?? i.memberId }
            if (i.position === target) return { ...i, memberId: memberAt(position, i.semester) ?? i.memberId }
            return i
          }),
        }
      }),
    [],
  )

  const addCycle = useCallback(
    (o: NewCycle) =>
      setDb((d) => {
        if (d.cycles.some((c) => c.yearNumber === o.yearNumber)) return d
        const id = newId()
        const src = d.installments.filter((i) => i.cycleId === o.copyFrom).sort((a, b) => a.refMonth.localeCompare(b.refMonth))
        const base = src.length === 12 ? src : null
        const fallback = d.members.filter((m) => m.active).map((m) => m.id)
        const next: Installment[] = Array.from({ length: 12 }, (_, idx) => ({
          id: newId(),
          cycleId: id,
          refMonth: addMonths(o.startMonth, idx),
          semester: idx < 6 ? 1 : 2,
          position: (idx % 6) + 1,
          memberId: base ? base[idx].memberId : fallback[idx % Math.max(fallback.length, 1)],
          amountCents: o.priceCents,
          status: o.allPaid ? 'pago' : 'pendente',
        }))
        const cycle: Cycle = {
          id,
          label: o.label,
          yearNumber: o.yearNumber,
          startMonth: o.startMonth,
          priceCents: o.priceCents,
          status: o.makeCurrent ? 'ativo' : 'encerrado',
        }
        const cycles = [...d.cycles.map((c) => (o.makeCurrent ? { ...c, status: 'encerrado' as const } : c)), cycle].sort(
          (x, y) => y.yearNumber - x.yearNumber,
        )
        return { ...d, cycles, installments: [...d.installments, ...next] }
      }),
    [],
  )

  const updateCycle = useCallback(
    (id: string, patch: Partial<Pick<Cycle, 'label' | 'yearNumber' | 'priceCents'>>) =>
      setDb((d) => ({
        ...d,
        cycles: d.cycles.map((c) => (c.id === id ? { ...c, ...patch } : c)).sort((x, y) => y.yearNumber - x.yearNumber),
      })),
    [],
  )

  const setCurrentCycle = useCallback(
    (id: string) =>
      setDb((d) => ({ ...d, cycles: d.cycles.map((c) => ({ ...c, status: c.id === id ? 'ativo' : 'encerrado' })) })),
    [],
  )

  const deleteCycle = useCallback(
    (id: string) =>
      setDb((d) => {
        if (d.cycles.length <= 1) return d
        const rest = d.cycles.filter((c) => c.id !== id)
        const wasCurrent = d.cycles.find((c) => c.id === id)?.status === 'ativo'
        const cycles = wasCurrent ? rest.map((c, i) => ({ ...c, status: i === 0 ? ('ativo' as const) : ('encerrado' as const) })) : rest
        return { ...d, cycles, installments: d.installments.filter((i) => i.cycleId !== id) }
      }),
    [],
  )

  const reset = useCallback(() => setDb(seed()), [])

  const value = useMemo(
    () => ({ db, mode, sync, retrySync, activeCycle, updateGroup, upsertMember, toggleStatus, updateInstallment, replaceInSlot, movePosition, addCycle, updateCycle, setCurrentCycle, deleteCycle, reset }),
    [db, mode, sync, retrySync, activeCycle, updateGroup, upsertMember, toggleStatus, updateInstallment, replaceInSlot, movePosition, addCycle, updateCycle, setCurrentCycle, deleteCycle, reset],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useStore = () => {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider ausente')
  return s
}

/** Dados derivados de um ciclo: meses ordenados, mês atual, totais. */
export function useCycleView(cycleId?: string) {
  const { db, activeCycle } = useStore()
  const cycle = db.cycles.find((c) => c.id === (cycleId ?? activeCycle.id)) ?? activeCycle
  const rows = db.installments
    .filter((i) => i.cycleId === cycle.id)
    .sort((a, b) => a.refMonth.localeCompare(b.refMonth))
  const member = (id: string) => db.members.find((m) => m.id === id)
  const now = currentYM()
  const current =
    rows.find((r) => r.refMonth === now) ??
    rows.find((r) => r.status === 'pendente') ??
    rows[rows.length - 1]
  const paid = rows.filter((r) => r.status === 'pago')
  return {
    cycle,
    rows,
    member,
    current,
    paidCount: paid.length,
    paidCents: paid.reduce((s, r) => s + r.amountCents, 0),
    totalCents: rows.reduce((s, r) => s + r.amountCents, 0),
    overdue: rows.filter((r) => r.status === 'pendente' && r.refMonth < now),
  }
}
