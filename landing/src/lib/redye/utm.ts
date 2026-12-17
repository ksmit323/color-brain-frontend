import { extractUtmParams, type UtmParams } from "./payload.ts";

export const REDYE_UTM_STORAGE_KEY = "cb_redye_utm_v1" as const;

export type UtmStorage = Pick<Storage, "getItem" | "setItem">;

const UTM_PARAM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "gclid",
] as const;

export const EMPTY_UTM_PARAMS: UtmParams = {
  utm_source: null,
  utm_medium: null,
  utm_campaign: null,
  utm_content: null,
  utm_term: null,
  gclid: null,
};

// In-memory snapshot keeps initial landing UTMs alive when sessionStorage is blocked.
let capturedUtmSnapshot: UtmParams | null = null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readTrimmedString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function getBrowserSessionStorage(): UtmStorage | null {
  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      return window.sessionStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function parseStoredUtmParams(raw: string): UtmParams | null {
  let decoded: unknown;
  try {
    decoded = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(decoded)) return null;
  const utm: UtmParams = {
    utm_source: readTrimmedString(decoded.utm_source),
    utm_medium: readTrimmedString(decoded.utm_medium),
    utm_campaign: readTrimmedString(decoded.utm_campaign),
    utm_content: readTrimmedString(decoded.utm_content),
    utm_term: readTrimmedString(decoded.utm_term),
    gclid: readTrimmedString(decoded.gclid),
  };
  return hasAnyUtmParams(utm) ? utm : null;
}

function readStoredUtmParams(storage: UtmStorage | null): UtmParams | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(REDYE_UTM_STORAGE_KEY);
    return raw ? parseStoredUtmParams(raw) : null;
  } catch {
    return null;
  }
}

function writeStoredUtmParams(
  storage: UtmStorage | null,
  utm: UtmParams,
): void {
  if (!storage) return;
  try {
    storage.setItem(REDYE_UTM_STORAGE_KEY, JSON.stringify(utm));
  } catch {
    // Storage blocks are non-fatal; capturedUtmSnapshot preserves the current tab's UTMs.
  }
}

/**
 * Returns true if any UTM parameter or `gclid` is populated.
 *
 * Example: `hasAnyUtmParams(extractUtmParams("?gclid=abc"))` -> `true`
 */
export function hasAnyUtmParams(utm: UtmParams): boolean {
  return UTM_PARAM_KEYS.some((key) => utm[key] !== null);
}

/**
 * Captures UTMs from `searchOrUrl` on page load and persists them to `sessionStorage`.
 * Any landing URL with UTMs overwrites the prior session entry completely so stale
 * `gclid` or `utm_content` tags never leak across ad clicks in the same tab.
 *
 * Example: `captureUtmParams(window.location.search)`
 */
export function captureUtmParams(
  searchOrUrl: string,
  storage: UtmStorage | null = getBrowserSessionStorage(),
): UtmParams {
  const fromUrl = extractUtmParams(searchOrUrl);
  if (hasAnyUtmParams(fromUrl)) {
    capturedUtmSnapshot = fromUrl;
    writeStoredUtmParams(storage, fromUrl);
    return fromUrl;
  }
  const persisted = readStoredUtmParams(storage);
  if (persisted) {
    capturedUtmSnapshot = persisted;
    return persisted;
  }
  return capturedUtmSnapshot ?? EMPTY_UTM_PARAMS;
}

/**
 * Resolves the active UTM/gclid tags for form submission, preferring the current URL
 * and falling back to `sessionStorage` or the in-memory initial-load snapshot.
 *
 * Example: `resolveUtmParams(window.location.search)`
 */
export function resolveUtmParams(
  searchOrUrl: string,
  storage: UtmStorage | null = getBrowserSessionStorage(),
): UtmParams {
  const fromUrl = extractUtmParams(searchOrUrl);
  if (hasAnyUtmParams(fromUrl)) return fromUrl;
  return (
    readStoredUtmParams(storage) ?? capturedUtmSnapshot ?? EMPTY_UTM_PARAMS
  );
}

/**
 * Serializes populated UTM/gclid tags into a leading-`?` query string, or `""` when empty.
 *
 * Example: `serializeUtmParams({ ...EMPTY_UTM_PARAMS, utm_content: "a-en" })` -> `"?utm_content=a-en"`
 */
export function serializeUtmParams(utm: UtmParams): string {
  const params = new URLSearchParams();
  for (const key of UTM_PARAM_KEYS) {
    const value = utm[key];
    if (value !== null) params.set(key, value);
  }
  const encoded = params.toString();
  return encoded.length > 0 ? `?${encoded}` : "";
}

/**
 * Clears the in-memory UTM fallback snapshot (intended for test isolation).
 *
 * Example: `resetCapturedUtmSnapshot()`
 */
export function resetCapturedUtmSnapshot(): void {
  capturedUtmSnapshot = null;
}
