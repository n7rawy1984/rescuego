-- ============================================================================
-- Migration 060 - move the two sub-daily ops crons from Vercel to Supabase pg_cron.
--
-- WHY: the Vercel team is on the Hobby plan, which only allows daily crons.
-- vercel.json had `expire-requests` (every 30 min) and `marketplace-cron`
-- (every minute); every Vercel build fails on them. This migration schedules those
-- two calls from the database instead. The daily and weekly crons stay on Vercel.
--
-- STATUS: APPLIED to production on 2026-12-03 (via the Supabase SQL editor, with Medo's go-ahead). Jobs ops-expire-requests and ops-marketplace-cron are active. Do not re-run.
--
-- SECRETS: nothing secret is in this file. The ops secret and the app base URL
-- are read at run time from Supabase Vault (vault.decrypted_secrets):
--     ops_cron_secret   the same value as the Vercel env var OPS_CRON_SECRET (32+ chars)
--     ops_app_base_url  e.g. https://www.rescuego.ae  (no trailing slash)
-- Create them once in the Supabase SQL editor, see supabase/CRON_MIGRATION_NOTES.md.
-- If either secret is missing the helper does nothing and logs a notice, so the
-- jobs can never call the wrong URL or send an empty secret.
--
-- SAFETY: additive and reversible (rollback at the bottom). Touches no tables.
-- The helper is SECURITY DEFINER, owned by postgres, and not executable by
-- anon/authenticated/public. The target routes stay protected by authorizeOpsRequest.
-- ============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

CREATE OR REPLACE FUNCTION public.ops_cron_call(p_path text)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, vault, net, pg_temp
AS $$
DECLARE
  v_secret text;
  v_base   text;
  v_req_id bigint;
BEGIN
  -- Only the two known ops routes can be called through this helper.
  IF p_path NOT IN ('/api/ops/expire-requests', '/api/ops/marketplace-cron') THEN
    RAISE EXCEPTION 'ops_cron_call: path not allowed: %', p_path;
  END IF;

  SELECT decrypted_secret INTO v_secret FROM vault.decrypted_secrets WHERE name = 'ops_cron_secret' LIMIT 1;
  SELECT decrypted_secret INTO v_base   FROM vault.decrypted_secrets WHERE name = 'ops_app_base_url' LIMIT 1;

  IF v_secret IS NULL OR length(v_secret) < 32 OR v_base IS NULL OR v_base !~ '^https://[^/]+$' THEN
    RAISE NOTICE 'ops_cron_call: vault secrets missing or invalid, skipped %', p_path;
    RETURN NULL;
  END IF;

  SELECT net.http_post(
    url                  := v_base || p_path,
    headers              := jsonb_build_object('Authorization', 'Bearer ' || v_secret, 'Content-Type', 'application/json'),
    body                 := '{}'::jsonb,
    timeout_milliseconds := 25000
  ) INTO v_req_id;

  RETURN v_req_id;
END;
$$;

REVOKE ALL ON FUNCTION public.ops_cron_call(text) FROM PUBLIC, anon, authenticated;

-- Idempotent: remove old jobs with the same names, then create them.
DO $$
BEGIN
  PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname IN ('ops-expire-requests', 'ops-marketplace-cron');
END $$;

SELECT cron.schedule('ops-expire-requests',  '*/30 * * * *', $$SELECT public.ops_cron_call('/api/ops/expire-requests')$$);
SELECT cron.schedule('ops-marketplace-cron', '* * * * *',    $$SELECT public.ops_cron_call('/api/ops/marketplace-cron')$$);

COMMIT;

-- ROLLBACK (run manually if needed):
--   SELECT cron.unschedule(jobid) FROM cron.job WHERE jobname IN ('ops-expire-requests','ops-marketplace-cron');
--   DROP FUNCTION IF EXISTS public.ops_cron_call(text);
--   (then restore the two entries in vercel.json, which needs a Vercel Pro plan)
