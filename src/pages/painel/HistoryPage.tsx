import { useState } from 'react'
import { ExportButton } from '../../components/ExportButton'
import { MonthList } from '../../components/MonthList'
import { useCycleView, useStore } from '../../data/store'
import { brl } from '../../lib/format'
import { PageHeader } from './AdminShell'

export default function HistoryPage() {
  const { db } = useStore()
  const [id, setId] = useState(db.cycles[db.cycles.length > 1 ? 1 : 0].id)
  const v = useCycleView(id)
  return (
    <div>
      <PageHeader eyebrow="Histórico" title={`Ano ${v.cycle.yearNumber}`}>
        <div className="mt-5 flex flex-wrap gap-2">
          {db.cycles.map((c) => (
            <button
              key={c.id}
              onClick={() => setId(c.id)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${c.id === id ? 'bg-ink text-white' : 'bg-black/[0.05] hover:bg-black/10'}`}
            >
              Ano {c.yearNumber} • {c.label}
            </button>
          ))}
        </div>
      </PageHeader>
      <div className="px-3 md:px-6">
        <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-2 px-2 text-sm text-muted">
          <span>
            <strong className="text-ink">{v.paidCount}</strong> de {v.rows.length} meses pagos
          </span>
          <span>
            <strong className="text-ink">{brl(v.paidCents)}</strong> recebidos
          </span>
          <ExportButton cycleId={id} variant="full" />
        </div>
        <MonthList rows={v.rows} member={v.member} />
      </div>
    </div>
  )
}
