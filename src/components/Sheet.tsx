import { X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'

/** Painel inferior no celular, painel lateral no desktop. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50">
      <button className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" onClick={onClose} aria-label="Fechar" />
      <div
        role="dialog"
        aria-label={title}
        className="safe-bottom animate-rise absolute inset-x-0 bottom-0 max-h-[90dvh] overflow-y-auto rounded-t-2xl bg-elevated scrollbar-thin md:inset-y-0 md:right-0 md:left-auto md:max-h-none md:w-[440px] md:rounded-none md:rounded-l-2xl"
      >
        <div className="sticky top-0 z-10 bg-elevated px-5 pt-3 pb-2 md:pt-5">
          <span className="mx-auto mb-3 block h-1 w-10 rounded-full bg-[#535353] md:hidden" />
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">{title}</h2>
            <button onClick={onClose} className="grid size-9 place-items-center rounded-full text-muted hover:bg-hover hover:text-white" aria-label="Fechar">
              <X size={20} />
            </button>
          </div>
        </div>
        <div className="px-5 pt-2 pb-6">{children}</div>
      </div>
    </div>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-subtle">{hint}</span>}
    </label>
  )
}

export const inputCls =
  'w-full rounded-md border border-[#3e3e3e] bg-[#121212] px-3.5 py-3 text-[15px] text-white outline-none transition placeholder:text-subtle hover:border-[#727272] focus:border-white focus:ring-1 focus:ring-white'

export const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-full bg-brand px-6 py-3 font-bold text-black transition hover:scale-[1.03] hover:bg-[#3be477] active:scale-[0.98] disabled:opacity-50'

export const btnGhost =
  'inline-flex items-center justify-center gap-2 rounded-full border border-[#535353] px-5 py-2.5 text-sm font-bold text-white transition hover:scale-[1.03] hover:border-white'
