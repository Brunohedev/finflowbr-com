import { supabase } from "@/integrations/supabase/client";

const VISITOR_KEY = "finflow_visitor_id";
const SESSION_KEY = "finflow_session_id";
const ATTR_KEY = "finflow_sales_attribution";
const LINKED_KEY = "finflow_sales_linked_user";
const VISIT_PREFIX = "finflow_visit_sent:";

export interface StoredAttribution {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  influencer?: string;
  referrer_host?: string;
  fbclid?: string;
  ttclid?: string;
  igsh?: string;
}

function safeId(storage: Storage, key: string): string {
  try {
    const existing = storage.getItem(key);
    if (existing && /^[0-9a-f-]{36}$/i.test(existing)) return existing;
    const next = crypto.randomUUID();
    storage.setItem(key, next);
    return next;
  } catch {
    return crypto.randomUUID();
  }
}

export function getVisitorId(): string {
  return safeId(localStorage, VISITOR_KEY);
}

export function getSessionId(): string {
  return safeId(sessionStorage, SESSION_KEY);
}

function cleanParam(params: URLSearchParams, name: string): string | undefined {
  const v = params.get(name)?.trim().slice(0, 100);
  return v ? v : undefined;
}

function getExternalReferrerHost(): string | undefined {
  try {
    if (!document.referrer) return undefined;
    const host = new URL(document.referrer).hostname.toLowerCase();
    if (!host || host === window.location.hostname.toLowerCase()) return undefined;
    return host.slice(0, 120);
  } catch {
    return undefined;
  }
}

export function captureAttributionFromUrl(search: string): StoredAttribution {
  let existing: StoredAttribution = {};
  try {
    const raw = localStorage.getItem(ATTR_KEY);
    if (raw) existing = JSON.parse(raw) as StoredAttribution;
  } catch {
    existing = {};
  }

  const params = new URLSearchParams(search);
  const incoming: StoredAttribution = {
    utm_source: cleanParam(params, "utm_source"),
    utm_medium: cleanParam(params, "utm_medium"),
    utm_campaign: cleanParam(params, "utm_campaign"),
    utm_content: cleanParam(params, "utm_content"),
    influencer: cleanParam(params, "influencer") ?? cleanParam(params, "ref") ?? cleanParam(params, "inf"),
    fbclid: cleanParam(params, "fbclid"),
    ttclid: cleanParam(params, "ttclid"),
    igsh: cleanParam(params, "igsh"),
    referrer_host: getExternalReferrerHost(),
  };

  const hasIncomingCampaign = Boolean(
    incoming.utm_source || incoming.utm_campaign || incoming.influencer || incoming.fbclid || incoming.ttclid || incoming.igsh
  );

  const merged: StoredAttribution = hasIncomingCampaign
    ? { ...existing, ...Object.fromEntries(Object.entries(incoming).filter(([, v]) => Boolean(v))) }
    : {
        ...existing,
        ...(existing.referrer_host || !incoming.referrer_host ? {} : { referrer_host: incoming.referrer_host }),
      };

  try {
    localStorage.setItem(ATTR_KEY, JSON.stringify(merged));
  } catch {
    // ignore storage failures
  }
  return merged;
}

function readStoredAttribution(): StoredAttribution {
  try {
    const raw = localStorage.getItem(ATTR_KEY);
    return raw ? (JSON.parse(raw) as StoredAttribution) : {};
  } catch {
    return {};
  }
}

function invokeTrack(body: Record<string, unknown>) {
  try {
    void Promise.resolve(supabase.functions?.invoke?.("track-funnel-event", { body })).catch(() => undefined);
  } catch {
    // tracking must never block navigation or checkout
  }
}

export function trackVisit(path: string, search: string) {
  const attr = captureAttributionFromUrl(search);
  const sessionId = getSessionId();
  const dedupeKey = `${VISIT_PREFIX}${sessionId}:${path}`;
  try {
    if (sessionStorage.getItem(dedupeKey)) return;
    sessionStorage.setItem(dedupeKey, "1");
  } catch {
    // proceed if sessionStorage unavailable
  }

  invokeTrack({
    event_type: "visit",
    visitor_id: getVisitorId(),
    session_id: sessionId,
    path: path.slice(0, 120),
    ...attr,
  });
}

export function trackCtaClick(plan: string, ctaKind: "trial" | "direct" | "vsl", path: string) {
  const attr = readStoredAttribution();
  invokeTrack({
    event_type: "cta_click",
    visitor_id: getVisitorId(),
    session_id: getSessionId(),
    path: path.slice(0, 120),
    plan: plan.slice(0, 40),
    cta_kind: ctaKind,
    ...attr,
  });
}

export function linkVisitorToUser(userId: string) {
  const visitorId = getVisitorId();
  const marker = `${userId}:${visitorId}`;
  try {
    if (localStorage.getItem(LINKED_KEY) === marker) return;
    localStorage.setItem(LINKED_KEY, marker);
  } catch {
    // ignore
  }
  const attr = readStoredAttribution();
  invokeTrack({
    event_type: "link_user",
    visitor_id: visitorId,
    session_id: getSessionId(),
    ...attr,
  });
}