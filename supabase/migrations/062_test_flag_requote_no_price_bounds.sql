-- 062: owner decisions of Dec 6 2026
--  (10) quote price bounds switched off
--  (2)  a provider may re-quote after a rejected/expired quote (selection timeout)
--  (8)  is_test flag so admin totals can exclude test data
BEGIN;

-- (8) is_test flag. Defaults to false; new rows inherit it from their owner user.
ALTER TABLE public.users     ADD COLUMN IF NOT EXISTS is_test boolean NOT NULL DEFAULT false;
ALTER TABLE public.requests  ADD COLUMN IF NOT EXISTS is_test boolean NOT NULL DEFAULT false;
ALTER TABLE public.providers ADD COLUMN IF NOT EXISTS is_test boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.inherit_is_test_request() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NOT NEW.is_test THEN
    NEW.is_test := COALESCE((SELECT u.is_test FROM public.users u WHERE u.id = NEW.customer_id), false);
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.inherit_is_test_provider() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NOT NEW.is_test THEN
    NEW.is_test := COALESCE((SELECT u.is_test FROM public.users u WHERE u.id = NEW.id), false);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_inherit_is_test_request ON public.requests;
CREATE TRIGGER trg_inherit_is_test_request BEFORE INSERT ON public.requests
  FOR EACH ROW EXECUTE FUNCTION public.inherit_is_test_request();
DROP TRIGGER IF EXISTS trg_inherit_is_test_provider ON public.providers;
CREATE TRIGGER trg_inherit_is_test_provider BEFORE INSERT ON public.providers
  FOR EACH ROW EXECUTE FUNCTION public.inherit_is_test_provider();

-- Mark the two dedicated test accounts (created Dec 2 2026) and their data.
UPDATE public.users SET is_test = true
WHERE id IN ('74283bdc-3ad6-40b4-b18a-c40c7e3b45fa', 'cf715c26-c3ff-471d-94b9-a26c5ed94771');
UPDATE public.providers SET is_test = true
WHERE id = 'cf715c26-c3ff-471d-94b9-a26c5ed94771';
UPDATE public.requests SET is_test = true
WHERE customer_id = '74283bdc-3ad6-40b4-b18a-c40c7e3b45fa'
   OR accepted_by = 'cf715c26-c3ff-471d-94b9-a26c5ed94771';

