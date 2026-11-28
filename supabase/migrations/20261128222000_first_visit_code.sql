begin;

create table if not exists public.pulse_web_codes (
  visitor_id uuid primary key,
  code text not null unique references public.pulse_access_codes(code) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.pulse_web_codes enable row level security;
revoke all on public.pulse_web_codes from public, anon, authenticated;
create index if not exists pulse_web_codes_created_at_idx on public.pulse_web_codes (created_at);

create or replace function public.issue_pulse_web_code(p_visitor_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text;
begin
  if p_visitor_id is null then
    return jsonb_build_object('ok', false, 'reason', 'invalid_visitor');
  end if;

  -- Serialize new issuance so repeat requests and concurrent first visits
  -- cannot allocate extra codes or race past the issuance limits.
  perform pg_advisory_xact_lock(417096, 1);
  select w.code into v_code from public.pulse_web_codes w where w.visitor_id = p_visitor_id;
  if found then
    return jsonb_build_object('ok', true, 'code', v_code);
  end if;
  if (select count(*) from public.pulse_web_codes) >= 1000 then
    return jsonb_build_object('ok', false, 'reason', 'capacity');
  end if;
  if (select count(*) from public.pulse_web_codes where created_at >= now() - interval '1 minute') >= 30 then
    return jsonb_build_object('ok', false, 'reason', 'busy');
  end if;

  loop
    v_code := 'P' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 11));
    insert into public.pulse_access_codes (code, max_uses, notes)
    values (v_code, 3, 'Primeira visita ao site PulseTV')
    on conflict (code) do nothing;
    exit when found;
  end loop;

  insert into public.pulse_web_codes (visitor_id, code) values (p_visitor_id, v_code);
  return jsonb_build_object('ok', true, 'code', v_code);
end;
$$;

revoke all on function public.issue_pulse_web_code(uuid) from public;
grant execute on function public.issue_pulse_web_code(uuid) to anon, authenticated;

-- Lock each code while consuming a device slot, including when logins overlap.
create or replace function public.verify_pulse_login(
  p_code text,
  p_user_name text default null,
  p_device_model text default 'Web/Android',
  p_device_fingerprint text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clean text := upper(trim(coalesce(p_code, '')));
  v_row public.pulse_access_codes%rowtype;
  v_existing_session uuid;
  v_new_session uuid;
begin
  select * into v_row from public.pulse_access_codes where code = v_clean for update;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'Código inválido ou não autorizado.');
  end if;
  if not v_row.is_active then
    return jsonb_build_object('ok', false, 'reason', 'Este código foi desativado pela Zack Studios.');
  end if;
  if v_row.expires_at is not null and v_row.expires_at < now() then
    return jsonb_build_object('ok', false, 'reason', 'Este código expirou.');
  end if;

  if p_device_fingerprint is not null and length(p_device_fingerprint) > 4 then
    select id into v_existing_session
    from public.pulse_login_sessions
    where code = v_clean and device_fingerprint = p_device_fingerprint and revoked = false
    limit 1;
  end if;

  if v_existing_session is not null then
    update public.pulse_login_sessions
    set last_seen_at = now(), user_name = coalesce(nullif(trim(p_user_name), ''), user_name)
    where id = v_existing_session;
    return jsonb_build_object('ok', true, 'session_id', v_existing_session, 'remaining_slots', greatest(0, v_row.max_uses - v_row.current_uses));
  end if;

  if v_row.current_uses >= v_row.max_uses then
    return jsonb_build_object('ok', false, 'reason', 'Limite máximo de acessos atingido para este código.');
  end if;

  insert into public.pulse_login_sessions (code, user_name, device_model, device_fingerprint)
  values (v_clean, nullif(trim(p_user_name), ''), p_device_model, p_device_fingerprint)
  returning id into v_new_session;

  update public.pulse_access_codes set current_uses = current_uses + 1 where code = v_clean;
  return jsonb_build_object('ok', true, 'session_id', v_new_session, 'remaining_slots', greatest(0, v_row.max_uses - (v_row.current_uses + 1)));
end;
$$;

notify pgrst, 'reload schema';
commit;
