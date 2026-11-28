// Recorte circular: arrastar para posicionar, controle de zoom, saída WebP 512 px.
import { Camera, ImagePlus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

const VIEW = 240
const OUT = 512

export function PhotoPicker({ onPick }: { onPick: (dataUrl: string) => void }) {
  const cam = useRef<HTMLInputElement>(null)
  const gal = useRef<HTMLInputElement>(null)
  const handle = (f?: File) => {
    if (!f) return
    const r = new FileReader()
    r.onload = () => onPick(String(r.result))
    r.readAsDataURL(f)
  }
  return (
    <div className="flex gap-2">
      <button type="button" onClick={() => cam.current?.click()} className="flex flex-1 items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-bold text-black transition hover:scale-[1.03]">
        <Camera size={16} /> Tirar foto
      </button>
      <button type="button" onClick={() => gal.current?.click()} className="flex flex-1 items-center justify-center gap-2 rounded-full border border-[#535353] px-4 py-2.5 text-sm font-bold transition hover:border-white">
        <ImagePlus size={16} /> Galeria
      </button>
      <input ref={cam} type="file" accept="image/*" capture="user" hidden onChange={(e) => handle(e.target.files?.[0])} />
      <input ref={gal} type="file" accept="image/*" hidden onChange={(e) => handle(e.target.files?.[0])} />
    </div>
  )
}

export function PhotoCropper({ src, onDone, onCancel }: { src: string; onDone: (dataUrl: string) => void; onCancel: () => void }) {
  const [img, setImg] = useState<HTMLImageElement>()
  const [zoom, setZoom] = useState(1)
  const [off, setOff] = useState({ x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)

  useEffect(() => {
    const i = new Image()
    i.onload = () => setImg(i)
    i.src = src
  }, [src])

  if (!img) return <div className="grid h-60 place-items-center text-sm text-muted">Carregando foto...</div>

  const base = VIEW / Math.min(img.width, img.height)
  const scale = base * zoom
  const w = img.width * scale
  const h = img.height * scale
  const clamp = (o: { x: number; y: number }) => ({
    x: Math.min(Math.max(o.x, VIEW - w), 0) ,
    y: Math.min(Math.max(o.y, VIEW - h), 0),
  })
  const pos = clamp({ x: (VIEW - w) / 2 + off.x, y: (VIEW - h) / 2 + off.y })

  const finish = () => {
    const c = document.createElement('canvas')
    c.width = c.height = OUT
    const ctx = c.getContext('2d')!
    const k = OUT / VIEW
    ctx.drawImage(img, pos.x * k, pos.y * k, w * k, h * k)
    onDone(c.toDataURL('image/webp', 0.85))
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div
        className="relative touch-none overflow-hidden rounded-full bg-black ring-2 ring-brand"
        style={{ width: VIEW, height: VIEW, cursor: 'grab' }}
        onPointerDown={(e) => {
          ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
          drag.current = { x: e.clientX, y: e.clientY, ox: off.x, oy: off.y }
        }}
        onPointerMove={(e) => {
          if (!drag.current) return
          setOff({ x: drag.current.ox + e.clientX - drag.current.x, y: drag.current.oy + e.clientY - drag.current.y })
        }}
        onPointerUp={() => (drag.current = null)}
      >
        <img src={src} alt="" draggable={false} className="absolute max-w-none select-none" style={{ left: pos.x, top: pos.y, width: w, height: h }} />
      </div>
      <label className="flex w-full items-center gap-3 text-xs text-muted">
        Zoom
        <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="flex-1 accent-[#1ed760]" />
      </label>
      <p className="text-xs text-subtle">Arraste a foto para posicionar o rosto.</p>
      <div className="grid w-full grid-cols-2 gap-2">
        <button type="button" onClick={onCancel} className="rounded-full border border-[#535353] py-2.5 text-sm font-bold hover:border-white">
          Cancelar
        </button>
        <button type="button" onClick={finish} className="rounded-full bg-brand py-2.5 text-sm font-bold text-black hover:bg-[#3be477]">
          Usar foto
        </button>
      </div>
    </div>
  )
}
