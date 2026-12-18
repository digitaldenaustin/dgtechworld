# dgtechworld

Digital Den Austin — Buy smarter. Sell easier.
Quality electronics. Competitive prices. Local transactions.
Serving Austin and surrounding communities within 60 miles.
Marketplace built with Next.js, TypeScript and Tailwind CSS.
See `docs/BRAND_SERVICE_AREA.md` for branding and service-area copy.

## Phase 1 included
- Mobile-first storefront
- Live inventory page
- Individual product pages
- Four current inventory items
- SEO metadata
- Vercel-ready project structure
- Supabase packages installed for the next phase

## Local development
```bash
npm install
npm run dev
```

## Environment setup
Copy `.env.example` to `.env.local` when Supabase integration begins.

## Deployment
Connect this GitHub repository to Vercel. Every push to `main` will create a production deployment.

## Digital Den OS (branch `development/digital-den-os`, local only)
Admin dashboard at `/admin`, Supabase schema/migrations in `supabase/`,
security inspection in `docs/SECURITY_INSPECTION.md`, workflow demo in
`docs/WORKFLOW_DEMO.md`. No push/merge/deploy without owner approval.
Local dev: copy `.env.example` to `.env.local`, set `ADMIN_DEV_PASSCODE`
(local only) or connect Supabase, then `npm run dev`.
