import type { LiveMatch } from "../../components/LiveMatchCard";
import type { CurrentScoreCardData, InningsType, PlayerData } from "../../../../../utils/types";
import type {
  BattingRow,
  BowlingRow,
  FallOfWicketRow,
  PartnershipRow,
} from "../matchMappers";
import {
  battingRowsFromInningsBlob,
  bowlingRowsFromInningsBlob,
  extractBattingRowsForInning,
  fallOfWicketsFromInningsBlob,
  flattenInningsApiShape,
  humanizePlayerCacheKey,
  inningsToScoreString,
  keysLooselyEqual,
  partnershipsFromInningsBlob,
} from "../matchMappers";

export function getChronologicalInnings(card: CurrentScoreCardData): {
  first: InningsType;
  second: InningsType;
  firstLetter: "a" | "b";
  secondLetter: "a" | "b";
} {
  if (card.first_batting === "a") {
    return {
      first: card.a,
      second: card.b,
      firstLetter: "a",
      secondLetter: "b",
    };
  }
  return {
    first: card.b,
    second: card.a,
    firstLetter: "b",
    secondLetter: "a",
  };
}

export function getUnmatchedItems(
  battingOrder: string[] | undefined,
  playingXi: string[] | undefined,
): string[] {
  if (!playingXi?.length) return [];
  const batted = new Set(battingOrder ?? []);
  return playingXi.filter((id) => id && !batted.has(id));
}

export function resolvePlayerName(key: string, players: PlayerData[]): string {
  const cleanKey = stripWrappingQuotes(key);
  const m = players.find(
    (p) => {
      const rec = p as Record<string, unknown>;
      const candidates = [
        p.key,
        rec.player_key,
        rec.id,
        rec._id,
      ]
        .map((v) => String(v ?? "").trim())
        .filter(Boolean);
      return candidates.some(
        (candidate) =>
          candidate === cleanKey || keysLooselyEqual(candidate, cleanKey),
      );
    },
  );
  return m?.name ? String(m.name) : humanizePlayerCacheKey(cleanKey);
}

function stripWrappingQuotes(value: string): string {
  const s = String(value ?? "").trim();
  if (s.length >= 2) {
    const first = s.charAt(0);
    const last = s.charAt(s.length - 1);
    if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
      return s.slice(1, -1).trim();
    }
  }
  return s;
}

