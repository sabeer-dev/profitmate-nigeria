-- Business Record — team profile visibility and platform admin statistics
-- Applied after the initial schema. Safe to re-run.

begin;

-- Allow people who share a business workspace to see each other's basic profile
-- (name and phone), so team lists can display names without exposing unrelated
-- accounts.
create or replace function public.shares_business_with(target_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.business_members me
    join public.business_members them
      on them.business_id = me.business_id
    where me.user_id = auth.uid()
      and them.user_id = target_user
  );
$$;

revoke all on function public.shares_business_with(uuid) from public;
revoke all on function public.shares_business_with(uuid) from anon;
grant execute on function public.shares_business_with(uuid) to authenticated;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated
  using (
    id = auth.uid()
    or public.is_admin()
    or public.shares_business_with(id)
  );

-- Aggregate platform statistics for the protected admin page.
-- Only the service role may execute it; the page checks admin access first.
create or replace function public.get_admin_stats()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'users', (select count(*) from auth.users),
    'businesses', (select count(*) from public.businesses),
    'products', (select count(*) from public.products),
    'purchases', (select count(*) from public.purchases),
    'sales', (select count(*) from public.sales),
    'revenue', (
      select coalesce(sum(total_revenue), 0)
      from public.sales
      where status = 'completed'
    ),
    'net_profit', (
      select coalesce(sum(net_profit), 0)
      from public.sales
      where status = 'completed'
    ),
    'expenses', (select count(*) from public.expenses),
    'expense_total', (
      select coalesce(sum(amount), 0)
      from public.expenses
    )
  );
$$;

revoke all on function public.get_admin_stats() from public;
revoke all on function public.get_admin_stats() from anon;
revoke all on function public.get_admin_stats() from authenticated;
grant execute on function public.get_admin_stats() to service_role;

commit;
