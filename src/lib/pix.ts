// Gera o "PIX copia e cola" (BR Code estático, padrão EMV do Banco Central).
import type { PixKeyType } from '../data/types'

const field = (id: string, value: string) => `${id}${String(value.length).padStart(2, '0')}${value}`

const clean = (s: string, max: number) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9 ]/g, '')
    .toUpperCase()
    .trim()
    .slice(0, max)

const crc16 = (payload: string) => {
  let crc = 0xffff
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8
    for (let j = 0; j < 8; j++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1
      crc &= 0xffff
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

export const normalizeKey = (key: string, type: PixKeyType) => {
  if (type === 'telefone') {
    const d = key.replace(/\D/g, '')
    return d.startsWith('55') && d.length > 11 ? `+${d}` : `+55${d}`
  }
  if (type === 'cpf' || type === 'cnpj') return key.replace(/\D/g, '')
  return key.trim()
}

export function pixPayload(opts: {
  key: string
  keyType: PixKeyType
  name: string
  city: string
  amountCents?: number
  txid?: string
}) {
  const account = field('00', 'br.gov.bcb.pix') + field('01', normalizeKey(opts.key, opts.keyType))
  let p =
    field('00', '01') +
    field('26', account) +
    field('52', '0000') +
    field('53', '986') +
    (opts.amountCents ? field('54', (opts.amountCents / 100).toFixed(2)) : '') +
    field('58', 'BR') +
    field('59', clean(opts.name, 25) || 'RECEBEDOR') +
    field('60', clean(opts.city, 15) || 'BRASIL') +
    field('62', field('05', clean(opts.txid ?? '', 25).replace(/ /g, '') || '***'))
  p += '6304'
  return p + crc16(p)
}
