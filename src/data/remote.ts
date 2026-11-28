// Ponte entre o formato do app (camelCase) e as tabelas do Supabase (snake_case).
import { photoUrl, supabase } from '../lib/supabase'
import type { Cycle, DB, Group, Installment, Member } from './types'

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>

const ym = (d: string) => d.slice(0, 7)
const day1 = (m: string) => `${m}-01`

const toGroup = (r: Row): Group => ({
  id: r.id,
  slug: r.slug,
  name: r.name,
  service: r.service,
  priceCents: r.price_cents,
  dueDay: r.due_day,
  pixKey: r.pix_key,
  pixKeyType: r.pix_key_type,
  pixReceiverName: r.pix_receiver_name ?? '',
  pixCity: r.pix_city ?? '',
  firstYear: r.first_year,
  cycleStartMonth: r.cycle_start_month,
  publicToken: r.public_token ?? '',
})
const toMember = (r: Row): Member => ({ id: r.id, name: r.name, active: r.active, photoPath: r.photo_path ?? undefined, photo: photoUrl(r.photo_path) })
const toCycle = (r: Row): Cycle => ({
  id: r.id,
  label: r.label,
  yearNumber: r.year_number,
  startMonth: ym(r.start_month),
  priceCents: r.price_cents,
  status: r.status,
})
const toInst = (r: Row): Installment => ({
  id: r.id,
  cycleId: r.cycle_id,
  refMonth: ym(r.ref_month),
  semester: r.semester,
  position: r.position,
  memberId: r.member_id,
  amountCents: r.amount_cents,
  status: r.status,
  paidAt: r.paid_at ?? undefined,
  note: r.note ?? undefined,
})

const groupRow = (g: Group) => ({
  name: g.name,
  service: g.service,
  price_cents: g.priceCents,
  due_day: g.dueDay,
  pix_key: g.pixKey,
  pix_key_type: g.pixKeyType,
  pix_receiver_name: g.pixReceiverName,
  pix_city: g.pixCity,
  first_year: g.firstYear,
  cycle_start_month: g.cycleStartMonth,
  public_token: g.publicToken,
})
const memberRow = (m: Member, groupId: string) => ({ id: m.id, group_id: groupId, name: m.name, active: m.active, photo_path: m.photoPath ?? null })
const cycleRow = (c: Cycle, groupId: string) => ({
  id: c.id,
  group_id: groupId,
  label: c.label,
  year_number: c.yearNumber,
  start_month: day1(c.startMonth),
  price_cents: c.priceCents,
  status: c.status,
})
const instRow = (i: Installment) => ({
  id: i.id,
  cycle_id: i.cycleId,
  ref_month: day1(i.refMonth),
  semester: i.semester,
  position: i.position,
  member_id: i.memberId,
  amount_cents: i.amountCents,
  status: i.status,
  paid_at: i.paidAt ?? null,
  note: i.note ?? null,
})

const sortDB = (db: DB): DB => ({
  ...db,
  cycles: [...db.cycles].sort((a, b) => b.yearNumber - a.yearNumber),
  installments: [...db.installments].sort((a, b) => a.refMonth.localeCompare(b.refMonth)),
})

/** Página pública: só com slug + token corretos. Retorna null se o link for inválido. */
export async function fetchPublic(slug: string, token: string): Promise<DB | null> {
  const { data, error } = await supabase!.rpc('get_public_group', { p_slug: slug, p_token: token })
  if (error) throw error
  return toPublicDB(data)
}

/** Página inicial: o grupo do site, sem precisar do código no link. */
export async function fetchHome(): Promise<DB | null> {
  const { data, error } = await supabase!.rpc('get_home_group')
  if (error) throw error
  return toPublicDB(data)
}

function toPublicDB(data: any): DB | null {
  if (!data) return null
  return sortDB({
    group: toGroup(data.group),
    members: (data.members as Row[]).map(toMember),
    cycles: (data.cycles as Row[]).map(toCycle),
    installments: (data.installments as Row[]).map(toInst),
  })
}

/** Painel: o grupo do dono logado (RLS garante que só vem o dele). */
export async function fetchOwner(): Promise<DB | null> {
  const sb = supabase!
  const g = await sb.from('groups').select('*').order('created_at').limit(1).maybeSingle()
  if (g.error) throw g.error
  if (!g.data) return null
  const [m, c] = await Promise.all([
    sb.from('members').select('*').eq('group_id', g.data.id).order('created_at'),
    sb.from('cycles').select('*').eq('group_id', g.data.id),
  ])
  if (m.error) throw m.error
  if (c.error) throw c.error
  const ids = c.data.map((x) => x.id)
  const i = ids.length ? await sb.from('installments').select('*').in('cycle_id', ids) : { data: [], error: null }
  if (i.error) throw i.error
  return sortDB({
    group: toGroup(g.data),
    members: m.data.map(toMember),
    cycles: c.data.map(toCycle),
    installments: (i.data ?? []).map(toInst),
  })
}

async function uploadPhoto(dataUrl: string, groupId: string, memberId: string) {
  const blob = await (await fetch(dataUrl)).blob()
  const path = `${groupId}/${memberId}-${Date.now()}.webp`
  const { error } = await supabase!.storage.from('avatars').upload(path, blob, { contentType: blob.type || 'image/webp', upsert: false })
  if (error) throw error
  return path
}

const changed = <T extends { id: string }>(prev: T[], next: T[]) => {
  const before = new Map(prev.map((x) => [x.id, JSON.stringify(x)]))
  return next.filter((x) => before.get(x.id) !== JSON.stringify(x))
}

/**
 * Envia ao banco só o que mudou entre dois estados.
 * Ordem: grupo, membros (com upload de foto), ciclos, mensalidades.
 */
export async function syncDiff(prev: DB, next: DB, patchMember: (id: string, patch: Partial<Member>) => void) {
  const sb = supabase!
  const gid = next.group.id

  if (JSON.stringify(prev.group) !== JSON.stringify(next.group)) {
    const { error } = await sb.from('groups').update(groupRow(next.group)).eq('id', gid)
    if (error) throw error
  }

  const members = changed(prev.members, next.members)
  if (members.length) {
    const rows = []
    for (const m of members) {
      let mm = m
      if (m.photo?.startsWith('data:')) {
        const path = await uploadPhoto(m.photo, gid, m.id)
        mm = { ...m, photoPath: path, photo: photoUrl(path) }
        patchMember(m.id, { photoPath: mm.photoPath, photo: mm.photo })
      }
      rows.push(memberRow(mm, gid))
    }
    const { error } = await sb.from('members').upsert(rows, { onConflict: 'id' })
    if (error) throw error
  }

  const removed = prev.cycles.filter((c) => !next.cycles.some((n) => n.id === c.id)).map((c) => c.id)
  if (removed.length) {
    // As mensalidades do ano saem junto (on delete cascade).
    const { error } = await sb.from('cycles').delete().in('id', removed)
    if (error) throw error
  }

  const cycles = changed(prev.cycles, next.cycles)
  if (cycles.length) {
    const { error } = await sb.from('cycles').upsert(cycles.map((c) => cycleRow(c, gid)), { onConflict: 'id' })
    if (error) throw error
  }

  const inst = changed(prev.installments, next.installments)
  if (inst.length) {
    const { error } = await sb.from('installments').upsert(inst.map(instRow), { onConflict: 'id' })
    if (error) throw error
  }
}
