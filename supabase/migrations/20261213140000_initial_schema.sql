-- Business Record — initial cloud schema
-- Run inside a single transaction so a failure cannot leave a half-built schema.

begin;

-- ---------------------------------------------------------------------------
-- Extensions and types
-- ---------------------------------------------------------------------------
create extension if not exists pgcrypto;

do $$
begin
  create type public.app_role as enum ('user', 'admin');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.business_role as enum ('owner', 'manager', 'staff');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.payment_method as enum ('cash', 'transfer', 'pos', 'credit', 'other');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.sale_status as enum ('completed', 'refunded', 'cancelled');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.purchase_status as enum ('pending', 'received', 'cancelled');
exception when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  phone text,
  role public.app_role not null default 'user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete restrict,
  name text not null check (char_length(trim(name)) between 1 and 120),
  phone text,
  email text,
  address text,
  logo_url text,
  currency char(3) not null default 'NGN',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.business_members (
  business_id uuid not null references public.businesses (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.business_role not null default 'owner',
  created_at timestamptz not null default now(),
  primary key (business_id, user_id)
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 160),
  sku text,
  category text,
  unit text not null default 'pcs',
  buying_price numeric(14, 2) not null default 0 check (buying_price >= 0),
  selling_price numeric(14, 2) not null default 0 check (selling_price >= 0),
  stock_quantity numeric(14, 3) not null default 0 check (stock_quantity >= 0),
  reorder_level numeric(14, 3) not null default 0 check (reorder_level >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.purchases (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  supplier_name text,
  reference text,
  purchase_date date not null default current_date,
  total_cost numeric(14, 2) not null default 0 check (total_cost >= 0),
  status public.purchase_status not null default 'received',
  notes text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.purchase_items (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null references public.purchases (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  product_name text not null,
  quantity numeric(14, 3) not null check (quantity > 0),
  unit_cost numeric(14, 2) not null check (unit_cost >= 0),
  line_total numeric(16, 4) generated always as (quantity * unit_cost) stored,
  created_at timestamptz not null default now()
);

create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  customer_name text,
  reference text,
  sale_date date not null default current_date,
  payment_method public.payment_method not null default 'cash',
  status public.sale_status not null default 'completed',
  total_revenue numeric(14, 2) not null default 0 check (total_revenue >= 0),
  total_cost numeric(14, 2) not null default 0 check (total_cost >= 0),
  additional_expenses numeric(14, 2) not null default 0 check (additional_expenses >= 0),
  net_profit numeric(14, 2) generated always as (total_revenue - total_cost - additional_expenses) stored,
  notes text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  product_name text not null,
  quantity numeric(14, 3) not null check (quantity > 0),
  unit_price numeric(14, 2) not null check (unit_price >= 0),
  unit_cost numeric(14, 2) not null default 0 check (unit_cost >= 0),
  line_revenue numeric(16, 4) generated always as (quantity * unit_price) stored,
  line_cost numeric(16, 4) generated always as (quantity * unit_cost) stored,
  created_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  category text not null default 'Other',
  description text not null check (char_length(trim(description)) between 1 and 200),
  amount numeric(14, 2) not null check (amount > 0),
  expense_date date not null default current_date,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  movement_type text not null check (movement_type in ('opening', 'purchase', 'sale', 'adjustment', 'return')),
  quantity numeric(14, 3) not null,
  reference_type text,
  reference_id uuid,
  notes text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references public.businesses (id) on delete set null,
  user_id uuid references auth.users (id) on delete set null,
  action text not null,
  entity_type text,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index if not exists businesses_owner_id_idx on public.businesses (owner_id);
create index if not exists business_members_user_id_idx on public.business_members (user_id);
create index if not exists products_business_active_idx on public.products (business_id, is_active);
create unique index if not exists products_business_sku_unique_idx
  on public.products (business_id, lower(sku))
  where sku is not null;
create index if not exists purchases_business_date_idx on public.purchases (business_id, purchase_date desc);
create index if not exists purchase_items_purchase_id_idx on public.purchase_items (purchase_id);
create index if not exists sales_business_date_idx on public.sales (business_id, sale_date desc);
create index if not exists sale_items_sale_id_idx on public.sale_items (sale_id);
create index if not exists expenses_business_date_idx on public.expenses (business_id, expense_date desc);
create index if not exists inventory_movements_business_date_idx on public.inventory_movements (business_id, created_at desc);
create index if not exists inventory_movements_product_idx on public.inventory_movements (product_id);
create index if not exists audit_logs_business_date_idx on public.audit_logs (business_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Generic updated_at trigger
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array['profiles', 'businesses', 'products', 'purchases', 'sales', 'expenses']
  loop
    execute format('drop trigger if exists %I_set_updated_at on public.%I', t, t);
    execute format('create trigger %I_set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Role helpers (security definer avoids recursive RLS)
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.is_business_member(bid uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.business_members
    where business_id = bid and user_id = auth.uid()
  );
$$;

create or replace function public.can_manage_business(bid uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.is_admin() or exists (
    select 1 from public.business_members
    where business_id = bid
      and user_id = auth.uid()
      and role in ('owner', 'manager')
  );
$$;

-- ---------------------------------------------------------------------------
-- New auth user -> profile. The first account is bootstrapped as platform admin.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_role public.app_role := 'user';
begin
  if not exists (select 1 from public.profiles where role = 'admin') then
    v_role := 'admin';
  end if;

  insert into public.profiles (id, full_name, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    new.phone,
    v_role
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill any users that existed before this migration.
insert into public.profiles (id, full_name, phone)
select
  u.id,
  coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', ''),
  u.phone
from auth.users u
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Business creation -> owner membership
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_business()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.business_members (business_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict (business_id, user_id) do update set role = 'owner';

  return new;
end;
$$;

drop trigger if exists on_business_created on public.businesses;
create trigger on_business_created
  after insert on public.businesses
  for each row execute function public.handle_new_business();

-- ---------------------------------------------------------------------------
-- Profile role escalation guard
-- ---------------------------------------------------------------------------
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'Only administrators can change account roles';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_role on public.profiles;
create trigger protect_profile_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();

-- ---------------------------------------------------------------------------
-- Automatic line totals for direct writes (the RPCs also recompute them)
-- ---------------------------------------------------------------------------
create or replace function public.recalc_sale_totals(target_sale_id uuid)
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  update public.sales
  set
    total_revenue = coalesce((select round(sum(line_revenue), 2) from public.sale_items where sale_id = target_sale_id), 0),
    total_cost = coalesce((select round(sum(line_cost), 2) from public.sale_items where sale_id = target_sale_id), 0),
    updated_at = now()
  where id = target_sale_id;
$$;

create or replace function public.recalc_purchase_totals(target_purchase_id uuid)
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  update public.purchases
  set
    total_cost = coalesce((select round(sum(line_total), 2) from public.purchase_items where purchase_id = target_purchase_id), 0),
    updated_at = now()
  where id = target_purchase_id;
$$;

create or replace function public.sale_items_recalc_trigger()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'DELETE' then
    perform public.recalc_sale_totals(old.sale_id);
    return old;
  end if;
  perform public.recalc_sale_totals(new.sale_id);
  if tg_op = 'UPDATE' and old.sale_id is distinct from new.sale_id then
    perform public.recalc_sale_totals(old.sale_id);
  end if;
  return new;
end;
$$;

create or replace function public.purchase_items_recalc_trigger()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'DELETE' then
    perform public.recalc_purchase_totals(old.purchase_id);
    return old;
  end if;
  perform public.recalc_purchase_totals(new.purchase_id);
  if tg_op = 'UPDATE' and old.purchase_id is distinct from new.purchase_id then
    perform public.recalc_purchase_totals(old.purchase_id);
  end if;
  return new;
end;
$$;

drop trigger if exists sale_items_recalc on public.sale_items;
create trigger sale_items_recalc
  after insert or update or delete on public.sale_items
  for each row execute function public.sale_items_recalc_trigger();

drop trigger if exists purchase_items_recalc on public.purchase_items;
create trigger purchase_items_recalc
  after insert or update or delete on public.purchase_items
  for each row execute function public.purchase_items_recalc_trigger();

-- ---------------------------------------------------------------------------
-- Transaction RPC: create a sale, decrement stock, and record the movement.
-- ---------------------------------------------------------------------------
create or replace function public.create_sale(
  p_business_id uuid,
  p_customer_name text,
  p_sale_date date,
  p_payment_method text,
  p_additional_expenses numeric,
  p_notes text,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_sale_id uuid;
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty numeric;
  v_unit_price numeric;
  v_unit_cost numeric;
  v_revenue numeric := 0;
  v_cost numeric := 0;
  v_payment public.payment_method;
begin
  if v_user is null then
    raise exception 'Not authenticated';
  end if;

  if not (public.is_business_member(p_business_id) or public.is_admin()) then
    raise exception 'You do not have access to this business';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'At least one sale item is required';
  end if;

  v_payment := coalesce(nullif(trim(p_payment_method), ''), 'cash')::public.payment_method;

  insert into public.sales (
    business_id, customer_name, sale_date, payment_method, additional_expenses, notes, created_by
  ) values (
    p_business_id,
    nullif(trim(coalesce(p_customer_name, '')), ''),
    coalesce(p_sale_date, current_date),
    v_payment,
    greatest(coalesce(p_additional_expenses, 0), 0),
    nullif(trim(coalesce(p_notes, '')), ''),
    v_user
  )
  returning id into v_sale_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    if (v_item ->> 'product_id') is null then
      raise exception 'Each sale item must reference a product';
    end if;

    v_qty := (v_item ->> 'quantity')::numeric;
    v_unit_price := (v_item ->> 'unit_price')::numeric;

    if v_qty is null or v_qty <= 0 then
      raise exception 'Sale quantity must be greater than zero';
    end if;
    if v_unit_price is null or v_unit_price < 0 then
      raise exception 'Sale unit price must be zero or more';
    end if;

    select * into v_product
    from public.products
    where id = (v_item ->> 'product_id')::uuid
      and business_id = p_business_id
    for update;

    if not found then
      raise exception 'Product not found in this business';
    end if;

    if v_product.stock_quantity < v_qty then
      raise exception 'Not enough stock for %', v_product.name;
    end if;

    v_unit_cost := coalesce((v_item ->> 'unit_cost')::numeric, v_product.buying_price, 0);

    insert into public.sale_items (
      sale_id, product_id, product_name, quantity, unit_price, unit_cost
    ) values (
      v_sale_id, v_product.id, v_product.name, v_qty, v_unit_price, v_unit_cost
    );

    update public.products
    set stock_quantity = stock_quantity - v_qty,
        updated_at = now()
    where id = v_product.id;

    insert into public.inventory_movements (
      business_id, product_id, movement_type, quantity, reference_type, reference_id, created_by
    ) values (
      p_business_id, v_product.id, 'sale', -v_qty, 'sale', v_sale_id, v_user
    );

    v_revenue := v_revenue + (v_qty * v_unit_price);
    v_cost := v_cost + (v_qty * v_unit_cost);
  end loop;

  update public.sales
  set total_revenue = round(v_revenue, 2),
      total_cost = round(v_cost, 2),
      updated_at = now()
  where id = v_sale_id;

  insert into public.audit_logs (business_id, user_id, action, entity_type, entity_id, details)
  values (p_business_id, v_user, 'sale.created', 'sale', v_sale_id,
    jsonb_build_object('revenue', round(v_revenue, 2), 'cost', round(v_cost, 2)));

  return v_sale_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Transaction RPC: create a purchase, increment stock, and record the movement.
-- ---------------------------------------------------------------------------
create or replace function public.create_purchase(
  p_business_id uuid,
  p_supplier_name text,
  p_reference text,
  p_purchase_date date,
  p_notes text,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_purchase_id uuid;
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty numeric;
  v_unit_cost numeric;
  v_total numeric := 0;
begin
  if v_user is null then
    raise exception 'Not authenticated';
  end if;

  if not public.can_manage_business(p_business_id) then
    raise exception 'You do not have permission to record purchases';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'At least one purchase item is required';
  end if;

  insert into public.purchases (
    business_id, supplier_name, reference, purchase_date, notes, created_by
  ) values (
    p_business_id,
    nullif(trim(coalesce(p_supplier_name, '')), ''),
    nullif(trim(coalesce(p_reference, '')), ''),
    coalesce(p_purchase_date, current_date),
    nullif(trim(coalesce(p_notes, '')), ''),
    v_user
  )
  returning id into v_purchase_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    if (v_item ->> 'product_id') is null then
      raise exception 'Each purchase item must reference a product';
    end if;

    v_qty := (v_item ->> 'quantity')::numeric;
    v_unit_cost := (v_item ->> 'unit_cost')::numeric;

    if v_qty is null or v_qty <= 0 then
      raise exception 'Purchase quantity must be greater than zero';
    end if;
    if v_unit_cost is null or v_unit_cost < 0 then
      raise exception 'Purchase unit cost must be zero or more';
    end if;

    select * into v_product
    from public.products
    where id = (v_item ->> 'product_id')::uuid
      and business_id = p_business_id
    for update;

    if not found then
      raise exception 'Product not found in this business';
    end if;

    insert into public.purchase_items (
      purchase_id, product_id, product_name, quantity, unit_cost
    ) values (
      v_purchase_id, v_product.id, v_product.name, v_qty, v_unit_cost
    );

    update public.products
    set stock_quantity = stock_quantity + v_qty,
        buying_price = case when v_unit_cost > 0 then v_unit_cost else buying_price end,
        updated_at = now()
    where id = v_product.id;

    insert into public.inventory_movements (
      business_id, product_id, movement_type, quantity, reference_type, reference_id, created_by
    ) values (
      p_business_id, v_product.id, 'purchase', v_qty, 'purchase', v_purchase_id, v_user
    );

    v_total := v_total + (v_qty * v_unit_cost);
  end loop;

  update public.purchases
  set total_cost = round(v_total, 2),
      updated_at = now()
  where id = v_purchase_id;

  insert into public.audit_logs (business_id, user_id, action, entity_type, entity_id, details)
  values (p_business_id, v_user, 'purchase.created', 'purchase', v_purchase_id,
    jsonb_build_object('total_cost', round(v_total, 2)));

  return v_purchase_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Reverse stock when a sale or purchase is deleted.
-- ---------------------------------------------------------------------------
create or replace function public.delete_sale(p_sale_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_business_id uuid;
  v_item public.sale_items%rowtype;
begin
  if v_user is null then
    raise exception 'Not authenticated';
  end if;

  select business_id into v_business_id from public.sales where id = p_sale_id;
  if not found then
    raise exception 'Sale not found';
  end if;

  if not public.can_manage_business(v_business_id) then
    raise exception 'You do not have permission to delete sales';
  end if;

  for v_item in select * from public.sale_items where sale_id = p_sale_id loop
    if v_item.product_id is not null then
      update public.products
      set stock_quantity = stock_quantity + v_item.quantity,
          updated_at = now()
      where id = v_item.product_id;

      insert into public.inventory_movements (
        business_id, product_id, movement_type, quantity, reference_type, reference_id, notes, created_by
      ) values (
        v_business_id, v_item.product_id, 'return', v_item.quantity, 'sale_deleted', p_sale_id, 'Sale deleted', v_user
      );
    end if;
  end loop;

  delete from public.sales where id = p_sale_id;

  insert into public.audit_logs (business_id, user_id, action, entity_type, entity_id)
  values (v_business_id, v_user, 'sale.deleted', 'sale', p_sale_id);
end;
$$;

create or replace function public.delete_purchase(p_purchase_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_business_id uuid;
  v_item public.purchase_items%rowtype;
  v_stock numeric;
begin
  if v_user is null then
    raise exception 'Not authenticated';
  end if;

  select business_id into v_business_id from public.purchases where id = p_purchase_id;
  if not found then
    raise exception 'Purchase not found';
  end if;

  if not public.can_manage_business(v_business_id) then
    raise exception 'You do not have permission to delete purchases';
  end if;

  for v_item in select * from public.purchase_items where purchase_id = p_purchase_id loop
    if v_item.product_id is not null then
      select stock_quantity into v_stock from public.products where id = v_item.product_id for update;
      if v_stock is not null and v_stock < v_item.quantity then
        raise exception 'Cannot delete this purchase because the stock has already been sold';
      end if;

      update public.products
      set stock_quantity = stock_quantity - v_item.quantity,
          updated_at = now()
      where id = v_item.product_id;

      insert into public.inventory_movements (
        business_id, product_id, movement_type, quantity, reference_type, reference_id, notes, created_by
      ) values (
        v_business_id, v_item.product_id, 'adjustment', -v_item.quantity, 'purchase_deleted', p_purchase_id, 'Purchase deleted', v_user
      );
    end if;
  end loop;

  delete from public.purchases where id = p_purchase_id;

  insert into public.audit_logs (business_id, user_id, action, entity_type, entity_id)
  values (v_business_id, v_user, 'purchase.deleted', 'purchase', p_purchase_id);
end;
$$;

-- ---------------------------------------------------------------------------
-- Manual stock correction.
-- ---------------------------------------------------------------------------
create or replace function public.adjust_stock(
  p_product_id uuid,
  p_new_quantity numeric,
  p_notes text default null
)
returns numeric
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_product public.products%rowtype;
  v_diff numeric;
begin
  if v_user is null then
    raise exception 'Not authenticated';
  end if;

  if p_new_quantity is null or p_new_quantity < 0 then
    raise exception 'Stock quantity must be zero or more';
  end if;

  select * into v_product from public.products where id = p_product_id for update;
  if not found then
    raise exception 'Product not found';
  end if;

  if not public.can_manage_business(v_product.business_id) then
    raise exception 'You do not have permission to adjust stock';
  end if;

  v_diff := p_new_quantity - v_product.stock_quantity;

  update public.products
  set stock_quantity = p_new_quantity,
      updated_at = now()
  where id = p_product_id;

  if v_diff <> 0 then
    insert into public.inventory_movements (
      business_id, product_id, movement_type, quantity, reference_type, notes, created_by
    ) values (
      v_product.business_id, p_product_id, 'adjustment', v_diff, 'manual', nullif(trim(coalesce(p_notes, '')), ''), v_user
    );
  end if;

  insert into public.audit_logs (business_id, user_id, action, entity_type, entity_id, details)
  values (v_product.business_id, v_user, 'stock.adjusted', 'product', p_product_id,
    jsonb_build_object('from', v_product.stock_quantity, 'to', p_new_quantity));

  return p_new_quantity;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.business_members enable row level security;
alter table public.products enable row level security;
alter table public.purchases enable row level security;
alter table public.purchase_items enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.expenses enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.audit_logs enable row level security;

-- Profiles
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles
  for insert to authenticated
  with check (id = auth.uid() or public.is_admin());

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

drop policy if exists profiles_delete on public.profiles;
create policy profiles_delete on public.profiles
  for delete to authenticated
  using (public.is_admin());

-- Businesses
drop policy if exists businesses_select on public.businesses;
create policy businesses_select on public.businesses
  for select to authenticated
  using (public.is_business_member(id) or public.is_admin());

drop policy if exists businesses_insert on public.businesses;
create policy businesses_insert on public.businesses
  for insert to authenticated
  with check (owner_id = auth.uid());

drop policy if exists businesses_update on public.businesses;
create policy businesses_update on public.businesses
  for update to authenticated
  using (public.can_manage_business(id) or owner_id = auth.uid() or public.is_admin())
  with check (public.can_manage_business(id) or owner_id = auth.uid() or public.is_admin());

drop policy if exists businesses_delete on public.businesses;
create policy businesses_delete on public.businesses
  for delete to authenticated
  using (owner_id = auth.uid() or public.is_admin());

-- Business members
drop policy if exists business_members_select on public.business_members;
create policy business_members_select on public.business_members
  for select to authenticated
  using (public.is_business_member(business_id) or public.is_admin());

drop policy if exists business_members_insert on public.business_members;
create policy business_members_insert on public.business_members
  for insert to authenticated
  with check (public.can_manage_business(business_id));

drop policy if exists business_members_update on public.business_members;
create policy business_members_update on public.business_members
  for update to authenticated
  using (public.can_manage_business(business_id))
  with check (public.can_manage_business(business_id));

drop policy if exists business_members_delete on public.business_members;
create policy business_members_delete on public.business_members
  for delete to authenticated
  using (
    public.can_manage_business(business_id)
    and not (role = 'owner' and (select count(*) from public.business_members bm where bm.business_id = business_members.business_id and bm.role = 'owner') = 1)
  );

-- Products: all members can read; owners/managers can write.
drop policy if exists products_select on public.products;
create policy products_select on public.products
  for select to authenticated
  using (public.is_business_member(business_id) or public.is_admin());

drop policy if exists products_insert on public.products;
create policy products_insert on public.products
  for insert to authenticated
  with check (public.can_manage_business(business_id));

drop policy if exists products_update on public.products;
create policy products_update on public.products
  for update to authenticated
  using (public.can_manage_business(business_id))
  with check (public.can_manage_business(business_id));

drop policy if exists products_delete on public.products;
create policy products_delete on public.products
  for delete to authenticated
  using (public.can_manage_business(business_id));

-- Purchases
drop policy if exists purchases_select on public.purchases;
create policy purchases_select on public.purchases
  for select to authenticated
  using (public.is_business_member(business_id) or public.is_admin());

drop policy if exists purchases_insert on public.purchases;
create policy purchases_insert on public.purchases
  for insert to authenticated
  with check (public.can_manage_business(business_id));

drop policy if exists purchases_update on public.purchases;
create policy purchases_update on public.purchases
  for update to authenticated
  using (public.can_manage_business(business_id))
  with check (public.can_manage_business(business_id));

drop policy if exists purchases_delete on public.purchases;
create policy purchases_delete on public.purchases
  for delete to authenticated
  using (public.can_manage_business(business_id));

-- Purchase items
drop policy if exists purchase_items_select on public.purchase_items;
create policy purchase_items_select on public.purchase_items
  for select to authenticated
  using (
    exists (
      select 1 from public.purchases p
      where p.id = purchase_id
        and (public.is_business_member(p.business_id) or public.is_admin())
    )
  );

drop policy if exists purchase_items_insert on public.purchase_items;
create policy purchase_items_insert on public.purchase_items
  for insert to authenticated
  with check (
    exists (
      select 1 from public.purchases p
      where p.id = purchase_id and public.can_manage_business(p.business_id)
    )
  );

drop policy if exists purchase_items_update on public.purchase_items;
create policy purchase_items_update on public.purchase_items
  for update to authenticated
  using (
    exists (
      select 1 from public.purchases p
      where p.id = purchase_id and public.can_manage_business(p.business_id)
    )
  )
  with check (
    exists (
      select 1 from public.purchases p
      where p.id = purchase_id and public.can_manage_business(p.business_id)
    )
  );

drop policy if exists purchase_items_delete on public.purchase_items;
create policy purchase_items_delete on public.purchase_items
  for delete to authenticated
  using (
    exists (
      select 1 from public.purchases p
      where p.id = purchase_id and public.can_manage_business(p.business_id)
    )
  );

-- Sales
drop policy if exists sales_select on public.sales;
create policy sales_select on public.sales
  for select to authenticated
  using (public.is_business_member(business_id) or public.is_admin());

drop policy if exists sales_insert on public.sales;
create policy sales_insert on public.sales
  for insert to authenticated
  with check (public.is_business_member(business_id));

drop policy if exists sales_update on public.sales;
create policy sales_update on public.sales
  for update to authenticated
  using (public.can_manage_business(business_id))
  with check (public.can_manage_business(business_id));

drop policy if exists sales_delete on public.sales;
create policy sales_delete on public.sales
  for delete to authenticated
  using (public.can_manage_business(business_id));

-- Sale items
drop policy if exists sale_items_select on public.sale_items;
create policy sale_items_select on public.sale_items
  for select to authenticated
  using (
    exists (
      select 1 from public.sales s
      where s.id = sale_id
        and (public.is_business_member(s.business_id) or public.is_admin())
    )
  );

drop policy if exists sale_items_insert on public.sale_items;
create policy sale_items_insert on public.sale_items
  for insert to authenticated
  with check (
    exists (
      select 1 from public.sales s
      where s.id = sale_id and public.is_business_member(s.business_id)
    )
  );

drop policy if exists sale_items_update on public.sale_items;
create policy sale_items_update on public.sale_items
  for update to authenticated
  using (
    exists (
      select 1 from public.sales s
      where s.id = sale_id and public.can_manage_business(s.business_id)
    )
  )
  with check (
    exists (
      select 1 from public.sales s
      where s.id = sale_id and public.can_manage_business(s.business_id)
    )
  );

drop policy if exists sale_items_delete on public.sale_items;
create policy sale_items_delete on public.sale_items
  for delete to authenticated
  using (
    exists (
      select 1 from public.sales s
      where s.id = sale_id and public.can_manage_business(s.business_id)
    )
  );

-- Expenses
drop policy if exists expenses_select on public.expenses;
create policy expenses_select on public.expenses
  for select to authenticated
  using (public.is_business_member(business_id) or public.is_admin());

drop policy if exists expenses_insert on public.expenses;
create policy expenses_insert on public.expenses
  for insert to authenticated
  with check (public.is_business_member(business_id));

drop policy if exists expenses_update on public.expenses;
create policy expenses_update on public.expenses
  for update to authenticated
  using (public.can_manage_business(business_id) or created_by = auth.uid())
  with check (public.can_manage_business(business_id) or created_by = auth.uid());

drop policy if exists expenses_delete on public.expenses;
create policy expenses_delete on public.expenses
  for delete to authenticated
  using (public.can_manage_business(business_id) or created_by = auth.uid());

-- Inventory movements
drop policy if exists inventory_movements_select on public.inventory_movements;
create policy inventory_movements_select on public.inventory_movements
  for select to authenticated
  using (public.is_business_member(business_id) or public.is_admin());

drop policy if exists inventory_movements_insert on public.inventory_movements;
create policy inventory_movements_insert on public.inventory_movements
  for insert to authenticated
  with check (public.can_manage_business(business_id));

-- Audit logs are written by security-definer functions and visible to admins.
drop policy if exists audit_logs_select on public.audit_logs;
create policy audit_logs_select on public.audit_logs
  for select to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon;
revoke all on all functions in schema public from anon;
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

revoke all on function public.is_admin() from public;
revoke all on function public.is_business_member(uuid) from public;
revoke all on function public.can_manage_business(uuid) from public;
revoke all on function public.create_sale(uuid, text, date, text, numeric, text, jsonb) from public;
revoke all on function public.create_purchase(uuid, text, text, date, text, jsonb) from public;
revoke all on function public.delete_sale(uuid) from public;
revoke all on function public.delete_purchase(uuid) from public;
revoke all on function public.adjust_stock(uuid, numeric, text) from public;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_business_member(uuid) to authenticated;
grant execute on function public.can_manage_business(uuid) to authenticated;
grant execute on function public.create_sale(uuid, text, date, text, numeric, text, jsonb) to authenticated;
grant execute on function public.create_purchase(uuid, text, text, date, text, jsonb) to authenticated;
grant execute on function public.delete_sale(uuid) to authenticated;
grant execute on function public.delete_purchase(uuid) to authenticated;
grant execute on function public.adjust_stock(uuid, numeric, text) to authenticated;

commit;
