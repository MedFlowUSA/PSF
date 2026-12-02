# Security notes

- This repository is currently public. Make it private before connecting live client data.
- Do not commit client spreadsheets, PDFs, application forms, exports, access tokens, or environment files.
- Use a dedicated Supabase project and Vercel project for this app.
- Use Supabase Auth and row-level security; do not rely on hiding pages in the frontend.
- Keep document buckets private. Do not use permanent public links for policy files.
- The SQL migration is a draft and has not been applied. Review it in a staging project before use.
- The initial staff model grants access to all client records to active staff profiles. Confirm whether that is appropriate before onboarding additional staff.
- The second draft migration adds explicit person relationships, immutable import source fields, review-author checks, and restrictions on review deletion and owner promotion. Neither draft has been executed or validated against a staging database by this implementation.
- TeraBox references are folder paths only; browser code does not open stored external URLs. Staff verify document contents in their own authorized TeraBox session.
- Supabase Auth persists staff sessions in browser storage. Use trusted devices and establish an appropriate session/MFA policy before live use. Demo data and imported demo rows are memory-only.
- See `docs/STAGING_SETUP.md` for outstanding access, audit, retention, import-promotion, and database validation work. This app is not represented as compliant or ready for live client data.
