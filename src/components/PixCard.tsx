import { Copy } from 'lucide-react'
import QRCode from 'qrcode'
import { useEffect, useMemo, useState } from 'react'
import { useStore } from '../data/store'
import { brl, formatPixKey } from '../lib/format'
import { pixPayload } from '../lib/pix'
import { copyText, useToast } from './ui'

export function usePix(amountCents?: number) {
  const { db } = useStore()
  const g = db.group
  return useMemo(
    () =>
      pixPayload({
        key: g.pixKey,
        keyType: g.pixKeyType,
        name: g.pixReceiverName || g.name,
        city: g.pixCity,
        amountCents: amountCents ?? g.priceCents,
        txid: 'RODIZIO',
      }),
    [g, amountCents],
  )
}

export function QrImage({ payload, size = 220 }: { payload: string; size?: number }) {
  const [src, setSrc] = useState<string>()
  useEffect(() => {
    QRCode.toDataURL(payload, { margin: 1, width: size * 2, errorCorrectionLevel: 'M', color: { dark: '#111111', light: '#ffffff' } })
      .then(setSrc)
      .catch(() => setSrc(undefined))
  }, [payload, size])
  return src ? <img src={src} alt="QR Code PIX" width={size} height={size} className="block rounded-lg" /> : <div style={{ width: size, height: size }} />
}

/** QR dentro da moldura roxa, como no cartão. */
export function QrFrame({ payload, size = 168 }: { payload: string; size?: number }) {
  return (
    <div className="rounded-[22px] bg-gradient-to-br from-[#b56cff] to-[#7c3aed] p-[5px] shadow-[0_10px_30px_-10px_rgba(124,58,237,0.55)]">
      <div className="rounded-[18px] bg-[#17171c] px-3 pt-2 pb-3">
        <p className="mb-2 text-center text-xs font-bold text-white/90">QR Code</p>
        <div className="rounded-xl bg-white p-1.5">
          <QrImage payload={payload} size={size} />
        </div>
      </div>
    </div>
  )
}

export function PriceTiles() {
  const { db } = useStore()
  const g = db.group
  return (
    <div className="grid grid-cols-2 gap-3">
      <div>
        <p className="mb-2 text-center text-base font-extrabold text-ink">Vencimento</p>
        <div className="grid aspect-[16/11] place-items-center rounded-2xl bg-gradient-to-br from-[#ffa133] to-due text-center text-white shadow-[0_10px_24px_-10px_rgba(255,138,0,0.7)]">
          <span className="text-[26px] leading-tight font-extrabold">
            Dia
            <br />
            {g.dueDay}
          </span>
        </div>
      </div>
      <div>
        <p className="mb-2 text-center text-base font-extrabold text-ink">Valor</p>
        <div className="grid aspect-[16/11] place-items-center rounded-2xl bg-gradient-to-br from-[#5b52ff] to-price text-white shadow-[0_10px_24px_-10px_rgba(67,56,255,0.7)]">
          <span className="text-[22px] font-extrabold tabular-nums">{brl(g.priceCents).replace(/\s/g, '')}</span>
        </div>
      </div>
    </div>
  )
}

export function PixCard() {
  const { db } = useStore()
  const g = db.group
  const toast = useToast()
  const payload = usePix()

  return (
    <div className="rounded-3xl bg-surface p-5 shadow-soft md:p-6">
      <PriceTiles />
      <p className="mt-3 text-center text-sm font-semibold text-subtle">{g.service}</p>

      <div className="my-5 h-px bg-line" />

      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-bold text-qr">Chave PIX ({g.pixKeyType})</p>
          <p className="truncate text-xl font-extrabold text-danger tabular-nums">{formatPixKey(g.pixKey, g.pixKeyType)}</p>
        </div>
        <button
          onClick={async () => (await copyText(g.pixKey)) && toast('Chave PIX copiada')}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-hover text-ink transition hover:bg-line active:scale-95"
          aria-label="Copiar chave PIX"
        >
          <Copy size={18} />
        </button>
      </div>

      <div className="mt-5 flex justify-center">
        <QrFrame payload={payload} />
      </div>

      <button
        onClick={async () => (await copyText(payload)) && toast('PIX copia e cola copiado')}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-brand py-3.5 font-bold text-white shadow-[0_10px_24px_-10px_rgba(22,163,74,0.7)] transition hover:bg-brand-dark active:scale-[0.98]"
      >
        <Copy size={17} /> Copiar PIX copia e cola
      </button>
      <p className="mt-2 text-center text-xs text-subtle">O código já vem com {brl(g.priceCents)} preenchido.</p>
    </div>
  )
}
