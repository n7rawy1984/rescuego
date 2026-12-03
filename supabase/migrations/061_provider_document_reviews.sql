-- ============================================================
-- Migration 061: provider document review record (additive only)
-- ============================================================
-- Approved by Medo (2026-12-03, relayed by Main). Adds ONE new table.
-- No existing table, column, function, policy or storage rule is changed.
-- Existing audit trail (provider_kyc_log, status + notes) stays as is.
--
-- Stores per provider: which documents the admin approved, ID and licence
-- expiry dates, the checklist ticks, rejection reason, admin notes, and who
-- reviewed it and when. Admin-only: read through RLS (is_admin()), writes
-- only through the server (service_role) in /api/admin/providers/review.
--
-- ROLLBACK (safe, table is new and holds only review data):
--   DROP TABLE IF EXISTS public.provider_document_reviews;
-- ============================================================

CREATE TABLE IF NOT EXISTS public.provider_document_reviews (
  provider_id            UUID PRIMARY KEY REFERENCES public.providers(id) ON DELETE CASCADE,
  emirates_id_approved   BOOLEAN NOT NULL DEFAULT FALSE,
  license_approved       BOOLEAN NOT NULL DEFAULT FALSE,
  vehicle_approved       BOOLEAN NOT NULL DEFAULT FALSE,
  emirates_id_expires_on DATE DEFAULT NULL,
  license_expires_on     DATE DEFAULT NULL,
  checklist              JSONB NOT NULL DEFAULT '{}'::jsonb,
  rejection_reason       TEXT DEFAULT NULL,
  admin_notes            TEXT DEFAULT NULL,
  reviewed_by            UUID REFERENCES public.users(id),
  reviewed_at            TIMESTAMPTZ DEFAULT NULL,
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_provider_doc_reviews_expiry
  ON public.provider_document_reviews (emirates_id_expires_on, license_expires_on);

ALTER TABLE public.provider_document_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_document_reviews FORCE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'provider_document_reviews'
      AND policyname = 'Admin read provider document reviews'
  ) THEN
    CREATE POLICY "Admin read provider document reviews" ON public.provider_document_reviews
      FOR SELECT USING (is_admin());
  END IF;
END $$;

REVOKE ALL ON public.provider_document_reviews FROM PUBLIC;
REVOKE ALL ON public.provider_document_reviews FROM anon;
REVOKE ALL ON public.provider_document_reviews FROM authenticated;
GRANT SELECT ON public.provider_document_reviews TO authenticated;
GRANT ALL ON public.provider_document_reviews TO service_role;
