// Mesmo formato das tabelas planejadas no Supabase (groups, members, cycles, installments).
// Quando o banco entrar, só a camada de dados (store) muda; as telas continuam iguais.

export type PixKeyType = 'telefone' | 'cpf' | 'cnpj' | 'email' | 'aleatoria'

export interface Group {
  id: string
  slug: string
  name: string
  service: string
  priceCents: number
  dueDay: number
  pixKey: string
  pixKeyType: PixKeyType
  pixReceiverName: string
  pixCity: string
  firstYear: number
  cycleStartMonth: number // 1 a 12 (5 = maio)
  publicToken: string
}

export interface Member {
  id: string
  name: string
  photo?: string // URL para exibir (ou data: logo após tirar a foto)
  photoPath?: string // caminho no Supabase Storage
  active: boolean
}

export interface Cycle {
  id: string
  label: string // "2026-2027"
  yearNumber: number // 8
  startMonth: string // "2026-05"
  priceCents: number
  status: 'ativo' | 'encerrado'
}

export type PayStatus = 'pago' | 'pendente'

export interface Installment {
  id: string
  cycleId: string
  refMonth: string // "2026-11"
  semester: 1 | 2
  position: number // vaga 1 a 6
  memberId: string
  amountCents: number
  status: PayStatus
  paidAt?: string
  note?: string
}

export interface DB {
  group: Group
  members: Member[]
  cycles: Cycle[]
  installments: Installment[]
}
