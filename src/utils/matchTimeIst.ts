/**
 * Cricket listings use IST for wall-clock date/time so match start matches stadium/local listings
 * regardless of the device timezone. Unix `start_at` is still an absolute instant (UTC).
 */
export const MATCH_DISPLAY_TZ = "Asia/Kolkata";

/**
 * API often sends Unix time as seconds (`"1775727000"`). `new Date("1775727000")` does not
 * parse reliably — convert numeric seconds to epoch ms; values ≥ 1e12 are treated as ms.
 */
export function toEpochMs(raw: unknown): number | null {
  if (raw == null || raw === "") return null;
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return raw >= 1e12 ? raw : raw * 1000;
  }
  const s = String(raw).trim();
  if (/^\d+(\.\d+)?$/.test(s)) {
    const n = Number(s);
    if (!Number.isFinite(n) || n <= 0) return null;
    return n >= 1e12 ? n : n * 1000;
  }
  const t = new Date(s).getTime();
  return Number.isNaN(t) ? null : t;
}

function ymdInTz(ms: number, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(ms));
}

/** Same calendar date in India (for "Today" + grouping). */
export function isSameCalendarDayInIST(aMs: number, bMs: number): boolean {
  return ymdInTz(aMs, MATCH_DISPLAY_TZ) === ymdInTz(bMs, MATCH_DISPLAY_TZ);
}

export function formatMatchTimeIST(epochMs: number): string {
  return new Date(epochMs).toLocaleTimeString("en-IN", {
    timeZone: MATCH_DISPLAY_TZ,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

/** Short date for cards, or "Today" when the match day is today in IST. */
export function formatMatchDateShortIST(epochMs: number, nowMs = Date.now()): string {
  if (isSameCalendarDayInIST(epochMs, nowMs)) {
    return "Today";
  }
  return new Date(epochMs).toLocaleDateString("en-IN", {
    timeZone: MATCH_DISPLAY_TZ,
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Section header style: "Today" or "MON, APR 13, 2026" (IST). */
export function formatMatchGroupDateLabelIST(epochMs: number, nowMs = Date.now()): string {
  if (isSameCalendarDayInIST(epochMs, nowMs)) {
    return "Today";
  }
  const dt = new Date(epochMs);
  const w = dt
    .toLocaleDateString("en-US", {
      timeZone: MATCH_DISPLAY_TZ,
      weekday: "short",
    })
    .toUpperCase();
  const rest = dt
    .toLocaleDateString("en-US", {
      timeZone: MATCH_DISPLAY_TZ,
      month: "short",
      day: "2-digit",
      year: "numeric",
    })
    .toUpperCase();
  return `${w}, ${rest}`;
}
