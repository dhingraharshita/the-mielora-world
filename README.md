# The Mielora World

A responsive React + Vite storefront for a handmade gifting boutique. It includes product/category browsing, product detail pages, a persistent cart, order enquiry flow, custom gift enquiry form, informational pages and an admin interface scaffold.

## Run locally

1. Install Node.js (18+ recommended).
2. Open this folder in VS Code / terminal.
3. Run `npm install`.
4. Run `npm run dev`.

## Supabase setup for production

1. Create a Supabase project.
2. Run `supabase-schema.sql` in the Supabase SQL Editor.
3. Create a Storage bucket named `product-images`.
4. Create an admin user in Supabase Authentication.
5. Copy `.env.example` to `.env` and fill in your project URL and anon key.
6. Configure and test storage upload policies and admin-only database policies before publishing.

## Important implementation notes

- The starter has a local-browser preview mode using localStorage so you can explore the storefront and cart without credentials.
- Supabase authentication and enquiry insertion are scaffolded. Before production, complete Supabase product reads/writes, image storage upload, and role-based admin authorization. The included SQL is a starting schema and must be reviewed and hardened for your deployment; do not treat the starter's admin page as production-secure until that work is complete.
- Add your own genuine product photographs and real product information in the admin workflow.
- Add final business-specific shipping, cancellation and privacy policy wording before publishing.
- No payment processing is included.
