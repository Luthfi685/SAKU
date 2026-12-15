-- Saku · Skema awal untuk proyek Supabase baru
-- Nominal dalam rupiah penuh. Saldo dihitung dari saldo awal dan transaksi.
begin;

create table if not exists public.saku_wallets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 60),
  kind text not null check (kind in ('Bank','E-wallet','Tunai')),
  opening_balance bigint not null default 0 check (opening_balance between 0 and 999999999999),
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id,id)
);
create unique index if not exists saku_wallet_name
  on public.saku_wallets (user_id,lower(trim(name))) where not archived;

create table if not exists public.saku_budgets (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  month_start date not null check (extract(day from month_start)=1),
  amount bigint not null check (amount between 1 and 999999999999),
  primary key (user_id,month_start)
);

create table if not exists public.saku_category_budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  month_start date not null check (extract(day from month_start)=1),
  category text not null check (length(trim(category)) between 1 and 60),
  amount bigint not null check (amount between 0 and 999999999999),
  created_at timestamptz not null default now(),
  unique (user_id,month_start,category)
);
create index if not exists saku_category_budgets_owner_month
  on public.saku_category_budgets (user_id,month_start);

create table if not exists public.saku_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  target bigint not null check (target between 1 and 999999999999),
  saved bigint not null default 0 check (saved between 0 and target),
  created_at timestamptz not null default now()
);
create index if not exists saku_goals_owner on public.saku_goals (user_id);

create table if not exists public.saku_bills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  amount bigint not null check (amount between 1 and 999999999999),
  due_day smallint not null check (due_day between 1 and 31),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (user_id,id)
);

create table if not exists public.saku_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  wallet_id uuid not null,
  destination_id uuid,
  kind text not null check (kind in ('expense','income','transfer','adjustment')),
  amount bigint not null check (amount between 0 and 999999999999),
  fee bigint not null default 0 check (fee between 0 and 999999999999),
  category text not null check (length(trim(category)) between 1 and 60),
  note text not null default '' check (length(note)<=500),
  occurred_on date not null,
  bill_id uuid,
  bill_month date,
  adjustment_delta bigint,
  deduction_key text,
  created_at timestamptz not null default now(),
  foreign key (user_id,wallet_id) references public.saku_wallets(user_id,id),
  foreign key (user_id,destination_id) references public.saku_wallets(user_id,id),
  foreign key (user_id,bill_id) references public.saku_bills(user_id,id),
  check ((kind='transfer' and destination_id is not null and destination_id<>wallet_id)
      or (kind='adjustment' and destination_id is null)
      or (kind in ('expense','income') and destination_id is null and fee=0)),
  check ((kind='adjustment' and adjustment_delta is not null and amount=abs(adjustment_delta))
      or (kind<> 'adjustment' and adjustment_delta is null)),
  check ((bill_id is null and bill_month is null)
      or (bill_id is not null and bill_month is not null and kind='expense'
          and extract(day from bill_month)=1)),
  unique (user_id,bill_id,bill_month)
);
create index if not exists saku_tx_dates on public.saku_transactions (user_id,occurred_on desc);
create unique index if not exists saku_transactions_deduction_key
  on public.saku_transactions (user_id,deduction_key)
  where deduction_key is not null;

-- Setiap pengguna hanya boleh membaca dan mengubah baris miliknya.
do $saku$
declare tbl text;
begin
  foreach tbl in array array['saku_wallets','saku_budgets','saku_category_budgets','saku_goals','saku_bills','saku_transactions']
  loop
    execute format('alter table public.%I enable row level security',tbl);
    execute format('revoke all on table public.%I from public, anon, authenticated',tbl);
    execute format('grant select, insert, update, delete on table public.%I to authenticated',tbl);
    if not exists (select 1 from pg_policies where schemaname='public' and tablename=tbl and policyname='saku_private') then
      execute format('create policy saku_private on public.%I for all to authenticated
        using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()))',tbl);
    end if;
  end loop;
end
$saku$;
commit;

select tablename as tabel, rowsecurity as rls
from pg_tables where schemaname='public' and tablename in
('saku_wallets','saku_budgets','saku_category_budgets','saku_goals','saku_bills','saku_transactions')
order by tablename;
