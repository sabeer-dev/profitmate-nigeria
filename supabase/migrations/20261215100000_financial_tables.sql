-- ProfitMate Nigeria: user-owned income, expenses and business categories.
-- Additive migration: existing tables and records are preserved. Existing
-- business_records rows are copied into the new tables so no history is lost.

begin;

-- ---------------------------------------------------------------------------
-- Categories
-- ---------------------------------------------------------------------------
create table if not exists public.business_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  created_at timestamptz not null default now(),
  constraint business_categories_unique_name unique (user_id, type, name)
);

create index if not exists business_categories_user_type_idx
  on public.business_categories (user_id, type, name);

-- ---------------------------------------------------------------------------
-- Income
-- ---------------------------------------------------------------------------
create table if not exists public.income (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  description text not null check (char_length(btrim(description)) between 1 and 160),
  amount numeric(14, 2) not null check (amount > 0 and amount <= 1000000000000),
  category text not null check (char_length(btrim(category)) between 1 and 60),
  transaction_date date not null default current_date,
  payment_method text check (payment_method is null or char_length(payment_method) <= 40),
  notes text check (notes is null or char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists income_user_date_idx
  on public.income (user_id, transaction_date desc, created_at desc);

-- ---------------------------------------------------------------------------
-- Expenses (reuse the existing table; do not delete any previous rows)
-- ---------------------------------------------------------------------------
alter table public.expenses
  add column if not exists user_id uuid references auth.users (id) on delete cascade,
  add column if not exists notes text,
  add column if not exists payment_method text;

alter table public.expenses alter column business_id drop not null;

update public.expenses
  set user_id = created_by
  where user_id is null and created_by is not null;

do $$
begin
  if not exists (select 1 from public.expenses where user_id is null) then
    alter table public.expenses alter column user_id set not null;
  end if;
end $$;

create index if not exists expenses_user_date_idx
  on public.expenses (user_id, expense_date desc, created_at desc);

-- ---------------------------------------------------------------------------
-- Keep updated_at accurate on both tables
-- ---------------------------------------------------------------------------
drop trigger if exists income_touch_updated_at on public.income;
create trigger income_touch_updated_at
  before update on public.income
  for each row execute function public.touch_business_record_updated_at();

drop trigger if exists expenses_touch_updated_at on public.expenses;
create trigger expenses_touch_updated_at
  before update on public.expenses
  for each row execute function public.touch_business_record_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security: a user can only ever see and change their own records
-- ---------------------------------------------------------------------------
alter table public.business_categories enable row level security;
alter table public.income enable row level security;
alter table public.expenses enable row level security;

drop policy if exists business_categories_select on public.business_categories;
drop policy if exists business_categories_insert on public.business_categories;
drop policy if exists business_categories_update on public.business_categories;
drop policy if exists business_categories_delete on public.business_categories;

create policy business_categories_select
  on public.business_categories for select to authenticated
  using (user_id = auth.uid());
create policy business_categories_insert
  on public.business_categories for insert to authenticated
  with check (user_id = auth.uid());
create policy business_categories_update
  on public.business_categories for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy business_categories_delete
  on public.business_categories for delete to authenticated
  using (user_id = auth.uid());

drop policy if exists income_select on public.income;
drop policy if exists income_insert on public.income;
drop policy if exists income_update on public.income;
drop policy if exists income_delete on public.income;

create policy income_select
  on public.income for select to authenticated
  using (user_id = auth.uid());
create policy income_insert
  on public.income for insert to authenticated
  with check (user_id = auth.uid());
create policy income_update
  on public.income for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy income_delete
  on public.income for delete to authenticated
  using (user_id = auth.uid());

drop policy if exists expenses_select on public.expenses;
drop policy if exists expenses_insert on public.expenses;
drop policy if exists expenses_update on public.expenses;
drop policy if exists expenses_delete on public.expenses;

create policy expenses_select
  on public.expenses for select to authenticated
  using (user_id = auth.uid());
create policy expenses_insert
  on public.expenses for insert to authenticated
  with check (user_id = auth.uid());
create policy expenses_update
  on public.expenses for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy expenses_delete
  on public.expenses for delete to authenticated
  using (user_id = auth.uid());

grant select, insert, update, delete
  on public.business_categories, public.income, public.expenses
  to authenticated;
grant select, insert, update, delete
  on public.business_categories, public.income, public.expenses
  to service_role;

-- ---------------------------------------------------------------------------
-- Default categories for every account (existing and new)
-- ---------------------------------------------------------------------------
insert into public.business_categories (user_id, type, name)
select u.id, c.type, c.name
from auth.users u
cross join (values
  ('income', 'Sales'),
  ('income', 'Service'),
  ('income', 'Delivery'),
  ('income', 'Commission'),
  ('income', 'Refund received'),
  ('income', 'Other income'),
  ('expense', 'Goods purchase'),
  ('expense', 'Rent'),
  ('expense', 'Transport'),
  ('expense', 'Utilities'),
  ('expense', 'Salary'),
  ('expense', 'Marketing'),
  ('expense', 'Maintenance'),
  ('expense', 'Supplies'),
  ('expense', 'Other expense')
) as c(type, name)
on conflict (user_id, type, name) do nothing;

update public.business_categories
  set name = 'Goods purchase'
  where type = 'expense' and name = 'Stock purchase';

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

  insert into public.business_categories (user_id, type, name)
  select new.id, c.type, c.name
  from (values
    ('income', 'Sales'),
    ('income', 'Service'),
    ('income', 'Delivery'),
    ('income', 'Commission'),
    ('income', 'Refund received'),
    ('income', 'Other income'),
    ('expense', 'Goods purchase'),
    ('expense', 'Rent'),
    ('expense', 'Transport'),
    ('expense', 'Utilities'),
    ('expense', 'Salary'),
    ('expense', 'Marketing'),
    ('expense', 'Maintenance'),
    ('expense', 'Supplies'),
    ('expense', 'Other expense')
  ) as c(type, name)
  on conflict (user_id, type, name) do nothing;

  return new;
end;
$function$;

-- ---------------------------------------------------------------------------
-- Copy existing business_records into the new tables (keeps old rows intact)
-- ---------------------------------------------------------------------------
insert into public.income (
  id, user_id, description, amount, category, transaction_date,
  payment_method, notes, created_at, updated_at
)
select
  id,
  user_id,
  title,
  amount,
  left(coalesce(category, 'Other income'), 60),
  record_date,
  payment_method,
  coalesce(notes, description),
  created_at,
  updated_at
from public.business_records
where record_type = 'income'
on conflict (id) do nothing;

insert into public.expenses (
  id, business_id, category, description, amount, expense_date,
  created_by, user_id, payment_method, notes, created_at, updated_at
)
select
  id,
  null,
  left(coalesce(category, 'Other expense'), 60),
  title,
  amount,
  record_date,
  user_id,
  user_id,
  payment_method,
  coalesce(notes, description),
  created_at,
  updated_at
from public.business_records
where record_type = 'expense'
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- One read model for the app. security_invoker keeps RLS enforcement on the
-- two underlying tables, so a user can never read another user's records.
-- ---------------------------------------------------------------------------
create or replace view public.financial_records
with (security_invoker = true)
as
select
  id,
  user_id,
  description as title,
  'income'::text as record_type,
  amount,
  transaction_date as record_date,
  category,
  payment_method,
  notes,
  notes as description,
  created_at,
  updated_at
from public.income
union all
select
  id,
  user_id,
  description as title,
  'expense'::text as record_type,
  amount,
  expense_date as record_date,
  category,
  payment_method,
  notes,
  notes as description,
  created_at,
  updated_at
from public.expenses;

grant select on public.financial_records to authenticated;
grant select on public.financial_records to service_role;

commit;
