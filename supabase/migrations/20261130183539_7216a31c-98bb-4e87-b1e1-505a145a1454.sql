DO $migration$
DECLARE
  v_n int; v_bad text; r text; p text; t text; v_src text; v_oid oid;
BEGIN
  PERFORM set_config('lock_timeout', '5s', true);

  -- 0. Pre-conditions
  IF to_regprocedure('public.update_updated_at_column()') IS NULL THEN
    RAISE EXCEPTION 'update_updated_at_column() missing';
  END IF;
  IF to_regclass('public.billing_regions') IS NOT NULL
     OR to_regclass('public.billing_consents') IS NOT NULL THEN
    RAISE EXCEPTION 'billing_regions or billing_consents already exists';
  END IF;
  SELECT count(*) INTO v_n FROM (
    SELECT user_id FROM public.subscriptions
    WHERE status IN ('trialing','active','past_due','unpaid')
    GROUP BY user_id HAVING count(*) > 1) d;
  IF v_n > 0 THEN
    RAISE EXCEPTION 'subscriptions: % user(s) have more than one live subscription', v_n;
  END IF;

  -- 1. Subscription currency
  ALTER TABLE public.subscriptions
    ADD COLUMN currency text
    CONSTRAINT subscriptions_currency_check CHECK (currency IN ('usd','brl'));

  -- 2. At most one live subscription per user across currencies
  CREATE UNIQUE INDEX subscriptions_one_live_per_user_idx
    ON public.subscriptions (user_id)
    WHERE status IN ('trialing','active','past_due','unpaid');

  -- 3. Commercial region and card-activation state (deleted with the account)
  CREATE TABLE public.billing_regions (
    user_id uuid PRIMARY KEY,
    country text NOT NULL CHECK (country IN ('US','BR')),
    currency text NOT NULL CHECK (currency IN ('usd','brl')),
    locked_at timestamptz,
    last_mismatch_at timestamptz,
    last_card_country text,
    activation_session_id text,
    activation_attempts integer NOT NULL DEFAULT 0 CHECK (activation_attempts >= 0),
    activation_failed_at timestamptz,
    activation_review_at timestamptz,
    activation_review_reason text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT billing_regions_country_currency CHECK (
      (country = 'US' AND currency = 'usd') OR (country = 'BR' AND currency = 'brl'))
  );
  REVOKE ALL ON TABLE public.billing_regions FROM PUBLIC, anon, authenticated;
  GRANT ALL ON TABLE public.billing_regions TO service_role;
  ALTER TABLE public.billing_regions ENABLE ROW LEVEL SECURITY;
  CREATE POLICY "Service manages billing regions"
    ON public.billing_regions FOR ALL TO service_role USING (true) WITH CHECK (true);
  CREATE TRIGGER update_billing_regions_updated_at
    BEFORE UPDATE ON public.billing_regions
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

  -- 4. Immutable consent history (retained after account deletion; no user_id or FK)
  CREATE TABLE public.billing_consents (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    terms_version text NOT NULL,
    terms_locale text NOT NULL,
    terms_text text NOT NULL CHECK (length(terms_text) > 0),
    plan text NOT NULL CHECK (plan IN ('mensal','semestral','anual')),
    price_id text NOT NULL,
    currency text NOT NULL CHECK (currency IN ('usd','brl')),
    unit_amount bigint NOT NULL CHECK (unit_amount > 0),
    billing_interval text NOT NULL CHECK (billing_interval IN ('month','year')),
    interval_count integer NOT NULL CHECK (interval_count > 0),
    trial_seconds integer NOT NULL CHECK (trial_seconds IN (0, 259200)),
    stripe_customer_id text NOT NULL,
    checkout_session_id text,
    stripe_subscription_id text,
    accepted_at timestamptz NOT NULL DEFAULT now()
  );
  REVOKE ALL ON TABLE public.billing_consents FROM PUBLIC, anon, authenticated;
  GRANT ALL ON TABLE public.billing_consents TO service_role;
  ALTER TABLE public.billing_consents ENABLE ROW LEVEL SECURITY;
  CREATE POLICY "Service manages billing consents"
    ON public.billing_consents FOR ALL TO service_role USING (true) WITH CHECK (true);
  CREATE INDEX billing_consents_customer_idx
    ON public.billing_consents (stripe_customer_id);
  CREATE UNIQUE INDEX billing_consents_session_key
    ON public.billing_consents (checkout_session_id)
    WHERE checkout_session_id IS NOT NULL;

  -- 4b. Recorded consent is immutable; Stripe session/subscription IDs may be linked once
  CREATE FUNCTION public.billing_consents_guard()
    RETURNS trigger LANGUAGE plpgsql SET search_path TO ''
  AS $function$
  BEGIN
    IF (NEW.id, NEW.terms_version, NEW.terms_locale, NEW.terms_text, NEW.plan,
        NEW.price_id, NEW.currency, NEW.unit_amount, NEW.billing_interval,
        NEW.interval_count, NEW.trial_seconds, NEW.stripe_customer_id, NEW.accepted_at)
       IS DISTINCT FROM
       (OLD.id, OLD.terms_version, OLD.terms_locale, OLD.terms_text, OLD.plan,
        OLD.price_id, OLD.currency, OLD.unit_amount, OLD.billing_interval,
        OLD.interval_count, OLD.trial_seconds, OLD.stripe_customer_id, OLD.accepted_at) THEN
      RAISE EXCEPTION 'billing_consents: recorded consent is immutable';
    END IF;
    IF (OLD.checkout_session_id IS NOT NULL
        AND NEW.checkout_session_id IS DISTINCT FROM OLD.checkout_session_id)
       OR (OLD.stripe_subscription_id IS NOT NULL
        AND NEW.stripe_subscription_id IS DISTINCT FROM OLD.stripe_subscription_id) THEN
      RAISE EXCEPTION 'billing_consents: Stripe identifier already linked';
    END IF;
    RETURN NEW;
  END;
  $function$;
  REVOKE ALL ON FUNCTION public.billing_consents_guard() FROM PUBLIC, anon, authenticated;
  GRANT EXECUTE ON FUNCTION public.billing_consents_guard() TO service_role;
  CREATE TRIGGER billing_consents_guard
    BEFORE UPDATE ON public.billing_consents
    FOR EACH ROW EXECUTE FUNCTION public.billing_consents_guard();

  -- 5. Account deletion trigger: keep every existing cleanup and add billing_regions
  CREATE OR REPLACE FUNCTION public.delete_user_data()
    RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
  AS $function$
  BEGIN
    DELETE FROM public.transactions WHERE user_id = OLD.id;
    DELETE FROM public.plaid_connections WHERE user_id = OLD.id;
    DELETE FROM public.finance_data WHERE user_id = OLD.id;
    DELETE FROM public.sync_locks WHERE user_id = OLD.id;
    DELETE FROM public.subscriptions WHERE user_id = OLD.id;
    DELETE FROM public.trial_reservations WHERE user_id = OLD.id AND status <> 'consumed';
    DELETE FROM public.billing_regions WHERE user_id = OLD.id;
    RETURN OLD;
  END;
  $function$;

  -- 6. Backfill existing subscriptions as USD
  UPDATE public.subscriptions SET currency = 'usd' WHERE currency IS NULL;
  IF EXISTS (SELECT 1 FROM public.subscriptions WHERE currency IS NULL) THEN
    RAISE EXCEPTION 'subscriptions: row without currency remained';
  END IF;

  -- 7. Security assertions
  FOREACH t IN ARRAY ARRAY['billing_regions','billing_consents'] LOOP
    v_oid := ('public.' || t)::regclass;
    SELECT string_agg(DISTINCT COALESCE(g.rolname, CASE WHEN a.grantee = 0 THEN 'PUBLIC' ELSE 'role ' || a.grantee END), ', ')
      INTO v_bad
    FROM pg_class c
    CROSS JOIN LATERAL aclexplode(COALESCE(c.relacl, acldefault('r', c.relowner))) a
    LEFT JOIN pg_roles g ON g.oid = a.grantee
    WHERE c.oid = v_oid
      AND COALESCE(g.rolname, '') NOT IN ('postgres','service_role');
    IF v_bad IS NOT NULL THEN
      RAISE EXCEPTION '%: unexpected privilege for %', t, v_bad;
    END IF;
    FOREACH p IN ARRAY ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'] LOOP
      FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
        IF has_table_privilege(r, v_oid, p) THEN
          RAISE EXCEPTION '%: % has %', t, r, p;
        END IF;
      END LOOP;
      IF NOT has_table_privilege('service_role', v_oid, p) THEN
        RAISE EXCEPTION '%: service_role lacks %', t, p;
      END IF;
    END LOOP;
    IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = v_oid) THEN
      RAISE EXCEPTION '%: RLS disabled', t;
    END IF;
  END LOOP;

  SELECT prosrc INTO v_src FROM pg_proc WHERE oid = 'public.delete_user_data()'::regprocedure;
  FOREACH t IN ARRAY ARRAY['transactions','plaid_connections','finance_data','sync_locks',
                           'subscriptions','trial_reservations','billing_regions'] LOOP
    IF position('public.' || t in v_src) = 0 THEN
      RAISE EXCEPTION 'delete_user_data missing %', t;
    END IF;
  END LOOP;
  IF position('billing_consents' in v_src) > 0 THEN
    RAISE EXCEPTION 'delete_user_data must not touch billing_consents';
  END IF;
END
$migration$;