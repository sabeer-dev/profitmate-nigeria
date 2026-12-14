-- Business Record — simplified personal income/expense records
-- This migration is additive: existing tables and data are preserved.
-- The app now uses one table, business_records, owned directly by the user.

begin;

create table if not exists public.business_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  record_type text not null,
  amount numeric(14, 2) not null,
  record_date date not null default current_date,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint business_records_title_check
    check (char_length(btrim(title)) between 1 and 160),
  constraint business_records_type_check
    check (record_type in ('income', 'expense')),
  constraint business_records_amount_check
    check (amount > 0 and amount <= 1000000000000),
  constraint business_records_description_check
    check (description is null or char_length(description) <= 1000)
);

create index if not exists business_records_user_date_idx
  on public.business_records (user_id, record_date desc, created_at desc);

create or replace function public.touch_business_record_updated_at()
returns trigger
language plpgsql
set search_path to 'public', 'pg_temp'
as $function$
begin
  new.updated_at := now();
  return new;
end;
$function$;

drop trigger if exists business_records_touch_updated_at
  on public.business_records;
create trigger business_records_touch_updated_at
  before update on public.business_records
  for each row execute function public.touch_business_record_updated_at();

alter table public.business_records enable row level security;

drop policy if exists business_records_select on public.business_records;
drop policy if exists business_records_insert on public.business_records;
drop policy if exists business_records_update on public.business_records;
drop policy if exists business_records_delete on public.business_records;

create policy business_records_select
  on public.business_records for select
  to authenticated
  using (user_id = auth.uid());

create policy business_records_insert
  on public.business_records for insert
  to authenticated
  with check (user_id = auth.uid());

create policy business_records_update
  on public.business_records for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy business_records_delete
  on public.business_records for delete
  to authenticated
  using (user_id = auth.uid());

grant select, insert, update, delete
  on public.business_records
  to authenticated;

-- New accounts are always ordinary users. There is no admin bootstrap.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
begin
  insert into public.profiles (id, full_name, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    new.phone,
    'user'
  )
  on conflict (id) do nothing;

  return new;
end;
$function$;

-- Profiles are private to the signed-in user.
drop policy if exists profiles_select on public.profiles;
drop policy if exists profiles_insert on public.profiles;
drop policy if exists profiles_update on public.profiles;
drop policy if exists profiles_delete on public.profiles;

create policy profiles_select
  on public.profiles for select
  to authenticated
  using (id = auth.uid());

create policy profiles_insert
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid());

create policy profiles_update
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- The service role still needs access for server-only maintenance scripts.
grant select, insert, update, delete
  on public.business_records
  to service_role;

commit;
