# Moving the sub-daily crons to Supabase pg_cron (migration 060)

Status: applied to production on 2026-12-03. The steps below are kept as the record and for re-creating the jobs. Do not re-run on production.

## What changes
- `vercel.json` keeps only the daily and weekly crons (`monthly-allowance-reset`, `weekly-sla-reset`). Vercel Hobby accepts these, so previews can build again.
- Migration 060 schedules two pg_cron jobs that call the same routes by HTTPS POST:
  - `ops-expire-requests` every 30 minutes
  - `ops-marketplace-cron` every minute
- The routes are unchanged. They already accept POST and check the secret in `authorizeOpsRequest` (Bearer token, 32+ chars, constant-time compare).

## How the secret is handled
- No secret and no URL in the repo or in the migration.
- The database reads two Vault entries at run time: `ops_cron_secret` (same value as Vercel `OPS_CRON_SECRET`) and `ops_app_base_url` (`https://www.rescuego.ae`).
- If either is missing or invalid, the helper does nothing and returns NULL, so a half-set-up system cannot call a wrong URL.
- `ops_cron_call` can only call the two allowed paths, and anon/authenticated roles cannot execute it.

## Apply steps (for Medo, after review)
1. Export a backup first (production has no backups).
2. Supabase Dashboard > Database > Extensions: pg_cron and pg_net can be enabled there if the migration cannot.
3. In the SQL editor, create the two Vault entries once, typing the real secret yourself (never paste it in chat or commit it):
   `select vault.create_secret('<OPS_CRON_SECRET value>', 'ops_cron_secret');`
   `select vault.create_secret('https://www.rescuego.ae', 'ops_app_base_url');`
4. Run migration 060.
5. Check after 2 minutes: `select * from cron.job_run_details order by start_time desc limit 5;` and `select status_code, created from net._http_response order by created desc limit 5;` (expect 200). Also the Vercel logs for `/api/ops/marketplace-cron`.
6. The app base URL must be the real domain. Note F3: `NEXT_PUBLIC_APP_URL` on Vercel is wrong, but the cron uses its own `ops_app_base_url`, so it is not affected.

## Rollback
See the bottom of the migration. Pure additive: no tables touched.

## Open points to check at apply time
- The Supabase plan must allow pg_cron and pg_net (both are available on the free plan).
- Whether the marketplace cron is currently running at all on production (see OPEN_DECISIONS.md, Vercel plan timeline). Running it every minute again may release stale selections and expire old requests that built up. Review what it will touch before the first run (the batch limit of 500 per run applies).
