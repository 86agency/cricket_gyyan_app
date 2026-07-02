export type ParsedRunRate = {
  x: number[];
  y0: number[];
  y1: number[];
  w0: number[];
  w1: number[];
  c0: string;
  c1: string;
  chip0: string;
  chip1: string;
  /** Full team display name; falls back to chip when API only sends a code. */
  name0: string;
  name1: string;
  xAxisLabel: string;
  yAxisLabel: string;
};

function asRecord(o: unknown): Record<string, unknown> {
  return o && typeof o === "object" ? (o as Record<string, unknown>) : {};
}

function str(v: unknown): string {
  return v != null && String(v).trim() !== "" ? String(v).trim() : "";
}

function toNumArray(v: unknown): number[] {
  if (!Array.isArray(v)) return [];
  return v.map((x) => Number(x)).filter((n) => Number.isFinite(n));
}

export function parseRunRateRaw(
  raw: unknown,
  defaultYAxisLabel = "Run rate per over",
): ParsedRunRate | null {
  if (raw == null || typeof raw !== "object") return null;
  const top = asRecord(raw);
  const o =
    Array.isArray(top.x) || !top.data || typeof top.data !== "object"
      ? top
      : asRecord(top.data);
  const x = toNumArray(o.x);
  const yOuter = o.y;
  const wOuter = o.y2_wickets;
  const colors = o.y_colors;
  if (!x.length || !Array.isArray(yOuter) || yOuter.length < 2) return null;
  const yArr = yOuter as unknown[];
  const y0 = toNumArray(yArr[0]);
  const y1 = toNumArray(yArr[1]);
  if (!y0.length && !y1.length) return null;
  const wArr = Array.isArray(wOuter) ? (wOuter as unknown[]) : [];
  const w0 = Array.isArray(wArr[0]) ? toNumArray(wArr[0]) : [];
  const w1 = Array.isArray(wArr[1]) ? toNumArray(wArr[1]) : [];
  const c0 =
    (Array.isArray(colors) && str(colors[0])) ||
    "#166534";
  const c1 =
    (Array.isArray(colors) && str(colors[1])) ||
    "#0b1b4b";
  const fb = asRecord(o.first_bat_team);
  const fbo = asRecord(o.first_bowl_team);
  const code0 = str(fb.code) || str(fb.name) || "Team 1";
  const code1 = str(fbo.code) || str(fbo.name) || "Team 2";
  const dl = o.data_label;
  /** Short labels for filter chips (prefer ICC-style codes). */
  const chip0 = code0 || (Array.isArray(dl) && str(dl[0])) || "A";
  const chip1 = code1 || (Array.isArray(dl) && str(dl[1])) || "B";
  /** Full team names (preferred for tooltips); falls back to chip when name is missing. */
  const name0 = str(fb.name) || chip0;
  const name1 = str(fbo.name) || chip1;
  return {
    x,
    y0,
    y1,
    w0,
    w1,
    c0,
    c1,
    chip0,
    chip1,
    name0,
    name1,
    xAxisLabel: str(o.x_axis_label) || "Overs",
    yAxisLabel: str(o.y_axis_label) || defaultYAxisLabel,
  };
}

/** Worm chart API uses the same envelope as run-rate (`x`, `y`, `y2_wickets`, `y_colors`, …). */
export function parseWormChartRaw(raw: unknown): ParsedRunRate | null {
  return parseRunRateRaw(raw, "Runs");
}

/** Manhattan (runs per over) uses the same envelope. */
export function parseManhattanChartRaw(raw: unknown): ParsedRunRate | null {
  return parseRunRateRaw(raw, "Runs");
}
