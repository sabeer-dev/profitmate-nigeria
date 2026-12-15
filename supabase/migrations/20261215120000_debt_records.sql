-- ProfitMate Nigeria: debt money in / money out tracking.
-- Additive only. Income, expenses, categories and existing records stay intact.

begin;

-- Categories can now cover debt directions too.
alter table public.business_categories
  drop constraint if exists business_categories_type_check;

alter table public.business_categories
  add constraint business_categories_type_check
  check (type in ('income', 'expense', 'debt_in', 'debt_out'));

-- One table for both directions: debt_in (owed to you) and debt_out (you owe).
create table if not exists public.debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  direction text not null check (direction in ('debt_in', 'debt_out')),
  description text not null check (char_length(btrim(description)) between 1 and 160),
  amount numeric(14, 2) not null check (amount > 0 and amount <= 1000000000000),
  category text not null check (char_length(btrim(category)) between 1 and 60),
  person_name text check (person_name is null or char_length(person_name) <= 120),
  transaction_date date not null default current_date,
  payment_method text check (payment_method is null or char_length(payment_method) <= 40),
  status text not null default 'pending' check (status in ('pending', 'settled')),
  notes text check (notes is null or char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists debts_user_date_idx
  on public.debts (user_id, transaction_date desc, created_at desc);
create index if not exists debts_user_direction_idx
  on public.debts (user_id, direction, status);

drop trigger if exists debts_touch_updated_at on public.debts;
create trigger debts_touch_updated_at
  before update on public.debts
  for each row execute function public.touch_business_record_updated_at();

alter table public.debts enable row level security;

drop policy if exists debts_select on public.debts;
drop policy if exists debts_insert on public.debts;
drop policy if exists debts_update on public.debts;
drop policy if exists debts_delete on public.debts;

create policy debts_select on public.debts for select to authenticated
  using (user_id = auth.uid());
create policy debts_insert on public.debts for insert to authenticated
  with check (user_id = auth.uid());
create policy debts_update on public.debts for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy debts_delete on public.debts for delete to authenticated
  using (user_id = auth.uid());

grant select, insert, update, delete on public.debts to authenticated;
grant select, insert, update, delete on public.debts to service_role;

-- Default debt categories for existing and new accounts.
insert into public.business_categories (user_id, type, name)
select u.id, c.type, c.name
from auth.users u
cross join (values
  ('debt_in', 'Loan received'),
  ('debt_in', 'Repayment received'),
  ('debt_in', 'Customer debt'),
  ('debt_in', 'Other debt in'),
  ('debt_out', 'Loan to pay'),
  ('debt_out', 'Supplier credit'),
  ('debt_out', 'Repayment made'),
  ('debt_out', 'Other debt out')
) as c(type, name)
on conflict (user_id, type, name) do nothing;

create or replace function public.seed_debt_categories()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
begin
  insert into public.business_categories (user_id, type, name)
  select new.id, c.type, c.name
  from (values
    ('debt_in', 'Loan received'),
    ('debt_in', 'Repayment received'),
    ('debt_in', 'Customer debt'),
    ('debt_in', 'Other debt in'),
    ('debt_out', 'Loan to pay'),
    ('debt_out', 'Supplier credit'),
    ('debt_out', 'Repayment made'),
    ('debt_out', 'Other debt out')
  ) as c(type, name)
  on conflict (user_id, type, name) do nothing;
  return new;
end;
$function$;

drop trigger if exists seed_debt_categories_on_user on auth.users;
create trigger seed_debt_categories_on_user
  after insert on auth.users
  for each row execute function public.seed_debt_categories();

-- Keep the single read model used by the app; RLS still applies.
drop view if exists public.financial_records;

create view public.financial_records
with (security_invoker = true)
as
select
  id, user_id, description as title, 'income'::text as record_type, amount,
  transaction_date as record_date, category, payment_method, notes,
  notes as description, null::text as status, null::text as person_name,
  created_at, updated_at
from public.income
union all
select
  id, user_id, description as title, 'expense'::text as record_type, amount,
  expense_date as record_date, category, payment_method, notes,
  notes as description, null::text as status, null::text as person_name,
  created_at, updated_at
from public.expenses
union all
select
  id, user_id, description as title, direction as record_type, amount,
  transaction_date as record_date, category, payment_method, notes,
  notes as description, status, person_name, created_at, updated_at
from public.debts;

grant select on public.financial_records to authenticated;
grant select on public.financial_records to service_role;

commit;
