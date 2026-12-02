# Codex Start Here

You are continuing the PSF Client Review app in this repository. Read `README.md`, `docs/PROJECT_HANDOFF.md`, `docs/SECURITY_NOTES.md`, and the draft Supabase migration before changing code.

## Goal

Build an internal client review workspace where staff can work through a searchable client queue, open a client profile, review that client's policies and documents, record a review, and create follow-up tasks.

## Guardrails

- The repository currently contains no client records, credentials, or connected Supabase/Vercel project.
- Do not add real client data, policy documents, exported spreadsheets, service-role keys, or access tokens to Git.
- Do not apply the draft migration to a production database or deploy to production without Manuel's explicit direction.
- Keep document storage private. For the first iteration, use account-gated TeraBox folder references; do not create public file links.
- Preserve source tab and row references during import. Never merge clients by name alone. Route uncertain matches to a manual review queue.
- Use separate staging and production Supabase/Vercel projects.
- Do not claim the app is compliant or ready for live client data based only on this starter.

## Suggested implementation order

1. Add Supabase Auth sign-in and session handling.
2. Complete the searchable client list and client detail page.
3. Show multiple policies per client, including carrier, product, status, annual premium, issue/effective dates, term conversion date, and end of level period.
4. Add review checklist, review history, notes, and follow-up tasks.
5. Build a staging importer with a preview, field mapping, duplicate detection, error report, and manual match queue.
6. Add private document metadata and gated links; consider copying selected files into a private Supabase Storage bucket only after the access model is confirmed.
7. Add user role administration and audit history.
8. Prepare Vercel Preview deployment and verify it against a staging Supabase project before any production setup.

Implement in small, reviewable changes. Keep the source rows traceable and avoid broad refactors unless required.
