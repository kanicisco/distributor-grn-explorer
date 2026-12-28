-- Distributor GRN Explorer: Supabase setup
create extension if not exists pgcrypto;

create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null check (role in ('admin','distributor')),
  distributor_code text,
  created_at timestamptz not null default now(),
  constraint distributor_code_required check (role <> 'distributor' or distributor_code is not null)
);

create table if not exists public.grn_rows (
  id bigint generated always as identity primary key,
  report_month date not null,
  distributor_code text not null,
  distributor_name text not null,
  grn_date date not null,
  grn_document text not null,
  material_code text not null,
  product_name text not null,
  mt numeric(18,6) not null default 0,
  cs numeric(18,3) not null default 0,
  value_lkr numeric(18,2) not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists grn_rows_month_idx on public.grn_rows(report_month);
create index if not exists grn_rows_distributor_idx on public.grn_rows(distributor_code);
create index if not exists grn_rows_date_idx on public.grn_rows(grn_date);

create or replace function public.current_user_role()
returns text language sql stable security definer set search_path=public
as $$ select role from public.user_profiles where user_id=auth.uid() $$;

create or replace function public.current_distributor_code()
returns text language sql stable security definer set search_path=public
as $$ select distributor_code from public.user_profiles where user_id=auth.uid() $$;

alter table public.user_profiles enable row level security;
alter table public.grn_rows enable row level security;

drop policy if exists "Read own profile" on public.user_profiles;
create policy "Read own profile" on public.user_profiles for select to authenticated using (user_id=auth.uid());
drop policy if exists "Admin manages profiles" on public.user_profiles;
create policy "Admin manages profiles" on public.user_profiles for all to authenticated
using (public.current_user_role()='admin') with check (public.current_user_role()='admin');

drop policy if exists "Admin reads all GRN" on public.grn_rows;
create policy "Admin reads all GRN" on public.grn_rows for select to authenticated using (public.current_user_role()='admin');
drop policy if exists "Distributor reads assigned GRN" on public.grn_rows;
create policy "Distributor reads assigned GRN" on public.grn_rows for select to authenticated
using (distributor_code=public.current_distributor_code());
drop policy if exists "Admin can manage GRN" on public.grn_rows;
create policy "Admin can manage GRN" on public.grn_rows for all to authenticated
using (public.current_user_role()='admin') with check (public.current_user_role()='admin');

-- Atomic monthly replacement. Only an authenticated admin can call it.
create or replace function public.replace_grn_month(p_month date,p_rows jsonb)
returns integer language plpgsql security definer set search_path=public
as $$
declare inserted_count integer;
begin
  if auth.uid() is null or public.current_user_role() <> 'admin' then
    raise exception 'Admin access required';
  end if;
  if p_month is null or jsonb_typeof(p_rows) <> 'array' then
    raise exception 'Invalid month or row data';
  end if;
  delete from public.grn_rows where report_month=date_trunc('month',p_month)::date;
  insert into public.grn_rows(report_month,distributor_code,distributor_name,grn_date,grn_document,material_code,product_name,mt,cs,value_lkr)
  select date_trunc('month',p_month)::date, r.distributor_code,r.distributor_name,r.grn_date,r.grn_document,
         r.material_code,r.product_name,coalesce(r.mt,0),coalesce(r.cs,0),coalesce(r.value_lkr,0)
  from jsonb_to_recordset(p_rows) as r(
    distributor_code text, distributor_name text, grn_date date, grn_document text,
    material_code text, product_name text, mt numeric, cs numeric, value_lkr numeric
  );
  get diagnostics inserted_count=row_count;
  return inserted_count;
end $$;
revoke all on function public.replace_grn_month(date,jsonb) from public;
grant execute on function public.replace_grn_month(date,jsonb) to authenticated;

-- IMPORTANT: create Auth users in Supabase Authentication first, then insert their profile.
-- Example admin profile (replace UUID with the created auth.users id):
-- insert into public.user_profiles(user_id,full_name,role) values ('USER-UUID','Portal Admin','admin');
-- Example distributor profile:
-- insert into public.user_profiles(user_id,full_name,role,distributor_code)
-- values ('USER-UUID','Distributor Operator','distributor','7405306');
