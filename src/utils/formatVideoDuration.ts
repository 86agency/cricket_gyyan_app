/**
 * Single place to format video length for badges, lists, and detail rows.
 * Accepts total seconds (number / numeric string) or clock strings ("12:45", "1:02:03").
 */
export function formatDuration(
  input: string | number | null | undefined,
): string {
  if (input == null) return "—";
  if (typeof input === "number") {
    if (!Number.isFinite(input) || input < 0) return "—";
    return secondsToClock(Math.floor(input));
  }
  const s = String(input).trim();
  if (!s) return "—";
  if (s === "—" || s === "-") return "—";

  if (s.includes(":")) {
    return normalizeClockLabel(s);
  }

  const sec = Number(s);
  if (!Number.isFinite(sec) || sec < 0) return "—";
  if (!Number.isInteger(sec)) {
    return secondsToClock(Math.floor(sec));
  }
  return secondsToClock(sec);
}

function secondsToClock(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const sec = totalSeconds % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  }
  return `${m}:${String(sec).padStart(2, "0")}`;
}

function normalizeClockLabel(raw: string): string {
  const parts = raw.split(":").map((p) => p.trim());
  const nums = parts.map((p) => {
    const n = parseInt(p, 10);
    return Number.isFinite(n) ? n : NaN;
  });
  if (nums.some((n) => !Number.isFinite(n))) return raw;

  if (parts.length === 3) {
    const [h, m, sec] = nums;
    return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  }
  if (parts.length === 2) {
    const [m, sec] = nums;
    return `${m}:${String(sec).padStart(2, "0")}`;
  }
  return raw;
}
