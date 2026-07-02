/**
 * Shared series list parsing (Browse Series screen + Home standings chips).
 */

export type BrowseSeriesItem = {
  id: string;
  title: string;
  subtitle: string;
  dateLabel: string;
  genderBadge: string | null;
  section: string;
  raw: any;
};

export const extractSeriesRows = (input: any): any[] => {
  if (!input) return [];
  if (Array.isArray(input)) return input;
  if (Array.isArray(input?.tournaments)) return input.tournaments;
  if (Array.isArray(input?.series)) return input.series;
  if (Array.isArray(input?.data)) return input.data;
  if (Array.isArray(input?.items)) return input.items;
  return [];
};

/** e.g. "01 Jul 2026" to match reference cards */
const formatSeriesDate = (v: any): string | null => {
  if (v == null || v === "") return null;
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v.trim())) {
    const d = new Date(v.trim());
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    }
  }
  const n = Number(v);
  const d =
    !Number.isNaN(n) && String(v).length < 13
      ? new Date(n * 1000)
      : new Date(v);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const dateRangeLabel = (t: any): string => {
  const a =
    formatSeriesDate(t?.start_date) ||
    formatSeriesDate(t?.start) ||
    formatSeriesDate(t?.from) ||
    formatSeriesDate(t?.date_start);
  const b =
    formatSeriesDate(t?.end_date) ||
    formatSeriesDate(t?.end) ||
    formatSeriesDate(t?.to) ||
    formatSeriesDate(t?.date_end);
  if (a && b) return `${a} - ${b}`;
  if (a) return a;
  if (typeof t?.date_range === "string") return t.date_range;
  return "Dates TBA";
};

function seriesSubtitleLine(t: any): string {
  const short = String(t?.short_name ?? "").trim();
  if (short) return short;
  const comp = t?.competition;
  if (comp && typeof comp === "object") {
    const code = String((comp as { code?: string }).code ?? "").trim();
    const cname = String((comp as { name?: string }).name ?? "").trim();
    if (code) return code;
    if (cname) return cname;
  }
  return String(t?.tournament_key ?? t?.key ?? "").trim() || "";
}

function genderBadgeFromRaw(t: any): string | null {
  const g = String(t?.gender ?? "")
    .trim()
    .toLowerCase();
  if (g === "male" || g === "men" || g === "m") return "Men's";
  if (g === "female" || g === "women" || g === "f" || g === "w") {
    return "Women's";
  }
  return null;
}

const sectionTitleFor = (t: any): string => {
  return (
    t?.region ||
    t?.group ||
    t?.category_name ||
    t?.tournament_category ||
    t?.league_name ||
    "Series"
  );
};

export function normalizeSeries(input: any): BrowseSeriesItem[] {
  const rows = extractSeriesRows(input);
  return rows.map((t: any, index: number) => {
    const id = String(
      t?.key ||
        t?.tournament_key ||
        t?._id ||
        t?.id ||
        `${t?.name || "series"}-${index}`,
    );
    const title =
      String(
        t?.name ||
          t?.title ||
          t?.tournament_name ||
          t?.short_name ||
          "Series",
      ).trim() || "Series";
    const subtitle = seriesSubtitleLine(t);
    return {
      id,
      title,
      subtitle,
      dateLabel: dateRangeLabel(t),
      genderBadge: genderBadgeFromRaw(t),
      section: sectionTitleFor(t),
      raw: t,
    };
  });
}

/**
 * Multi-team tournaments (league/group/round-robin formats) have a real
 * points table — IPL, T20 Blast, ICC events, BBL, etc. Bilateral series
 * (e.g. "BAN vs PAK 2026", "NZ-W vs ENG-W") don't, so we hide them from
 * the Home → Standings chip rail.
 *
 * Heuristics, in order of trust:
 *  1. Explicit competition type/format fields, when the API exposes them.
 *  2. `competition.code` matches known league codes (IPL, T20BL, etc.).
 *  3. Fallback string pattern: bilateral series are usually named
 *     "X vs Y …" — anything with a `" vs "` token is treated as bilateral.
 */
