-- Business Record upgrade: add optional fields for richer transaction records.
-- Additive only; existing data is preserved.

begin;

alter table public.business_records
  add column if not exists category text,
  add column if not exists payment_method text,
  add column if not exists notes text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'business_records_category_check'
  ) then
    alter table public.business_records
      add constraint business_records_category_check
      check (category is null or char_length(category) <= 60);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'business_records_payment_method_check'
  ) then
    alter table public.business_records
      add constraint business_records_payment_method_check
      check (payment_method is null or char_length(payment_method) <= 40);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'business_records_notes_check'
  ) then
    alter table public.business_records
      add constraint business_records_notes_check
      check (notes is null or char_length(notes) <= 1000);
  end if;
end $$;

create index if not exists business_records_user_type_date_idx
  on public.business_records (user_id, record_type, record_date desc);

commit;
