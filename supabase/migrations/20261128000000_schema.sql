-- Rodízio · esquema do banco (Supabase / Postgres)
-- Rodar uma vez no SQL Editor do Supabase (ou com `supabase db push`).

-- =========================================================
-- Tabelas
-- =========================================================

create table if not exists public.groups (
  id                 uuid primary key default gen_random_uuid(),
  owner_id           uuid not null references auth.users(id) on delete cascade,
  slug               text not null unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  name               text not null check (length(name) between 1 and 60),
  service            text not null default 'Spotify Família Premium',
  price_cents        integer not null check (price_cents > 0),
  due_day            smallint not null check (due_day between 1 and 28),
  pix_key            text not null,
  pix_key_type       text not null check (pix_key_type in ('telefone','cpf','cnpj','email','aleatoria')),
  pix_receiver_name  text not null default '',
  pix_city           text not null default '',
  first_year         integer not null,
  cycle_start_month  smallint not null default 5 check (cycle_start_month between 1 and 12),
  public_token       text not null default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12),
  created_at         timestamptz not null default now()
);

create table if not exists public.members (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references public.groups(id) on delete cascade,
  name        text not null check (length(name) between 1 and 40),
  photo_path  text,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.cycles (
  id           uuid primary key default gen_random_uuid(),
  group_id     uuid not null references public.groups(id) on delete cascade,
  label        text not null,
  year_number  integer not null,
  start_month  date not null,
  price_cents  integer not null check (price_cents > 0),
  status       text not null default 'ativo' check (status in ('ativo','encerrado')),
  created_at   timestamptz not null default now(),
  unique (group_id, year_number)
);

create table if not exists public.installments (
  id            uuid primary key default gen_random_uuid(),
  cycle_id      uuid not null references public.cycles(id) on delete cascade,
  ref_month     date not null,
  semester      smallint not null check (semester in (1,2)),
  position      smallint not null check (position between 1 and 12),
  member_id     uuid not null references public.members(id) on delete restrict,
  amount_cents  integer not null check (amount_cents > 0),
  status        text not null default 'pendente' check (status in ('pago','pendente')),
  paid_at       date,
  note          text,
  receipt_path  text,
  unique (cycle_id, ref_month)
);

create index if not exists members_group_idx       on public.members(group_id);
create index if not exists cycles_group_idx        on public.cycles(group_id);
create index if not exists installments_cycle_idx  on public.installments(cycle_id);
create index if not exists installments_member_idx on public.installments(member_id);

-- =========================================================
-- Segurança (RLS): o dono só enxerga e altera o próprio grupo
-- =========================================================

create or replace function public.is_group_owner(gid uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.groups g where g.id = gid and g.owner_id = auth.uid());
$$;

alter table public.groups       enable row level security;
alter table public.members      enable row level security;
alter table public.cycles       enable row level security;
alter table public.installments enable row level security;

drop policy if exists groups_owner on public.groups;
create policy groups_owner on public.groups
  for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists members_owner on public.members;
create policy members_owner on public.members
  for all to authenticated
  using (public.is_group_owner(group_id))
  with check (public.is_group_owner(group_id));

drop policy if exists cycles_owner on public.cycles;
create policy cycles_owner on public.cycles
  for all to authenticated
  using (public.is_group_owner(group_id))
  with check (public.is_group_owner(group_id));

drop policy if exists installments_owner on public.installments;
create policy installments_owner on public.installments
  for all to authenticated
  using (exists (select 1 from public.cycles c where c.id = cycle_id and public.is_group_owner(c.group_id)))
  with check (
    exists (select 1 from public.cycles c where c.id = cycle_id and public.is_group_owner(c.group_id))
    and exists (
      select 1 from public.members m join public.cycles c on c.group_id = m.group_id
      where m.id = member_id and c.id = cycle_id
    )
  );

-- Nenhum acesso direto para visitantes (anon): a página pública usa só a função abaixo.
revoke all on public.groups, public.members, public.cycles, public.installments from anon;

-- =========================================================
-- Página pública: só com slug + token corretos
-- =========================================================

create or replace function public.get_public_group(p_slug text, p_token text)
returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'group', jsonb_build_object(
      'id', g.id, 'slug', g.slug, 'name', g.name, 'service', g.service,
      'price_cents', g.price_cents, 'due_day', g.due_day,
      'pix_key', g.pix_key, 'pix_key_type', g.pix_key_type,
      'pix_receiver_name', g.pix_receiver_name, 'pix_city', g.pix_city,
      'first_year', g.first_year, 'cycle_start_month', g.cycle_start_month
    ),
    'members', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'photo_path', m.photo_path, 'active', m.active) order by m.created_at)
      from public.members m where m.group_id = g.id
    ), '[]'::jsonb),
    'cycles', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'label', c.label, 'year_number', c.year_number,
        'start_month', c.start_month, 'price_cents', c.price_cents, 'status', c.status
      ) order by c.year_number desc)
      from public.cycles c where c.group_id = g.id
    ), '[]'::jsonb),
    'installments', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', i.id, 'cycle_id', i.cycle_id, 'ref_month', i.ref_month, 'semester', i.semester,
        'position', i.position, 'member_id', i.member_id, 'amount_cents', i.amount_cents,
        'status', i.status, 'paid_at', i.paid_at
      ) order by i.ref_month)
      from public.installments i join public.cycles c on c.id = i.cycle_id
      where c.group_id = g.id
    ), '[]'::jsonb)
  )
  from public.groups g
  where g.slug = p_slug and g.public_token = p_token;
$$;

revoke all on function public.get_public_group(text, text) from public;
grant execute on function public.get_public_group(text, text) to anon, authenticated;

-- Consulta leve usada pelo cron do Cloudflare para o projeto Free não pausar.
create or replace function public.keep_alive()
returns integer language sql stable security definer set search_path = public
as $$ select case when exists (select 1 from public.groups) then 1 else 0 end $$;
grant execute on function public.keep_alive() to anon, authenticated;

-- =========================================================
-- Fotos: bucket público "avatars", escrita só do dono
-- Caminho: {group_id}/{member_id}-{timestamp}.webp
-- =========================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/webp','image/jpeg','image/png'])
on conflict (id) do nothing;

drop policy if exists avatars_owner_insert on storage.objects;
create policy avatars_owner_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and public.is_group_owner(((storage.foldername(name))[1])::uuid));

drop policy if exists avatars_owner_update on storage.objects;
create policy avatars_owner_update on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and public.is_group_owner(((storage.foldername(name))[1])::uuid));

drop policy if exists avatars_owner_delete on storage.objects;
create policy avatars_owner_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and public.is_group_owner(((storage.foldername(name))[1])::uuid));

-- Página inicial do site: abre o cartão do grupo direto, sem código no link.
create or replace function public.get_home_group()
returns jsonb language sql stable security definer set search_path = public
as $$ select public.get_public_group(g.slug, g.public_token) from public.groups g order by g.created_at limit 1 $$;
revoke all on function public.get_home_group() from public;
grant execute on function public.get_home_group() to anon, authenticated;

-- O envio de fotos também precisa de leitura do dono nos arquivos do grupo.
drop policy if exists avatars_owner_select on storage.objects;
create policy avatars_owner_select on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and public.is_group_owner(((storage.foldername(name))[1])::uuid));
