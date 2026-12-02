# PSF Client Review — Project Handoff

## Purpose

Build a private, searchable workspace for reviewing client relationships and their life-insurance policies. The primary workflow is a review queue: open a client, review contact information and policies, check documents, record review notes, and set the next follow-up.

## Starter stack

- React + Vite
- Supabase Auth and Postgres
- Supabase Storage only if/when documents are moved from TeraBox
- Vercel Preview and Production deployments

## First milestones

1. Protect the repository and create a dedicated Supabase project.
2. Configure staff sign-in and an owner profile.
3. Review and apply the draft schema in `supabase/migrations` to a staging Supabase project.
4. Build the client list and client detail pages, with policies, review history, and follow-up tasks.
5. Create a spreadsheet importer that stages source rows, preserves source tab/row provenance, and routes ambiguous matches to a manual review queue.
6. Link TeraBox folders as private account-gated references. Do not create public file links.
7. Validate a small staging import, then prepare a production project separately.

## Data modeling notes

The existing source files distinguish policy owner from insured/annuitant and contain multiple policies per person. Keep people and policies separate. Do not merge records based on name alone; use policy identifiers and corroborating contact details, with manual review for uncertain matches.

The draft schema is a starting point. Confirm carrier-specific fields and the intended staff access roles before applying it to any live database.

## Working in Visual Studio Code

```bash
npm install
cp .env.example .env.local
npm run dev
```

Use the Supabase project URL and anon/publishable key in the local environment file. Never put service-role keys or client data in source control.

## Current status

The repository now contains the first functional review workspace, synthetic in-memory demo, Supabase Auth/data adapters, CSV import staging, and a second draft migration. No database migration or deployment was performed. Read `docs/STAGING_SETUP.md` for implementation boundaries, security findings, and exact staging setup/verification steps. Import candidates are never automatically promoted or merged.
