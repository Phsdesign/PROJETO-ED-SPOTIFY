import { Copy, QrCode } from 'lucide-react'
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
    QRCode.toDataURL(payload, { margin: 1, width: size * 2, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#ffffff' } })
      .then(setSrc)
      .catch(() => setSrc(undefined))
  }, [payload, size])
  return (
    <div className="rounded-xl bg-white p-3" style={{ width: size + 24 }}>
      {src ? <img src={src} alt="QR Code PIX" width={size} height={size} /> : <div style={{ width: size, height: size }} />}
    </div>
  )
}

export function PixCard({ compactQr = false }: { compactQr?: boolean }) {
  const { db } = useStore()
  const g = db.group
  const toast = useToast()
  const payload = usePix()
  const [showQr, setShowQr] = useState(!compactQr)

  return (
    <div className="rounded-xl bg-surface p-5">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-elevated p-4">
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">Valor mensal</p>
          <p className="mt-1 text-2xl font-extrabold tracking-tight">{brl(g.priceCents)}</p>
        </div>
        <div className="rounded-lg bg-elevated p-4">
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">Vencimento</p>
          <p className="mt-1 text-2xl font-extrabold tracking-tight">Dia {g.dueDay}</p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 rounded-lg bg-elevated p-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">Chave PIX ({g.pixKeyType})</p>
          <p className="mt-1 truncate text-lg font-bold">{formatPixKey(g.pixKey, g.pixKeyType)}</p>
        </div>
        <button
          onClick={async () => (await copyText(g.pixKey)) && toast('Chave PIX copiada')}
          className="grid size-10 shrink-0 place-items-center rounded-full bg-hover text-white transition hover:scale-105 hover:bg-[#333]"
          aria-label="Copiar chave PIX"
        >
          <Copy size={18} />
        </button>
      </div>

      {compactQr && (
        <button
          onClick={() => setShowQr((v) => !v)}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-[#535353] py-2.5 text-sm font-bold transition hover:border-white"
        >
          <QrCode size={16} /> {showQr ? 'Esconder QR Code' : 'Mostrar QR Code'}
        </button>
      )}

      {showQr && (
        <div className="animate-rise mt-4 flex flex-col items-center gap-4">
          <QrImage payload={payload} size={200} />
          <button
            onClick={async () => (await copyText(payload)) && toast('Código PIX copia e cola copiado')}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-brand py-3 font-bold text-black transition hover:scale-[1.02] hover:bg-[#3be477]"
          >
            <Copy size={17} /> Copiar PIX copia e cola
          </button>
          <p className="text-center text-xs text-subtle">Já vem com o valor de {brl(g.priceCents)} preenchido.</p>
        </div>
      )}
    </div>
  )
}
