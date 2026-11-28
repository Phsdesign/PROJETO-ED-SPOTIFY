-- Rodízio · dados reais dos cartões (Ano 7 e Ano 8)
-- 1) Crie o usuário do dono em Authentication > Users (ou entre uma vez pelo app).
-- 2) Troque o e-mail abaixo e rode este arquivo no SQL Editor. Pode rodar só uma vez.

do $$
declare
  v_email  text := 'EMAIL_DO_DONO@exemplo.com';  -- <<< troque aqui
  v_owner  uuid;
  v_group  uuid;
  v_c7     uuid;
  v_c8     uuid;
  m_edson uuid; m_bianca uuid; m_hayane uuid; m_lucas uuid; m_leilane uuid; m_william uuid; m_estevan uuid;
  ord7 uuid[];
  ord8 uuid[];
  st7  text[] := array['pago','pago','pago','pago','pago','pago','pago','pago','pago','pendente','pendente','pendente'];
  st8  text[] := array['pago','pago','pago','pago','pago','pago','pendente','pendente','pendente','pendente','pendente','pendente'];
  i int;
begin
  select id into v_owner from auth.users where lower(email) = lower(v_email);
  if v_owner is null then
    raise exception 'Usuário % não encontrado. Crie o usuário do dono primeiro.', v_email;
  end if;
  if exists (select 1 from public.groups where slug = 'familia-spotify') then
    raise exception 'O grupo familia-spotify já existe. Seed não foi aplicado de novo.';
  end if;

  insert into public.groups (owner_id, slug, name, service, price_cents, due_day, pix_key, pix_key_type, first_year, cycle_start_month)
  values (v_owner, 'familia-spotify', 'Família Spotify', 'Spotify Família Premium', 4090, 10, '11974464492', 'telefone', 2019, 5)
  returning id into v_group;

  insert into public.members (group_id, name, created_at) values (v_group, 'Edson',   now() + interval '1 s') returning id into m_edson;
  insert into public.members (group_id, name, created_at) values (v_group, 'Bianca',  now() + interval '2 s') returning id into m_bianca;
  insert into public.members (group_id, name, created_at) values (v_group, 'Hayane',  now() + interval '3 s') returning id into m_hayane;
  insert into public.members (group_id, name, created_at) values (v_group, 'Lucas',   now() + interval '4 s') returning id into m_lucas;
  insert into public.members (group_id, name, created_at) values (v_group, 'Leilane', now() + interval '5 s') returning id into m_leilane;
  insert into public.members (group_id, name, created_at) values (v_group, 'William', now() + interval '6 s') returning id into m_william;
  insert into public.members (group_id, name, active, created_at) values (v_group, 'Estevan', false, now() + interval '7 s') returning id into m_estevan;

  insert into public.cycles (group_id, label, year_number, start_month, price_cents, status)
  values (v_group, '2025-2026', 7, '2025-05-01', 4090, 'encerrado') returning id into v_c7;
  insert into public.cycles (group_id, label, year_number, start_month, price_cents, status)
  values (v_group, '2026-2027', 8, '2026-05-01', 4090, 'ativo') returning id into v_c8;

  ord7 := array[m_edson, m_estevan, m_hayane, m_lucas, m_leilane, m_william, m_edson, m_bianca, m_hayane, m_lucas, m_leilane, m_william];
  ord8 := array[m_edson, m_bianca, m_hayane, m_lucas, m_leilane, m_william, m_edson, m_bianca, m_hayane, m_lucas, m_leilane, m_william];

  for i in 1..12 loop
    insert into public.installments (cycle_id, ref_month, semester, position, member_id, amount_cents, status)
    values (v_c7, (date '2025-05-01' + make_interval(months => i - 1))::date, case when i <= 6 then 1 else 2 end,
            ((i - 1) % 6) + 1, ord7[i], 4090, st7[i]);
    insert into public.installments (cycle_id, ref_month, semester, position, member_id, amount_cents, status)
    values (v_c8, (date '2026-05-01' + make_interval(months => i - 1))::date, case when i <= 6 then 1 else 2 end,
            ((i - 1) % 6) + 1, ord8[i], 4090, st8[i]);
  end loop;

  raise notice 'Grupo criado. Link público: /g/familia-spotify?t=%', (select public_token from public.groups where id = v_group);
end $$;
