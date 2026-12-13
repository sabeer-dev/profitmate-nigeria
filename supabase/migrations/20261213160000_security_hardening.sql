-- Business Record — security hardening
-- 1. Prevent self-service creation of administrator profiles.
-- 2. Prevent managers from promoting themselves or others to business owner.
-- 3. Force sales, purchases and stock movements through audited RPCs.

begin;

-- ---------------------------------------------------------------------------
-- Profile role guard: also covers INSERT, not only UPDATE.
-- The auth trigger runs with auth.uid() = null and may bootstrap the first
-- administrator. A normal signed-in user can only create a normal profile.
-- ---------------------------------------------------------------------------
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then
      if new.role is distinct from 'user' then
        raise exception 'Only administrators can create administrator profiles';
      end if;
    elsif tg_op = 'UPDATE' then
      if new.role is distinct from old.role then
        raise exception 'Only administrators can change account roles';
      end if;
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_role on public.profiles;
create trigger protect_profile_role
  before insert or update or delete on public.profiles
  for each row execute function public.protect_profile_role();

-- ---------------------------------------------------------------------------
-- Business membership owner guard.
-- Owners and platform admins may manage owners; managers may manage
-- non-owner members only. This prevents a manager from escalating to owner.
-- ---------------------------------------------------------------------------
create or replace function public.protect_business_member_role()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor uuid := auth.uid();
  v_actor_is_owner boolean := false;
  v_business_id uuid;
begin
  -- Service-role and database maintenance operations are trusted.
  if v_actor is null or public.is_admin() then
    if tg_op = 'DELETE' then
      return old;
    end if;
    return new;
  end if;

  if tg_op = 'DELETE' then
    v_business_id := old.business_id;
  else
    v_business_id := new.business_id;
  end if;

  select exists (
    select 1
    from public.business_members bm
    where bm.business_id = v_business_id
      and bm.user_id = v_actor
      and bm.role = 'owner'
  ) into v_actor_is_owner;

  if tg_op = 'INSERT' then
    if new.role = 'owner' and not v_actor_is_owner then
      raise exception 'Only an owner can add another owner';
    end if;
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if new.role is distinct from old.role
       and (new.role = 'owner' or old.role = 'owner')
       and not v_actor_is_owner then
      raise exception 'Only an owner can change owner access';
    end if;
    return new;
  end if;

  if tg_op = 'DELETE' then
    if old.role = 'owner' and not v_actor_is_owner then
      raise exception 'Only an owner can remove another owner';
    end if;
    return old;
  end if;

  return coalesce(new, old);
end;
$$;

drop trigger if exists protect_business_member_role on public.business_members;
create trigger protect_business_member_role
  before insert or update or delete on public.business_members
  for each row execute function public.protect_business_member_role();

-- ---------------------------------------------------------------------------
-- Transaction tables must be changed through the audited RPCs.
-- SELECT remains available to authenticated members through RLS.
-- The RPCs are SECURITY DEFINER, so they keep working after these revokes.
-- ---------------------------------------------------------------------------
revoke insert, update, delete on public.sales from authenticated;
revoke insert, update, delete on public.sale_items from authenticated;
revoke insert, update, delete on public.purchases from authenticated;
revoke insert, update, delete on public.purchase_items from authenticated;
revoke insert, update, delete on public.inventory_movements from authenticated;
revoke insert, update, delete on public.audit_logs from authenticated;

commit;
