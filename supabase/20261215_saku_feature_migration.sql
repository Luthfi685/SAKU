-- Saku: budget per kategori dan penyesuaian saldo
begin;

create table if not exists public.saku_category_budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  month_start date not null check (extract(day from month_start)=1),
  category text not null check (length(trim(category)) between 1 and 60),
  amount bigint not null check (amount >= 0 and amount <= 999999999999),
  created_at timestamptz not null default now(),
  unique (user_id,month_start,category)
);
create index if not exists saku_category_budgets_owner_month
  on public.saku_category_budgets (user_id,month_start);

alter table public.saku_transactions
  add column if not exists adjustment_delta bigint,
  add column if not exists deduction_key text;

alter table public.saku_transactions
  drop constraint if exists saku_transactions_kind_check,
  add constraint saku_transactions_kind_check
  check (kind in ('expense','income','transfer','adjustment'));

alter table public.saku_transactions
  drop constraint if exists saku_transactions_check,
  add constraint saku_transactions_check
  check ((kind='transfer' and destination_id is not null and destination_id<>wallet_id)
      or (kind='adjustment' and destination_id is null)
      or (kind in ('expense','income') and destination_id is null and fee=0));

alter table public.saku_transactions
  drop constraint if exists saku_transactions_amount_check,
  add constraint saku_transactions_amount_check
  check (amount between 0 and 999999999999);

alter table public.saku_transactions
  drop constraint if exists saku_transactions_adjustment_check,
  add constraint saku_transactions_adjustment_check
  check ((kind='adjustment' and adjustment_delta is not null and amount=abs(adjustment_delta))
      or (kind<>='adjustment' and adjustment_delta is null));
create unique index if not exists saku_transactions_deduction_key
  on public.saku_transactions (user_id,deduction_key)
  where deduction_key is not null;

alter table public.saku_category_budgets enable row level security;
revoke all on table public.saku_category_budgets from public, anon, authenticated;
grant select, insert, update, delete on table public.saku_category_budgets to authenticated;
drop policy if exists saku_category_budgets_private on public.saku_category_budgets;
create policy saku_category_budgets_private on public.saku_category_budgets
  for all to authenticated
  using (user_id=(select auth.uid()))
  with check (user_id=(select auth.uid()));

alter table public.saku_transactions enable row level security;

commit;