-- (10) + (2) submit_quote_atomic
CREATE OR REPLACE FUNCTION public.submit_quote_atomic(
  p_provider_id UUID,
  p_request_id UUID,
  p_proposed_price NUMERIC(10,2),
  p_distance_km NUMERIC(6,2) DEFAULT 0,
  p_is_soft_launch BOOLEAN DEFAULT FALSE
)
RETURNS TABLE (
  success BOOLEAN,
  reason TEXT,
  quote_id UUID
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_request requests%ROWTYPE;
  v_provider providers%ROWTYPE;
  v_config fair_price_config%ROWTYPE;
  v_active_count INTEGER;
  v_daily_count INTEGER;
  v_max_active INTEGER;
  v_daily_limit INTEGER;
  v_quote_id UUID;
  v_validity_minutes INTEGER;
  v_is_first_quote BOOLEAN;
  v_price_per_km NUMERIC(8,2);
  v_min_fair NUMERIC(10,2);
  v_max_fair NUMERIC(10,2);
  v_visibility_delay_minutes INTEGER;
  v_existing_id UUID;
  v_existing_status TEXT;
BEGIN
  -- 1. Lock and validate request
  SELECT * INTO v_request
  FROM requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT FALSE, 'request_not_found'::TEXT, NULL::UUID;
    RETURN;
  END IF;

  IF v_request.status NOT IN ('open', 'quoted') THEN
    RETURN QUERY SELECT FALSE, 'request_not_quotable'::TEXT, NULL::UUID;
    RETURN;
  END IF;

  -- 2. Lock and validate provider
  SELECT * INTO v_provider
  FROM providers
  WHERE id = p_provider_id
  FOR UPDATE;

  IF NOT FOUND OR v_provider.status <> 'active' THEN
    RETURN QUERY SELECT FALSE, 'provider_not_active'::TEXT, NULL::UUID;
    RETURN;
  END IF;

  -- 2b. Tier-delay authorization gate (055 / Phase 3 Item A). Unchanged.
  BEGIN
    v_visibility_delay_minutes := public.compute_request_visibility_delay(
      v_request.providers_in_range_at_creation,
      v_request.subscribers_in_range_at_creation,
      v_provider.plan,
      v_provider.visibility_reduced
    );
  EXCEPTION WHEN OTHERS THEN
    RETURN QUERY SELECT FALSE, 'visibility_calc_failed'::TEXT, NULL::UUID;
    RETURN;
  END;

  IF v_visibility_delay_minutes IS NULL THEN
    RETURN QUERY SELECT FALSE, 'visibility_calc_failed'::TEXT, NULL::UUID;
    RETURN;
  END IF;

  IF (now() - v_request.created_at) < (v_visibility_delay_minutes * INTERVAL '1 minute') THEN
    RETURN QUERY SELECT FALSE, 'visibility_window_not_open'::TEXT, NULL::UUID;
    RETURN;
  END IF;

  -- 3. Existing quote from this provider.
  -- 062: a quote that was rejected or expired (e.g. the customer selected it
  -- but the payment window timed out) may be re-submitted: the same row is
  -- reset to pending with the new price and expiry (UNIQUE(request_id, provider_id)).
  SELECT id, status INTO v_existing_id, v_existing_status
  FROM request_quotes
  WHERE request_id = p_request_id AND provider_id = p_provider_id
  FOR UPDATE;

  IF FOUND AND v_existing_status NOT IN ('rejected', 'expired') THEN
    RETURN QUERY SELECT FALSE, 'already_quoted'::TEXT, NULL::UUID;
    RETURN;
  END IF;

  -- 4. Determine plan limits -- SSOT wiring (057): get_provider_limits()
  -- replaces the two hardcoded CASE blocks that lived here since migration
  -- 039. Values are identical (verified against 051's live-parity comment):
  -- concurrent_limit = starter 1 / pro 2 / business 5 / pay_per_job 1;
  -- daily_quote_limit = starter 5 / pro 10 / business 20 / pay_per_job 3.
  SELECT daily_quote_limit, concurrent_limit
  INTO v_daily_limit, v_max_active
  FROM public.get_provider_limits(v_provider.plan);

  -- 5. Check active job capacity
  SELECT COUNT(*) INTO v_active_count
  FROM requests
  WHERE accepted_by = p_provider_id
    AND status IN ('accepted', 'en_route', 'arrived', 'in_progress');

  IF v_active_count >= v_max_active THEN
    RETURN QUERY SELECT FALSE, 'capacity_full'::TEXT, NULL::UUID;
    RETURN;
  END IF;

  -- 6. Check daily quote limit (quotes sent today)
  SELECT COUNT(*) INTO v_daily_count
  FROM request_quotes
  WHERE provider_id = p_provider_id
    AND sent_at::DATE = CURRENT_DATE;

  IF v_daily_count >= v_daily_limit THEN
    RETURN QUERY SELECT FALSE, 'daily_limit_reached'::TEXT, NULL::UUID;
    RETURN;
  END IF;

  -- 7. Price bounds switched OFF (062, owner decision Dec 6 2026).
  -- Only the quote validity window is read from fair_price_config.
  SELECT * INTO v_config
  FROM fair_price_config
  WHERE service_type = v_request.problem_type;

  IF NOT FOUND THEN
    SELECT * INTO v_config
    FROM fair_price_config
    WHERE service_type = 'other';
  END IF;

  IF v_config.id IS NOT NULL THEN
    v_validity_minutes := v_config.quote_validity_minutes;
  ELSE
    v_validity_minutes := 10;
  END IF;

  -- 8. Compute price_per_km for analytics
  IF p_distance_km > 0 THEN
    v_price_per_km := (p_proposed_price - COALESCE(v_config.base_fee, 0)) / p_distance_km;
  ELSE
    v_price_per_km := NULL;
  END IF;

  -- 9. Insert quote (or revive a rejected/expired one)
  IF v_existing_id IS NOT NULL THEN
    UPDATE request_quotes
    SET proposed_price = p_proposed_price,
        status         = 'pending',
        sent_at        = now(),
        expires_at     = now() + (v_validity_minutes || ' minutes')::INTERVAL,
        selected_at    = NULL
    WHERE id = v_existing_id
    RETURNING id INTO v_quote_id;
  ELSE
    INSERT INTO request_quotes (request_id, provider_id, proposed_price, expires_at)
    VALUES (
      p_request_id,
      p_provider_id,
      p_proposed_price,
      now() + (v_validity_minutes || ' minutes')::INTERVAL
    )
    RETURNING id INTO v_quote_id;
  END IF;

  -- 10. If first quote, update request status to 'quoted'
  v_is_first_quote := (v_request.status = 'open');
  IF v_is_first_quote THEN
    UPDATE requests
    SET status = 'quoted',
        quoted_at = now()
    WHERE id = p_request_id;
  END IF;

  -- 11. Log to dispatch log
  INSERT INTO provider_dispatch_log (
    provider_id, request_id, distance_km, proposed_price,
    service_type, price_per_km, is_soft_launch, event_type
  ) VALUES (
    p_provider_id, p_request_id, p_distance_km, p_proposed_price,
    v_request.problem_type, v_price_per_km, p_is_soft_launch, 'quote_submitted'
  );

  RETURN QUERY SELECT TRUE, 'quote_submitted'::TEXT, v_quote_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_quote_atomic(UUID, UUID, NUMERIC, NUMERIC, BOOLEAN) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_quote_atomic(UUID, UUID, NUMERIC, NUMERIC, BOOLEAN) TO service_role;

COMMIT;
