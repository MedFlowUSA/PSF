# Security notes

- This repository is currently public. Make it private before connecting live client data.
- Do not commit client spreadsheets, PDFs, application forms, exports, access tokens, or environment files.
- Use a dedicated Supabase project and Vercel project for this app.
- Use Supabase Auth and row-level security; do not rely on hiding pages in the frontend.
- Keep document buckets private. Do not use permanent public links for policy files.
- The SQL migration is a draft and has not been applied. Review it in a staging project before use.
- The initial staff model grants access to all client records to active staff profiles. Confirm whether that is appropriate before onboarding additional staff.
