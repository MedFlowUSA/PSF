-- Draft schema for the PSF Client Review app.
-- Review and apply only to a dedicated staging Supabase project first.
-- This file contains no client records or credentials.

create extension if not exists pgcrypto;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create type public.app_role as enum ('owner', 'admin', 'agent', 'read_only');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role public.app_role not null default 'agent',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  legacy_client_id text unique,
  full_name text not null,
  date_of_birth date,
  primary_phone text,
  alternate_phone text,
  primary_email text,
  mailing_address text,
  client_status text,
  source_label text,
  source_row_reference text,
  review_notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.policies (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  carrier text,
  policy_number text,
  product_name text,
  policy_type text,
  policy_status text,
  owner_name text,
  insured_name text,
  face_amount numeric(14,2),
  annual_premium numeric(12,2),
  premium_frequency text,
  issue_date date,
  effective_date date,
  term_conversion_ending date,
  end_of_level_period date,
  source_tab text,
  source_row_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (carrier, policy_number)
);

create table public.client_documents (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  policy_id uuid references public.policies(id) on delete set null,
  document_type text,
  file_name text not null,
  source_system text,
  source_folder text,
  external_url text,
  storage_bucket text,
  storage_path text,
  document_date date,
  created_at timestamptz not null default now(),
  constraint document_location_present check (
    external_url is not null or storage_path is not null
  )
);

create table public.policy_reviews (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  policy_id uuid references public.policies(id) on delete set null,
  reviewed_by uuid not null references public.profiles(id),
  reviewed_at timestamptz not null default now(),
  review_status text not null default 'in_progress',
  checklist jsonb not null default '{}'::jsonb,
  notes text,
  next_review_date date,
  created_at timestamptz not null default now()
);

