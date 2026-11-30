# LAKBAYORA

LAKBAYORA is a Next.js App Router learning platform for tourism, languages,
destinations, simulations, and assessments. It uses Supabase Auth and Postgres
with row-level security (RLS).

## Local development

Requirements: Node.js 20+ and npm.

1. Install dependencies with `npm ci`.
2. Create `.env.local` with the two public Supabase settings below.
3. Apply the required Supabase migrations in order (see **Database setup**).
4. Add `http://localhost:3000/**` to the Supabase Auth redirect URL allow list.
5. Run `npm run dev` and open `http://localhost:3000`.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

The publishable key is intended for browser use; Supabase RLS is the security
boundary. Never put a service-role key in a `NEXT_PUBLIC_*` variable, source
code, or Vercel client-side environment. `.env*`, `node_modules`, `.next`, and
`.vercel` are excluded by `.gitignore`.

## Database setup

For a fresh database, apply each migration once in timestamp order in the
Supabase SQL Editor:

1. `supabase/migrations/20261123195500_create_profiles.sql`
2. `supabase/migrations/20261123203700_create_tourism_academy.sql`
3. `supabase/migrations/20261124070500_create_language_academy.sql`
4. `supabase/migrations/20261124080200_create_destination_academy.sql`
5. `supabase/migrations/20261124082800_create_assessment_center.sql`
6. `supabase/migrations/20261124083900_create_admin_dashboard.sql`
7. `supabase/migrations/20261130133100_secure_learner_scoring.sql`

`20261124090500_create_missing_assessment_tables.sql` is an alternative
recovery script for a database that does not have the assessment schema. It
recreates tables also created by migration 5; do **not** apply it after migration
5. Check the existing database before using it. Do not drop or recreate tables
to resolve migration errors.

The migrations establish RLS, learner-specific data access, admin policies, and
server-validated assessment, language-quiz, and simulation scoring. Assessment
answer keys and language-quiz answers are not available to learners through
table reads. Do not disable RLS or grant learner access to answer-key data.
Content catalogs may be empty until real content is added by an authorized
administrator; the app does not generate sample records at runtime.

Configure Supabase Auth redirect URLs for both the local origin and the
production origin. Signup confirmation and password recovery use
`/auth/callback`; password recovery continues to `/update-password`. Keep email
confirmation enabled in production and configure reliable email delivery.

## Checks

```text
npm run lint
npm run typecheck
npm run build
```

There is no unit-test suite configured yet. Authentication, RLS behavior, and
database functions must also be verified against a non-production Supabase
project with separate learner and administrator accounts before release.

## GitHub and Vercel deployment

1. Confirm all intended Supabase migrations have been applied and validated in
   the target project. Never run recovery migration 5 alongside the regular
   assessment migration.
2. Run the checks above locally. Commit the source and lockfile, not `.env*`,
   `node_modules`, `.next`, or `.vercel`.
3. Push the project to a private or public GitHub repository as appropriate and
   import that repository into Vercel. Use the detected Next.js defaults:
   install `npm ci`, build `npm run build`, and output `.next`.
4. In Vercel Project Settings > Environment Variables, set
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for
   Preview and Production as appropriate. These are public client settings;
   never add a service-role key.
5. Add the deployed origin and callback path (for example,
   `https://your-domain.example/**`) to Supabase Auth's redirect URL allow list.
   Set the Supabase site URL to the production origin.
6. Deploy only after reviewing the migration and environment configuration.
   This repository setup does not deploy or change production settings.
