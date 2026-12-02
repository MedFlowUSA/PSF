# PSF Client Review

A secure client and policy review workspace for Premier Synergy Financial.

## Current state

This repository contains the first review workspace and two **draft** Supabase migrations. It includes fictional demo people and policies only. No migrations have been applied by this implementation and no Supabase project has been connected. Vercel hosting configuration is included for deploying the synthetic demo.

**Repository visibility:** GitHub currently reports this repository as public. Keep live client data, document exports, environment files, and credentials out of this repository. Make the repository private before connecting it to live client data.

## Local setup in Visual Studio Code

1. Install Node.js and Git.
2. Clone `https://github.com/MedFlowUSA/PSF.git`.
3. In the project folder, run `npm install`.
4. For the synthetic demo, leave Supabase environment variables unset. For staging, follow `docs/STAGING_SETUP.md` before copying `.env.example` to `.env.local` and adding the staging URL and anon/publishable key.
5. Run `npm run dev`.

The responsive queue supports contact/policy search, review-status and carrier filters, and sorting. Client profiles show contact details, owner/insured relationships, multiple policies, key dates, private folder references, review checklists, notes, review history, and follow-up tasks. Only a client-wide review updates the queue status; a policy-specific review remains scoped to that policy.

Without configuration, **demo mode** uses fictional sample data held in memory. Edits and staged files reset on refresh; use synthetic files only. With configuration, staff sign-in and an active database profile are required for all workspace routes. Read-only staff can browse but cannot save; only owners/admins can stage imports.

The importer accepts a single tab exported as UTF-8 CSV (up to 2 MB / 1,000 rows). It previews and maps fields, retains original values and tab/row provenance, flags duplicate candidates, and stages every row for manual review. **XLSX and promotion into client/policy records are not implemented.** Candidate confirmation leaves the row staged; it never merges people or creates policies.

Verification:

```bash
npm test
npm run build
npm run test:e2e
```

Browser tests use installed Microsoft Edge, desktop/mobile viewports, and two localhost Vite servers. On systems without Edge, install a Playwright browser and adjust `channel` in `playwright.config.js`. No real credentials or external database are used in the tests. Database/RLS integration still needs staging validation; see `docs/STAGING_SETUP.md`.

## Important

- Vercel uses the Vite preset, `npm ci`, `npm run build`, and the `dist` output directory. Leave both Supabase environment variables unset for the hosted synthetic demo. Deployment does not execute the SQL migrations. Local environment files, test artifacts, documents, and draft SQL are excluded from CLI uploads by `.vercelignore`.

- Use a separate Supabase project and Vercel project for PSF.
- Never commit `.env.local`, service-role keys, client spreadsheets, or client documents.
- Review the draft migration in `supabase/migrations` before applying it to a Supabase project.
- Keep TeraBox as the source archive initially; the first app milestone should store only document metadata and private, account-gated folder references.
