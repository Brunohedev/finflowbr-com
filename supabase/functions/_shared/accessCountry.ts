// Connection country for billing: Brazil (reais) or anything else (dollars).
// The IP comes from `cf-connecting-ip`, set by the edge network and not caller-controlled.
// It is sent only to look up the country code and is neither stored nor logged.
import { type Country, countryFromIpCountry } from "./subscriptionState.ts";

const LOOKUP_URL = "https://api.country.is/";
const LOOKUP_TIMEOUT_MS = 3000;

async function lookUpCountryCode(ip: string): Promise<string | null> {
  try {
    const response = await fetch(`${LOOKUP_URL}${encodeURIComponent(ip)}`, {
      signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS),
    });
    if (!response.ok) {
      await response.body?.cancel();
      return null;
    }
    const data = await response.json();
    return typeof data?.country === "string" ? data.country : null;
  } catch (_error) {
    return null;
  }
}

/** Any doubt (no address, lookup down, unknown answer) falls back to dollars. */
export async function accessCountry(req: Request): Promise<Country> {
  const ip = req.headers.get("cf-connecting-ip")?.trim();
  if (!ip || !/^[0-9a-fA-F:.]{3,45}$/.test(ip)) return "US";
  const code = await lookUpCountryCode(ip);
  if (code === null) console.log("[ACCESS-COUNTRY] lookup gave no country; dollars apply");
  return countryFromIpCountry(code);
}