create table public.follow_up_tasks (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  policy_id uuid references public.policies(id) on delete set null,
  title text not null,
  details text,
  due_at timestamptz,
  task_status text not null default 'open',
  assigned_to uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.import_batches (
  id uuid primary key default gen_random_uuid(),
  source_name text not null,
  source_type text not null,
  import_status text not null default 'staged',
  rows_seen integer not null default 0,
  rows_imported integer not null default 0,
  rows_needing_review integer not null default 0,
  started_by uuid references public.profiles(id) on delete set null,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

create index clients_name_idx on public.clients (full_name);
create index clients_email_idx on public.clients (primary_email);
create index policies_client_id_idx on public.policies (client_id);
create index policies_status_idx on public.policies (policy_status);
create index policies_conversion_date_idx on public.policies (term_conversion_ending);
create index tasks_due_status_idx on public.follow_up_tasks (task_status, due_at);
create index reviews_client_date_idx on public.policy_reviews (client_id, reviewed_at desc);

create or replace function private.has_active_profile()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.is_active = true
  );
$$;

create or replace function private.has_any_role(required_roles public.app_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.is_active = true
      and p.role = any(required_roles)
  );
$$;

revoke all on function private.has_active_profile() from public;
revoke all on function private.has_any_role(public.app_role[]) from public;
grant execute on function private.has_active_profile() to authenticated;
grant execute on function private.has_any_role(public.app_role[]) to authenticated;

alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.policies enable row level security;
alter table public.client_documents enable row level security;
alter table public.policy_reviews enable row level security;
alter table public.follow_up_tasks enable row level security;
alter table public.import_batches enable row level security;

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.clients to authenticated;
grant select, insert, update, delete on public.policies to authenticated;
grant select, insert, update, delete on public.client_documents to authenticated;
grant select, insert, update, delete on public.policy_reviews to authenticated;
grant select, insert, update, delete on public.follow_up_tasks to authenticated;
grant select, insert, update, delete on public.import_batches to authenticated;

create policy "profiles_read_self_or_admin"
  on public.profiles for select to authenticated
  using (id = auth.uid() or private.has_any_role(array['owner', 'admin']::public.app_role[]));

create policy "profiles_admin_manage"
  on public.profiles for all to authenticated
  using (private.has_any_role(array['owner', 'admin']::public.app_role[]))
  with check (private.has_any_role(array['owner', 'admin']::public.app_role[]));

create policy "clients_read_active_staff"
  on public.clients for select to authenticated
  using (private.has_active_profile());
create policy "clients_write_staff"
  on public.clients for insert to authenticated
  with check (private.has_any_role(array['owner', 'admin', 'agent']::public.app_role[]));
create policy "clients_update_staff"
  on public.clients for update to authenticated
  using (private.has_any_role(array['owner', 'admin', 'agent']::public.app_role[]))
  with check (private.has_any_role(array['owner', 'admin', 'agent']::public.app_role[]));
create policy "clients_delete_admin"
  on public.clients for delete to authenticated
  using (private.has_any_role(array['owner', 'admin']::public.app_role[]));

create policy "policies_read_active_staff"
  on public.policies for select to authenticated
  using (private.has_active_profile());
create policy "policies_write_staff"
  on public.policies for insert to authenticated
  with check (private.has_any_role(array['owner', 'admin', 'agent']::public.app_role[]));
create policy "policies_update_staff"
  on public.policies for update to authenticated
  using (private.has_any_role(array['owner', 'admin', 'agent']::public.app_role[]))
  with check (private.has_any_role(array['owner', 'admin', 'agent']::public.app_role[]));
create policy "policies_delete_admin"
  on public.policies for delete to authenticated
  using (private.has_any_role(array['owner', 'admin']::public.app_role[]));

create policy "documents_read_active_staff"
  on public.client_documents for select to authenticated
  using (private.has_active_profile());
create policy "documents_write_staff"
  on public.client_documents for insert to authenticated
  with check (private.has_any_role(array['owner', 'admin', 'agent']::public.app_role[]));
create policy "documents_update_staff"
  on public.client_documents for update to authenticated
  using (private.has_any_role(array['owner', 'admin', 'agent']::public.app_role[]))
  with check (private.has_any_role(array['owner', 'admin', 'agent']::public.app_role[]));
create policy "documents_delete_admin"
  on public.client_documents for delete to authenticated
  using (private.has_any_role(array['owner', 'admin']::public.app_role[]));

create policy "reviews_read_active_staff"
  on public.policy_reviews for select to authenticated
  using (private.has_active_profile());
create policy "reviews_write_staff"
  on public.policy_reviews for insert to authenticated
  with check (private.has_any_role(array['owner', 'admin', 'agent']::public.app_role[]));
create policy "reviews_update_staff"
  on public.policy_reviews for update to authenticated
  using (private.has_any_role(array['owner', 'admin', 'agent']::public.app_role[]))
  with check (private.has_any_role(array['owner', 'admin', 'agent']::public.app_role[]));
create policy "reviews_delete_admin"
  on public.policy_reviews for delete to authenticated
  using (private.has_any_role(array['owner', 'admin']::public.app_role[]));

create policy "tasks_read_active_staff"
  on public.follow_up_tasks for select to authenticated
  using (private.has_active_profile());
create policy "tasks_write_staff"
  on public.follow_up_tasks for insert to authenticated
  with check (private.has_any_role(array['owner', 'admin', 'agent']::public.app_role[]));
create policy "tasks_update_staff"
  on public.follow_up_tasks for update to authenticated
  using (private.has_any_role(array['owner', 'admin', 'agent']::public.app_role[]))
  with check (private.has_any_role(array['owner', 'admin', 'agent']::public.app_role[]));
create policy "tasks_delete_admin"
  on public.follow_up_tasks for delete to authenticated
  using (private.has_any_role(array['owner', 'admin']::public.app_role[]));

create policy "imports_read_admin"
  on public.import_batches for select to authenticated
  using (private.has_any_role(array['owner', 'admin']::public.app_role[]));
create policy "imports_write_admin"
  on public.import_batches for all to authenticated
  using (private.has_any_role(array['owner', 'admin']::public.app_role[]))
  with check (private.has_any_role(array['owner', 'admin']::public.app_role[]));

-- Bootstrap note:
-- After creating the first Auth user, insert that user's ID into public.profiles
-- with role='owner' using the Supabase SQL editor. Do not create an owner signup flow.
