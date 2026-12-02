-- DRAFT ONLY. Review together with 20261202_initial_schema.sql in an isolated
-- staging project. Neither migration has been applied by this implementation.
-- clients represents individual people; names never establish identity.
alter table public.policies
  add column owner_client_id uuid references public.clients(id) on delete restrict,
  add column insured_client_id uuid references public.clients(id) on delete restrict;
create index policies_owner_idx on public.policies(owner_client_id);
create index policies_insured_idx on public.policies(insured_client_id);

alter table public.import_batches
  add column source_tab text,
  add column header_row integer check (header_row > 0);
create table public.import_rows (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.import_batches(id) on delete restrict,
  source_tab text not null check (length(trim(source_tab)) > 0),
  source_row integer not null check (source_row > 0),
  raw_data jsonb not null,
  mapped_data jsonb not null,
  match_status text not null check (match_status in ('manual_review','invalid','rejected','confirmed_candidate')),
  match_reason text not null,
  resolved_by uuid references public.profiles(id),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  unique(batch_id, source_tab, source_row)
);
alter table public.import_rows enable row level security;
revoke all on public.import_rows from anon, authenticated;
grant select, insert on public.import_rows to authenticated;
-- Source evidence cannot be overwritten from browser clients.
grant update (match_status, resolved_by, resolved_at) on public.import_rows to authenticated;
create policy imports_rows_read_admin on public.import_rows for select to authenticated
  using (private.has_any_role(array['owner','admin']::public.app_role[]));
create policy imports_rows_insert_admin on public.import_rows for insert to authenticated
  with check (private.has_any_role(array['owner','admin']::public.app_role[]));
create policy imports_rows_resolve_admin on public.import_rows for update to authenticated
  using (private.has_any_role(array['owner','admin']::public.app_role[]))
  with check (private.has_any_role(array['owner','admin']::public.app_role[]) and resolved_by = auth.uid());
-- Future promotion must create people, policies, and provenance in one reviewed
-- transaction. The browser stages rows only; no automatic name-based merge.
alter table public.clients add column import_row_id uuid references public.import_rows(id) on delete restrict;
alter table public.policies add column import_row_id uuid references public.import_rows(id) on delete restrict;

-- Store paths, never public TeraBox sharing URLs. Access remains in TeraBox.
alter table public.client_documents drop constraint document_location_present;
alter table public.client_documents add constraint private_terabox_reference check (
  source_system is not null and source_system = 'TeraBox' and source_folder is not null
  and source_folder like '/%' and source_folder not like '//%'
  and source_folder !~ E'[\n\r]'
  and external_url is null and storage_path is null and storage_bucket is null
);

-- The draft previously allowed staff to impersonate another review author.
drop policy reviews_write_staff on public.policy_reviews;
create policy reviews_write_staff on public.policy_reviews for insert to authenticated
  with check (private.has_any_role(array['owner','admin','agent']::public.app_role[]) and reviewed_by = auth.uid());
-- Preserve review history: new corrections should be new review records.
drop policy reviews_update_staff on public.policy_reviews;
drop policy reviews_delete_admin on public.policy_reviews;
revoke update, delete on public.policy_reviews from authenticated;
-- Prevent cascading client/policy deletion from erasing review evidence.
drop policy clients_delete_admin on public.clients;
drop policy policies_delete_admin on public.policies;
revoke delete on public.clients, public.policies from authenticated;
alter table public.policy_reviews add constraint valid_review_status check (review_status in ('in_progress','completed'));
alter table public.follow_up_tasks add constraint valid_task_status check (task_status in ('open','completed'));
alter table public.policy_reviews add constraint completed_review_evidence check (
  length(trim(coalesce(notes, ''))) > 0 and (review_status <> 'completed' or
    checklist @> '{"Contact details verified":true,"Owner and insured confirmed":true,"Policies and key dates reviewed":true,"Documents reviewed":true}'::jsonb)
);

-- Admins may manage staff but may not create, modify, or promote owners.
drop policy profiles_admin_manage on public.profiles;
create policy profiles_admin_manage on public.profiles for all to authenticated
  using (private.has_any_role(array['owner']::public.app_role[]) or
    (role <> 'owner' and private.has_any_role(array['admin']::public.app_role[])))
  with check (private.has_any_role(array['owner']::public.app_role[]) or
    (role <> 'owner' and private.has_any_role(array['admin']::public.app_role[])));

-- A policy-scoped record may reference only a person participating in that policy.
create function private.check_policy_relationship() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.policy_id is not null and not exists (
    select 1 from public.policies p where p.id = new.policy_id
      and new.client_id in (p.client_id, p.owner_client_id, p.insured_client_id)
  ) then raise exception 'Policy does not belong to this client relationship'; end if;
  return new;
end;
$$;
create trigger document_policy_relationship before insert or update on public.client_documents
  for each row execute function private.check_policy_relationship();
create trigger review_policy_relationship before insert or update on public.policy_reviews
  for each row execute function private.check_policy_relationship();
create trigger task_policy_relationship before insert or update on public.follow_up_tasks
  for each row execute function private.check_policy_relationship();
