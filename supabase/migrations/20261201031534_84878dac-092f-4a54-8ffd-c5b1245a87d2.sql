REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM authenticated;

CREATE POLICY "Service manages sales funnel events" ON public.sales_funnel_events FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service manages sales visitor links" ON public.sales_visitor_links FOR ALL TO service_role USING (true) WITH CHECK (true);