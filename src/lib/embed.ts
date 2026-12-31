/**
 * Embed / iframe integration helpers.
 *
 * CeeSolCalc can be embedded inside a parent site (Solar Supermarket).
 * Calculation results are pushed to the parent via postMessage, but ONLY to
 * origins explicitly allowed below. Nothing else is ever sent — no tokens,
 * no user data, no credentials.
 */

/** Add the production Solar Supermarket origin(s) here. */
export const ALLOWED_PARENT_ORIGINS: string[] = [
  // e.g. "https://solarsupermarket.ng",
];

/** Patterns accepted in addition to the explicit list (preview/staging hosts). */
const ALLOWED_ORIGIN_PATTERNS: RegExp[] = [
  /^https:\/\/([a-z0-9-]+\.)*solaraffairs\.xyz$/i,
  /^https:\/\/([a-z0-9-]+\.)*solarsupermarket\.[a-z.]+$/i,
  /^https:\/\/([a-z0-9-]+\.)*lovable\.app$/i,
  /^https:\/\/([a-z0-9-]+\.)*ceesolcalc\.xyz$/i,
  /^http:\/\/localhost(:\d+)?$/i,
];

export function isAllowedParentOrigin(origin: string): boolean {
  if (!origin || origin === "null") return false;
  if (ALLOWED_PARENT_ORIGINS.includes(origin)) return true;
  return ALLOWED_ORIGIN_PATTERNS.some((re) => re.test(origin));
}

/** Best-effort detection of the parent origin (referrer of the iframe). */
export function getParentOrigin(): string | null {
  if (typeof window === "undefined" || window.parent === window) return null;
  try {
    const ref = document.referrer;
    if (!ref) return null;
    const origin = new URL(ref).origin;
    return isAllowedParentOrigin(origin) ? origin : null;
  } catch {
    return null;
  }
}

export const RESULT_MESSAGE_TYPE = "CEESOLCALC_RESULT";
export const READY_MESSAGE_TYPE = "CEESOLCALC_READY";
export const HEIGHT_MESSAGE_TYPE = "CEESOLCALC_HEIGHT";

export interface CeeSolCalcResult {
  inverter: string;
  inverter_capacity: string;
  /** Recommended inverter size in watts. */
  inverter_watts: number;
  panel_quantity: number;
  panel_wattage: number;
  total_pv_capacity: string;
  battery_capacity: string;
  charge_controller: string;
  estimated_daily_energy: string;
  recommended_system: string;
}

export function postToParent(type: string, data?: unknown) {
  const target = getParentOrigin();
  if (!target) return;
  window.parent.postMessage({ type, data }, target);
}
