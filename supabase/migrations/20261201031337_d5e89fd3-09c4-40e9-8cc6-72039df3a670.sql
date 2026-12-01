DO $$ BEGIN CREATE TYPE public.app_role AS ENUM ('admin'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own roles" ON public.user_roles FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE TABLE public.sales_funnel_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  event_type text NOT NULL,
  visitor_id uuid NOT NULL,
  session_id uuid,
  path text,
  channel text NOT NULL DEFAULT 'direct',
  utm_source text, utm_medium text, utm_campaign text, utm_content text,
  influencer text,
  referrer_host text,
  country text,
  plan text,
  cta_kind text
);
CREATE INDEX sales_funnel_events_occurred_idx ON public.sales_funnel_events (occurred_at);
CREATE INDEX sales_funnel_events_visitor_idx ON public.sales_funnel_events (visitor_id);
GRANT ALL ON public.sales_funnel_events TO service_role;
ALTER TABLE public.sales_funnel_events ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.sales_visitor_links (
  user_id uuid PRIMARY KEY,
  visitor_id uuid NOT NULL,
  channel text NOT NULL DEFAULT 'direct',
  utm_campaign text,
  influencer text,
  country text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.sales_visitor_links TO service_role;
ALTER TABLE public.sales_visitor_links ENABLE ROW LEVEL SECURITY;

INSERT INTO public.user_roles (user_id, role) VALUES ('088597bf-db17-4c52-98ed-fd6fb543f351', 'admin') ON CONFLICT DO NOTHING;