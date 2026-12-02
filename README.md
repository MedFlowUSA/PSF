# PSF Client Review

A secure client and policy review workspace for Premier Synergy Financial.

## Current state

This repository contains a starter interface and a **draft** Supabase schema. It does not contain client records, documents, or credentials. The database migration has not been applied to any Supabase project.

**Repository visibility:** GitHub currently reports this repository as public. Keep live client data, document exports, environment files, and credentials out of this repository. Make the repository private before connecting it to live client data.

## Local setup in Visual Studio Code

1. Install Node.js and Git.
2. Clone `https://github.com/MedFlowUSA/PSF.git`.
3. In the project folder, run `npm install`.
4. Copy `.env.example` to `.env.local` and add the URL and anon/publishable key for a dedicated Supabase project.
5. Run `npm run dev`.

The app currently displays a clean, empty client-review workspace. Supabase authentication, data import, and document linking are the next implementation steps.

## Important

- Use a separate Supabase project and Vercel project for PSF.
- Never commit `.env.local`, service-role keys, client spreadsheets, or client documents.
- Review the draft migration in `supabase/migrations` before applying it to a Supabase project.
- Keep TeraBox as the source archive initially; the first app milestone should store only document metadata and private, account-gated folder references.
