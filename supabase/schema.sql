-- Supabase SQL Editor で実行してください。
-- 重要：テーブルへの直接アクセスは閉じ、RPC関数だけを公開します。
create extension if not exists pgcrypto;

create table if not exists public.rooms (
  code text primary key check (code ~ '^[A-Z0-9]{6}$'),
  created_at timestamptz not null default now()
);
create table if not exists public.room_links (
  id uuid primary key default gen_random_uuid(),
  room_code text not null references public.rooms(code) on delete cascade,
  url text not null check (url ~ '^https?://'),
  created_at timestamptz not null default now()
);
create table if not exists public.site_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

alter table public.rooms enable row level security;
alter table public.room_links enable row level security;
alter table public.site_admins enable row level security;
revoke all on public.rooms, public.room_links, public.site_admins from anon, authenticated;
grant usage on schema public to anon, authenticated;

create or replace function public.create_room(p_code text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_code !~ '^[A-Z0-9]{6}$' then raise exception 'invalid room code'; end if;
  insert into rooms(code) values (p_code);
end; $$;

create or replace function public.get_room_links(p_code text)
returns table(url text, created_at timestamptz)
language plpgsql security definer set search_path = public as $$
begin
  if not exists(select 1 from rooms where code = p_code) then raise exception 'room not found'; end if;
  return query select l.url, l.created_at from room_links l where l.room_code = p_code order by l.created_at asc;
end; $$;

create or replace function public.add_room_link(p_code text, p_url text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists(select 1 from rooms where code = p_code) then raise exception 'room not found'; end if;
  if length(p_url) > 2048 or p_url !~ '^https?://' then raise exception 'invalid url'; end if;
  insert into room_links(room_code, url) values (p_code, p_url);
end; $$;

create or replace function public.admin_get_all_rooms()
returns jsonb language plpgsql security definer set search_path = public as $$
declare result jsonb;
begin
  if auth.uid() is null or not exists(select 1 from site_admins where user_id = auth.uid()) then
    raise exception 'not authorized';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'code', r.code,
    'links', coalesce((select jsonb_agg(jsonb_build_object('url', l.url, 'created_at', l.created_at) order by l.created_at)
                       from room_links l where l.room_code = r.code), '[]'::jsonb)
  ) order by r.created_at desc), '[]'::jsonb)
  into result from rooms r;
  return result;
end; $$;

grant execute on function public.create_room(text) to anon, authenticated;
grant execute on function public.get_room_links(text) to anon, authenticated;
grant execute on function public.add_room_link(text,text) to anon, authenticated;
grant execute on function public.admin_get_all_rooms() to authenticated;

-- 管理者登録：Supabase Auth で管理者ユーザーを作成した後、
-- 下の YOUR_AUTH_USER_UUID をそのユーザーの UID に置き換えて実行。
-- insert into public.site_admins(user_id) values ('YOUR_AUTH_USER_UUID');