function fowPlayerDisplayName(raw: string | undefined, players: PlayerData[]): string {
  const clean = stripWrappingQuotes(raw ?? "");
  if (!clean) return "—";
  const resolved = resolvePlayerName(clean, players);
  if (resolved && resolved !== clean) return resolved;
  return clean
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function formatExtrasLine(inn: InningsType | undefined): string {
  if (!inn || typeof inn !== "object") return "0";
  const o = inn as Record<string, unknown>;
  const er = o.extra_runs;
  if (er && typeof er === "object") {
    const e = er as Record<string, unknown>;
    return `${e.extra ?? 0} (b ${e.bye ?? 0}, lb ${e.leg_bye ?? 0}, w ${e.wide ?? 0}, nb ${e.no_ball ?? 0}, p ${e.penalty ?? 0})`;
  }
  const extras = o.extras ?? o.extras_total;
  if (extras != null) return String(extras);
  return "0";
}

export function inningHasScorecardContent(inn: InningsType | undefined): boolean {
  if (!inn) return false;
  const s = String((inn as Record<string, unknown>).score_str ?? "").trim();
  if (s && s !== "—") return true;
  if (battingRowsFromInningsBlob(inn).length > 0) return true;
  if (bowlingRowsFromInningsBlob(inn).length > 0) return true;
  const o = inn as Record<string, unknown>;
  if (Array.isArray(o.batting_order) && o.batting_order.length > 0) return true;
  return false;
}

/** Prefer innings blob; fallback to full scoreboard + letter for live merge. */
export function getBattingRowsForInnings(
  inn: InningsType | undefined,
  scoreboardRaw: unknown,
  scoreCard: CurrentScoreCardData | undefined,
  letter: "a" | "b",
): BattingRow[] {
  const direct = battingRowsFromInningsBlob(inn);
  if (direct.length) return direct;
  return extractBattingRowsForInning(scoreboardRaw, scoreCard, letter);
}

export function getBowlingRowsForInnings(
  inn: InningsType | undefined,
  scoreboardRaw: unknown,
  letter: "a" | "b",
): BowlingRow[] {
  const direct = bowlingRowsFromInningsBlob(inn);
  if (direct.length) return direct;
  if (!scoreboardRaw || typeof scoreboardRaw !== "object") return [];
  const r = scoreboardRaw as Record<string, unknown>;
  const blob = letter === "a" ? r.a : r.b;
  return bowlingRowsFromInningsBlob(blob);
}

function formatBattingInteger(raw: string): string {
  const n = parseFloat(String(raw).replace(/,/g, ""));
  if (!Number.isFinite(n)) return String(raw ?? "—").trim() || "—";
  return String(Math.round(n));
}

function formatBattingSr(raw: string): string {
  const n = parseFloat(String(raw).replace(/,/g, ""));
  if (!Number.isFinite(n)) return String(raw ?? "—").trim() || "—";
  return n.toFixed(2);
}

/** Mobile table: show whole SR when it is effectively an integer (matches common scorecards). */
function formatBattingSrDisplay(raw: string): string {
  const n = parseFloat(String(raw).replace(/,/g, ""));
  if (!Number.isFinite(n)) return String(raw ?? "—").trim() || "—";
  const rounded = Math.round(n);
  if (Math.abs(n - rounded) < 0.001) return String(rounded);
  return n.toFixed(2);
}

/** Batting row keys match `scoreCardBattingHeader` (`status` = dismissal line only). */
export function battingRowToCricRow(r: BattingRow): Record<string, string> {
  const dismissed = Boolean(r.dismissal?.trim());
  return {
    id: r.id,
    playerId: r.id,
    player: [r.name, r.roles].filter(Boolean).join(" ").trim(),
    status: dismissed ? String(r.dismissal).trim() : "",
    is_striker: r.isStriker && !dismissed ? "1" : "",
    runs: formatBattingInteger(r.runs),
    balls: formatBattingInteger(r.balls),
    fours: formatBattingInteger(r.fours),
    sixes: formatBattingInteger(r.sixes),
    strike_rate: formatBattingSr(r.sr),
    chev: "›",
  };
}

/** When the feed has no batting lines yet, show an empty mobile batting table (no dummy rows). */
export function getPlaceholderMobileBattingRows(): Record<string, string>[] {
  return [];
}

/**
 * Mobile batting: **Batter** column stacks name (link blue) + dismissal / not out (muted), then R | B | 4s | 6s | SR.
 * `rowIndex` suffix keeps list keys unique when the same player appears more than once.
 */
export function battingRowToMobileBattingRow(
  r: BattingRow,
  rowIndex = 0,
): Record<string, string> {
  const dismissed = Boolean(r.dismissal?.trim());
  const pid = String(r.id ?? "").trim() || `unknown-${rowIndex}`;
  return {
    id: `${pid}-${rowIndex}`,
    playerId: pid,
    batter: String(r.name ?? "").trim(),
    status: dismissed ? String(r.dismissal).trim() : "not out",
    markCaptain: "",
    markWk: "",
    is_striker: r.isStriker && !dismissed ? "1" : "",
    runs: formatBattingInteger(r.runs),
    balls: formatBattingInteger(r.balls),
    fours: formatBattingInteger(r.fours),
    sixes: formatBattingInteger(r.sixes),
    strike_rate: formatBattingSrDisplay(r.sr),
  };
}

/** Bowling row keys match `scoreCardBowlingHeader` `value` fields. */
export function bowlingRowToCricRow(
  r: BowlingRow,
  rowIndex = 0,
): Record<string, string> {
  const pid = String(r.id ?? "").trim() || `bowl-${rowIndex}`;
  return {
    id: `${pid}-${rowIndex}`,
    playerId: pid,
    player: r.name,
    isCurrentBowler: r.isCurrentBowler ? "1" : "",
    overs: r.overs,
    maiden_overs: r.maidens,
    runs: r.runs,
    wickets: r.wickets,
    economy: r.economy,
  };
}

/** Fall-of-wicket rows: `player`, `score`, `overs` per `scoreCardWicketHeader`. */
export function fowRowsForTable(
  rows: FallOfWicketRow[],
  players: PlayerData[] = [],
): Record<string, string>[] {
  return rows.map((r, i) => {
    const playerName = fowPlayerDisplayName(r.batsman || r.text, players);
    if (r.batsman && (r.scoreAt != null || r.over != null)) {
      return {
        id: `${r.id}-${i}`,
        player: playerName,
        playerId: "",
        score: r.scoreAt ?? "—",
        overs: r.over ?? "—",
      };
    }
    return {
      id: `${r.id}-${i}`,
      player: playerName,
      playerId: "",
      score: "—",
      overs: "—",
    };
  });
}

/** Match-detail FOW entries → `CustomScoreCard` / `scoreCardWicketHeader` row shape. */
export type MatchDetailFallEntry = {
  player: string;
  score: string;
  over: string;
  wicketNumber: number;
};

export function matchDetailFallRowsToFowTable(
  rows: MatchDetailFallEntry[],
  players: PlayerData[] = [],
): Record<string, string>[] {
  return rows.map((r, i) => ({
    id: `md-fow-${r.wicketNumber}-${i}`,
    playerId: "",
    player: fowPlayerDisplayName(r.player, players),
    score: r.score,
    overs: r.over,
  }));
}

/** Match-detail batting row → `MobileBattingScoreTable` row shape. */
export function matchDetailBattingToMobileRow(
  r: {
    id: string;
    batter: string;
    runs: number;
    balls: number;
    fours: number;
    sixes: number;
    strike_rate: number;
    status: string;
  },
  rowIndex = 0,
): Record<string, string> {
  const pid = String(r.id ?? "").trim() || `md-${rowIndex}`;
  return {
    id: `${pid}-${rowIndex}`,
    playerId: pid,
    batter: r.batter,
    status: r.status,
    markCaptain: "",
    markWk: "",
    is_striker: "",
    runs: formatBattingInteger(String(r.runs)),
    balls: formatBattingInteger(String(r.balls)),
    fours: formatBattingInteger(String(r.fours)),
    sixes: formatBattingInteger(String(r.sixes)),
    strike_rate: formatBattingSrDisplay(String(r.strike_rate)),
  };
}

export function partnershipRowToTable(r: PartnershipRow): Record<string, string> {
  return {
    id: r.id,
    player1: r.player1Name,
    player2: r.player2Name,
    player1Id: r.player1Key ?? "",
    player2Id: r.player2Key ?? "",
    partnerShipRun: `${r.runs}(${r.balls})`,
  };
}

export function formatScoreboardHeaderScore(inn: InningsType | undefined): string {
  if (!inn) return "—";
  const raw = inningsToScoreString(inn);
  const normalized = raw.replace(/\//g, "-");
  const o = inn as Record<string, unknown>;
  const ov = o.overs ?? o.overs_str ?? o.over ?? "";
  const ovStr = String(ov).trim();
  if (ovStr) return `${normalized} (${ovStr} Ov)`;
  return normalized;
}

/** Runs/wickets only for chip selectors (no overs / run summary). */
export function formatInningsChipScore(inn: InningsType | undefined): string {
  if (!inn) return "—";
  const o = flattenInningsApiShape(inn);
  const runsRaw = o.runs ?? o.total_runs ?? o.score_runs;
  const wkRaw = o.wickets ?? o.wk;
  const runs =
    runsRaw != null && runsRaw !== "" ? Number(runsRaw) : Number.NaN;
  const wk =
    wkRaw != null && wkRaw !== "" ? Number(wkRaw) : Number.NaN;
  if (Number.isFinite(runs) && Number.isFinite(wk)) {
    return `${runs}-${wk}`;
  }
  const raw = inningsToScoreString(inn).trim();
  const mSlash = raw.match(/^(\d+)\s*\/\s*(\d+)/);
  if (mSlash) return `${mSlash[1]}-${mSlash[2]}`;
  const mDash = raw.match(/^(\d+)\s*-\s*(\d+)/);
  if (mDash) return `${mDash[1]}-${mDash[2]}`;
  const head = raw.replace(/\//g, "-").split(/\s+/)[0];
  if (head && /^\d+-\d+$/.test(head)) return head;
  return head && head !== "—" ? head : "—";
}

export function computeInningsRunRate(inn: InningsType | undefined): string | null {
  if (!inn || typeof inn !== "object") return null;
  const o = flattenInningsApiShape(inn);
  if (o.run_rate != null && !Number.isNaN(Number(o.run_rate))) {
    return Number(o.run_rate).toFixed(2);
  }
  if (o.rr != null) return String(o.rr);
  const runs = Number(o.runs ?? o.total_runs ?? o.score_runs);
  const ballsCount = Number(o.balls);
  if (
    runs > 0 &&
    Number.isFinite(ballsCount) &&
    ballsCount > 0 &&
    !Number.isNaN(ballsCount)
  ) {
    return ((runs / ballsCount) * 6).toFixed(2);
  }
  const oversStr = String(o.overs ?? "0");
  const m = oversStr.match(/^(\d+)\.(\d+)$|^(\d+)$/);
  if (!m || !runs) return null;
  let balls = 0;
  if (m[1] != null && m[2] != null) {
    balls = Number(m[1]) * 6 + Number(m[2]);
  } else if (m[3] != null) {
    balls = Number(m[3]) * 6;
  }
  if (!balls) return null;
  return ((runs / balls) * 6).toFixed(2);
}

export function formatInningsTotalLine(inn: InningsType | undefined): string {
  const score = inningsToScoreString(inn).replace(/\//g, "-");
  const o = (inn ?? {}) as Record<string, unknown>;
  const overs = String(o.overs ?? o.overs_str ?? "").trim();
  const rr = computeInningsRunRate(inn);
  /** Overs usually already appear in `score` (e.g. `100-10 in 18.3`); avoid duplicating `(18,3 Overs, …)` before RR. */
  if (rr) return `${score} (RR: ${rr})`;
  if (overs) return `${score} (${overs} Overs)`;
  return score;
}

export function getInningsCaptainKeeperKeys(inn: InningsType | undefined): {
  captain?: string;
  keeper?: string;
} {
  if (!inn || typeof inn !== "object") return {};
  const o = inn as Record<string, unknown>;
  const cap = o.captain ?? o.captain_key;
  const kep = o.keeper ?? o.wicket_keeper_key ?? o.wk;
  const captain =
    typeof cap === "string"
      ? cap
      : cap && typeof cap === "object" && cap !== null && "key" in cap
        ? String((cap as { key?: string }).key ?? "")
        : "";
  const keeper =
    typeof kep === "string"
      ? kep
      : kep && typeof kep === "object" && kep !== null && "key" in kep
        ? String((kep as { key?: string }).key ?? "")
        : "";
  return {
    captain: captain || undefined,
    keeper: keeper || undefined,
  };
}

export function getPowerplayRows(inn: InningsType | undefined): {
  label: string;
  overs: string;
  runs: string;
}[] {
  if (!inn || typeof inn !== "object") return [];
  const o = inn as Record<string, unknown>;
  const raw = o.powerplays ?? o.powerplay;
  if (!Array.isArray(raw)) return [];
  return raw.map((x, i) => {
    const p = x as Record<string, unknown>;
    return {
      label: String(p.name ?? p.type ?? p.label ?? `Mandatory ${i + 1}`),
      overs: String(p.overs ?? p.overs_range ?? p.over ?? "—"),
      runs: String(p.runs ?? "—"),
    };
  });
}

export function getScoreBreakupRows(
  inn: InningsType | undefined,
): Record<string, string>[] {
  if (!inn || typeof inn !== "object") return [];
  const o = inn as Record<string, unknown>;
  const raw = o.score_breakup_detail;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return [];
  const detail = raw as Record<string, unknown>;
  const rows = [
    { id: "ones", label: "1s", countKey: "ones", runValue: 1 },
    { id: "twos", label: "2s", countKey: "twos", runValue: 2 },
    { id: "threes", label: "3s", countKey: "threes", runValue: 3 },
    { id: "fours", label: "4s", countKey: "fours", runValue: 4 },
    { id: "sixes", label: "6s", countKey: "sixes", runValue: 6 },
  ]
    .map((row) => {
      const count = Number(detail[row.countKey] ?? 0);
      if (!Number.isFinite(count) || count <= 0) return null;
      return {
        id: `score-breakup-${row.id}`,
        label: row.label,
        count: String(count),
        runs: String(count * row.runValue),
      };
    })
    .filter(Boolean) as Record<string, string>[];

  const fourBoundaries = Number(detail.four_boundaries ?? 0);
  const sixBoundaries = Number(detail.six_boundaries ?? 0);
  const totalBoundaries =
    (Number.isFinite(fourBoundaries) ? fourBoundaries : 0) +
    (Number.isFinite(sixBoundaries) ? sixBoundaries : 0);
  if (totalBoundaries > 0) {
    rows.push({
      id: "score-breakup-boundaries",
      label: "Boundaries",
      count: String(totalBoundaries),
      runs: String(
        (Number(detail.fours ?? 0) || 0) * 4 +
          (Number(detail.sixes ?? 0) || 0) * 6,
      ),
    });
  }
  return rows;
}

export function getDidNotBatLabels(
  inn: InningsType | undefined,
  players: PlayerData[],
): { playerName: string; playerId: string }[] {
  if (!inn || typeof inn !== "object") return [];
  const o = inn as Record<string, unknown>;
  const order = Array.isArray(o.batting_order)
    ? (o.batting_order as string[])
    : [];
  const xi = Array.isArray(o.playing_xi) ? (o.playing_xi as string[]) : [];
  const unmatched = getUnmatchedItems(order, xi);
  return unmatched.map((id) => ({
    playerId: id,
    playerName: resolvePlayerName(id, players),
  }));
}

function orderIndexFrom(
  ids: string[],
): (key: string) => number | undefined {
  const orderIndex = new Map<string, number>();
  ids.forEach((id, idx) => {
    orderIndex.set(id.trim().toLowerCase(), idx);
  });
  return (key: string): number | undefined => {
    const k = key.trim().toLowerCase();
    let idx = orderIndex.get(k);
    if (idx !== undefined) return idx;
    for (const [orderKey, oi] of orderIndex) {
      if (orderKey.includes(k) || k.includes(orderKey)) {
        return oi;
      }
    }
    return undefined;
  };
}

export function sortBattingRowsByOrder(
  rows: BattingRow[],
  battingOrder: string[] | undefined,
): BattingRow[] {
  if (!battingOrder?.length || !rows.length) return rows;
  const rank = orderIndexFrom(battingOrder);
  return [...rows].sort((a, b) => {
    const aIdx = rank(a.id);
    const bIdx = rank(b.id);
    if (aIdx !== undefined && bIdx !== undefined) return aIdx - bIdx;
    if (aIdx !== undefined) return -1;
    if (bIdx !== undefined) return 1;
    return 0;
  });
}

export function sortMobileRowsByOrder(
  rows: Record<string, string>[],
  battingOrder: string[] | undefined,
): Record<string, string>[] {
  if (!battingOrder?.length || !rows.length) return rows;
  const rank = orderIndexFrom(battingOrder);
  return [...rows].sort((a, b) => {
    const aIdx = rank(a.id ?? "");
    const bIdx = rank(b.id ?? "");
    if (aIdx !== undefined && bIdx !== undefined) return aIdx - bIdx;
    if (aIdx !== undefined) return -1;
    if (bIdx !== undefined) return 1;
    return 0;
  });
}

export function getFallOfWicketsRows(inn: InningsType | undefined): FallOfWicketRow[] {
  return fallOfWicketsFromInningsBlob(inn);
}

export function getPartnershipRows(inn: InningsType | undefined, players: PlayerData[]) {
  return partnershipsFromInningsBlob(inn, players);
}

/** Short team code for header from innings `team_key` or `code`. */
export function getTeamLabelForInnings(
  inn: InningsType | undefined,
  match: LiveMatch,
): string {
  if (!inn || typeof inn !== "object") return "—";
  const o = inn as Record<string, unknown>;
  const tk = String(o.team_key ?? o.batting_team ?? "").trim();
  if (match.team1Key && tk && (tk === match.team1Key || tk.includes(match.team1Key))) {
    return match.teamA.short || match.teamA.code || "—";
  }
  if (match.team2Key && tk && (tk === match.team2Key || tk.includes(match.team2Key))) {
    return match.teamB.short || match.teamB.code || "—";
  }
  const c = String(o.code ?? o.short_name ?? "").trim();
  if (c) return c;
  return match.teamA.short;
}
