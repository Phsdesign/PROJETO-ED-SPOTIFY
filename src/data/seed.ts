// Dados reais tirados dos cartões do Ano 7 (2025-2026) e Ano 8 (2026-2027).
import { addMonths } from '../lib/format'
import type { DB, Installment, PayStatus } from './types'

const avatar = (n: string) => `${import.meta.env.BASE_URL}avatars/${n}.webp`

const PRICE = 4090

function buildCycle(
  cycleId: string,
  start: string,
  order: string[], // 12 memberIds, um por mês
  status: PayStatus[],
): Installment[] {
  return order.map((memberId, i) => ({
    id: `${cycleId}-${i + 1}`,
    cycleId,
    refMonth: addMonths(start, i),
    semester: i < 6 ? 1 : 2,
    position: (i % 6) + 1,
    memberId,
    amountCents: PRICE,
    status: status[i],
  }))
}

const P: PayStatus = 'pago'
const N: PayStatus = 'pendente'

export const seed = (): DB => ({
  group: {
    id: 'g1',
    slug: 'familia-spotify',
    name: 'Família Spotify',
    service: 'Spotify Família Premium',
    priceCents: PRICE,
    dueDay: 10,
    pixKey: '11974464492',
    pixKeyType: 'telefone',
    pixReceiverName: '',
    pixCity: '',
    firstYear: 2019,
    cycleStartMonth: 5,
    publicToken: 'k7Qm2xP9',
  },
  members: [
    { id: 'edson', name: 'Edson', photo: avatar('edson'), active: true },
    { id: 'bianca', name: 'Bianca', photo: avatar('bianca'), active: true },
    { id: 'hayane', name: 'Hayane', photo: avatar('hayane'), active: true },
    { id: 'lucas', name: 'Lucas', photo: avatar('lucas'), active: true },
    { id: 'leilane', name: 'Leilane', photo: avatar('leilane'), active: true },
    { id: 'william', name: 'William', photo: avatar('william'), active: true },
    { id: 'estevan', name: 'Estevan', photo: avatar('estevan'), active: false },
  ],
  cycles: [
    { id: 'c8', label: '2026-2027', yearNumber: 8, startMonth: '2026-05', priceCents: PRICE, status: 'ativo' },
    { id: 'c7', label: '2025-2026', yearNumber: 7, startMonth: '2025-05', priceCents: PRICE, status: 'encerrado' },
  ],
  installments: [
    ...buildCycle(
      'c8',
      '2026-05',
      ['edson', 'bianca', 'hayane', 'lucas', 'leilane', 'william', 'edson', 'bianca', 'hayane', 'lucas', 'leilane', 'william'],
      [P, P, P, P, P, P, N, N, N, N, N, N],
    ),
    ...buildCycle(
      'c7',
      '2025-05',
      ['edson', 'estevan', 'hayane', 'lucas', 'leilane', 'william', 'edson', 'bianca', 'hayane', 'lucas', 'leilane', 'william'],
      [P, P, P, P, P, P, P, P, P, N, N, N],
    ),
  ],
})
