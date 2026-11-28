import { toPng } from 'html-to-image'
import { Download } from 'lucide-react'
import { useRef, useState } from 'react'
import { useStore, useCycleView } from '../data/store'
import { ShareCard } from './ShareCard'
import { useToast } from './ui'

export function ExportButton({ cycleId, variant = 'icon' }: { cycleId?: string; variant?: 'icon' | 'full' }) {
  const ref = useRef<HTMLDivElement>(null)
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const { db } = useStore()
  const { cycle } = useCycleView(cycleId)

  const run = async () => {
    if (!ref.current) return
    setBusy(true)
    try {
      const url = await toPng(ref.current, { pixelRatio: 2, cacheBust: true, backgroundColor: '#121212' })
      const a = document.createElement('a')
      a.href = url
      a.download = `${db.group.slug}-ano-${cycle.yearNumber}.png`
      a.click()
      toast('Imagem do cartão baixada')
    } catch {
      toast('Não foi possível gerar a imagem')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {variant === 'icon' ? (
        <button
          onClick={run}
          disabled={busy}
          className="grid size-11 place-items-center rounded-full text-muted transition hover:scale-105 hover:text-white disabled:opacity-50"
          aria-label="Baixar cartão em imagem"
          title="Baixar cartão em imagem"
        >
          <Download size={24} />
        </button>
      ) : (
        <button
          onClick={run}
          disabled={busy}
          className="flex items-center gap-2 rounded-full border border-[#535353] px-4 py-2 text-sm font-bold transition hover:border-white disabled:opacity-50"
        >
          <Download size={16} /> {busy ? 'Gerando...' : 'Baixar cartão (PNG)'}
        </button>
      )}
      <div className="pointer-events-none fixed top-0 -left-[9999px]" aria-hidden>
        <ShareCard ref={ref} cycleId={cycleId} />
      </div>
    </>
  )
}