const KNOWN_TOURNAMENT_CODES = new Set([
  "IPL",
  "IPLT20",
  "BBL",
  "PSL",
  "CPL",
  "T20BL",
  "T20BLAST",
  "VITT20",
  "VITT20BLAST",
  "CWCL",
  "CWCLT",
  "WBBL",
  "WPL",
  "SA20",
  "ILT20",
  "LPL",
  "MLC",
  "HUNDRED",
  "ASIACUP",
  "WC",
  "T20WC",
  "ODIWC",
]);

const TOURNAMENT_TYPE_HINTS = [
  "league",
  "tournament",
  "league_cup",
  "group",
  "round_robin",
  "domestic",
  "franchise",
  "icc",
];

const BILATERAL_HINTS = ["bilateral", "tour", "series_tour", "h2h"];

function readRawString(raw: any, keys: string[]): string {
  if (!raw || typeof raw !== "object") return "";
  for (const key of keys) {
    const value = (raw as Record<string, unknown>)[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

export function hasPointsTable(item: BrowseSeriesItem): boolean {
  const raw = item.raw ?? {};

  /** Explicit "bilateral" hints win — never treat these as having a table. */
  const typeStr = readRawString(raw, [
    "competition_type",
    "tournament_type",
    "series_type",
    "format_type",
    "type",
  ]).toLowerCase();
  if (typeStr && BILATERAL_HINTS.some((hint) => typeStr.includes(hint))) {
    return false;
  }
  if (typeStr && TOURNAMENT_TYPE_HINTS.some((hint) => typeStr.includes(hint))) {
    return true;
  }

  const comp =
    raw?.competition && typeof raw.competition === "object"
      ? (raw.competition as Record<string, unknown>)
      : null;
  if (comp) {
    const code = String(comp.code ?? "").trim().toUpperCase();
    if (code && KNOWN_TOURNAMENT_CODES.has(code)) return true;
    const compType = String(comp.type ?? "").trim().toLowerCase();
    if (compType && BILATERAL_HINTS.some((hint) => compType.includes(hint))) {
      return false;
    }
    if (compType && TOURNAMENT_TYPE_HINTS.some((hint) => compType.includes(hint))) {
      return true;
    }
  }

  /** Number-of-teams signal: anything with > 2 teams is multi-team. */
  const teamsCount =
    typeof raw?.teams_count === "number"
      ? raw.teams_count
      : Array.isArray(raw?.teams)
        ? raw.teams.length
        : undefined;
  if (typeof teamsCount === "number" && teamsCount > 2) return true;
  if (typeof teamsCount === "number" && teamsCount > 0 && teamsCount <= 2) {
    return false;
  }

  /**
   * String fallback: bilateral series are typically named like
   * `"BAN vs PAK 2026"` or `"NZ-W vs ENG-W"`. The `" vs "` token (with
   * surrounding whitespace) is a reliable filter — multi-team titles
   * like "Indian Premier League" or "T20 Blast" never contain it.
   */
  const candidates = [
    item.title,
    item.subtitle,
    readRawString(raw, ["short_name", "name", "title", "tournament_name"]),
  ];
  const hasVs = candidates.some((s) => / vs /i.test(s ?? ""));
  if (hasVs) return false;

  /** Default: keep it. Better to show extra chips than to hide an IPL/ICC tournament we don't recognise. */
  return true;
}

/** Short label for home standings tournament pills. */
export function standingsChipLabel(item: BrowseSeriesItem): string {
  const raw = item.raw;
  const short = String(raw?.short_name ?? "").trim();
  if (short) {
    return short.length > 14 ? `${short.slice(0, 13)}…` : short;
  }
  const comp = raw?.competition;
  if (comp && typeof comp === "object") {
    const code = String((comp as { code?: string }).code ?? "").trim();
    if (code) {
      const u = code.toUpperCase();
      return u.length > 12 ? `${u.slice(0, 11)}…` : u;
    }
  }
  const title = item.title.trim();
  if (title.length <= 14) return title;
  return `${title.slice(0, 13)}…`;
}
