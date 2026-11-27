-- SAKHYORA 0001: user profiles and roles (Phase 3), contact messages (Phase 2).
-- Run once in Supabase: SQL Editor -> New query -> paste this file -> Run.

-- ---------------------------------------------------------------
-- Roles. Everyone starts as a customer. Seller and admin are given
-- by the server (Phase 4 / an admin), never chosen by the user.
-- ---------------------------------------------------------------
create type public.user_role as enum ('customer', 'seller', 'admin');

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  role        public.user_role not null default 'customer',
  full_name   text not null default '' check (char_length(full_name) <= 80),
  phone       text check (phone ~ '^[6-9][0-9]{9}$'),
  city        text check (char_length(city) <= 60),
  pincode     text check (pincode ~ '^[1-9][0-9]{5}$'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- A person reads only their own profile; admins read all.
create policy "profile read own" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
-- A person edits only their own profile...
create policy "profile update own" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
-- ...and only these columns. role can never be changed from the app.
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (full_name, phone, city, pincode) on public.profiles to authenticated;

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- A new sign-up gets a customer profile, with the name and mobile from the form when valid.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_name text := left(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 80);
        v_phone text := new.raw_user_meta_data ->> 'phone';
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id, v_name, case when v_phone ~ '^[6-9][0-9]{9}$' then v_phone end)
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------
-- Contact Us messages. Anyone may send; only admins can read.
-- ---------------------------------------------------------------
create table public.contact_messages (
  id          bigint generated always as identity primary key,
  name        text not null check (char_length(name) between 2 and 80),
  email       text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 120),
  phone       text check (phone ~ '^[6-9][0-9]{9}$'),
  topic       text not null check (topic in ('customer', 'seller', 'rental', 'partnership', 'other')),
  message     text not null check (char_length(message) between 10 and 2000),
  user_id     uuid references auth.users (id) on delete set null,
  status      text not null default 'new' check (status in ('new', 'in_progress', 'closed')),
  created_at  timestamptz not null default now()
);
alter table public.contact_messages enable row level security;

create policy "contact read admin" on public.contact_messages for select to authenticated using (public.is_admin());

-- Sending goes through this function: it checks the input and limits flooding
-- (at most 5 messages per email address per hour).
create or replace function public.submit_contact(p_name text, p_email text, p_phone text, p_topic text, p_message text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.contact_messages
      where lower(email) = lower(trim(p_email)) and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many messages. Please try again in an hour.';
  end if;
  insert into public.contact_messages (name, email, phone, topic, message, user_id)
  values (trim(p_name), lower(trim(p_email)), nullif(trim(p_phone), ''), p_topic, trim(p_message), auth.uid());
end $$;

revoke all on public.contact_messages from anon, authenticated;
grant select on public.contact_messages to authenticated;
revoke all on function public.submit_contact(text, text, text, text, text) from public;
grant execute on function public.submit_contact(text, text, text, text, text) to anon, authenticated;
