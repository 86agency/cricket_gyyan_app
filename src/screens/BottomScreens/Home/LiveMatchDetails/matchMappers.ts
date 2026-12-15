import type { LiveMatch } from "../components/LiveMatchCard";
import type {
  BallByBallData,
  CurrentScoreCardData,
  InningsType,
  PlayerData,
} from "../../../../utils/types";

const emptyTeamBlock = () => ({
  key: "",
  code: "",
  name: "",
  alternate_name: "",
  alternate_code: "",
  gender_name: "",
  country_code: "",
});

export function toCurrentScoreCardData(
  matchKey: string,
  raw: unknown,
): CurrentScoreCardData | null {
  if (raw == null || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;

  const hasShape =
    r.a != null ||
    r.b != null ||
    r.match_key != null ||
    r.status != null ||
    r.players != null;
  if (!hasShape) return null;

  const fb = r.first_batting === "b" ? "b" : "a";

  const resultRaw =
    typeof r.result === "object" && r.result && !Array.isArray(r.result)
      ? (r.result as Record<string, unknown>)
      : null;
  const resultMsg =
    resultRaw && "msg" in resultRaw
      ? String(resultRaw.msg ?? "")
      : String(r.result ?? "");

  const resultBlock: CurrentScoreCardData["result"] = resultRaw
    ? { ...resultRaw, msg: resultMsg }
    : { msg: resultMsg };

  const otherRaw = r.otherInfo;
  const otherInfo: CurrentScoreCardData["otherInfo"] | undefined =
    otherRaw != null &&
    typeof otherRaw === "object" &&
    !Array.isArray(otherRaw)
      ? (otherRaw as CurrentScoreCardData["otherInfo"])
      : undefined;

  return {
    first_batting: fb,
    a: (r.a as InningsType) ?? {},
    b: (r.b as InningsType) ?? {},
    a_superover: (r.a_superover as InningsType) ?? undefined,
    b_superover: (r.b_superover as InningsType) ?? undefined,
    players: Array.isArray(r.players) ? (r.players as any) : [],
    result: resultBlock,
    ...(otherInfo ? { otherInfo } : {}),
    status: String(r.status ?? ""),
    match_key: String(r.match_key ?? matchKey),
    play_status: String(r.play_status ?? ""),
    toss: {
      winner: {
        ...emptyTeamBlock(),
        ...(typeof r.toss === "object" && r.toss && "winner" in (r.toss as object)
          ? ((r.toss as { winner?: object }).winner as object)
          : {}),
      } as CurrentScoreCardData["toss"]["winner"],
      called: {
        ...emptyTeamBlock(),
        ...(typeof r.toss === "object" && r.toss && "called" in (r.toss as object)
          ? ((r.toss as { called?: object }).called as object)
          : {}),
      } as CurrentScoreCardData["toss"]["called"],
      elected: String(
        typeof r.toss === "object" && r.toss && "elected" in (r.toss as object)
          ? (r.toss as { elected?: string }).elected ?? ""
          : "",
      ),
    },
    target: {
      runs: Number(
        typeof r.target === "object" && r.target && "runs" in (r.target as object)
          ? (r.target as { runs?: number }).runs
          : 0,
      ),
      balls: Number(
        typeof r.target === "object" && r.target && "balls" in (r.target as object)
          ? (r.target as { balls?: number }).balls
          : 0,
      ),
      dl_applied: Boolean(
        typeof r.target === "object" && r.target && "dl_applied" in (r.target as object)
          ? (r.target as { dl_applied?: boolean }).dl_applied
          : false,
      ),
    },
  };
}

type BallInner = NonNullable<BallByBallData["over"]>["balls"][number];

/**
 * Unwrap socket/API envelopes (same idea as web `getPayloadData` in `useSocket.ts`).
 */
function unwrapBallEnvelope(raw: unknown): unknown {
  if (raw == null) return raw;
  if (Array.isArray(raw)) return raw;
  let data: unknown = raw;
  for (let i = 0; i < 6; i++) {
    if (data == null || typeof data !== "object") return data;
    if (Array.isArray(data)) return data;
    const p = data as Record<string, unknown>;
    const next =
      p.scoreborad ??
      p.scoreboard ??
      p.match ??
      p.ballByBall ??
      p.ball_by_ball ??
      (Array.isArray(p.data) ? undefined : p.data);
    if (next === undefined || next === data) return data;
    data = next;
  }
  return data;
}

/**
 * Normalize STEM / socket ball payloads to `BallByBallData[]` (web `normalizeBallByBall`).
 */
export function extractBallArray(raw: unknown): BallByBallData[] | null {
  if (raw == null) return null;
  if (Array.isArray(raw)) {
    return raw as BallByBallData[];
  }

  let root: unknown = unwrapBallEnvelope(raw);
  if (root == null) return null;

  if (Array.isArray(root)) {
    return root as BallByBallData[];
  }

  if (typeof root !== "object") return null;
  let o = root as Record<string, unknown>;

  if (Array.isArray(o.data)) {
    const first = o.data[0];
    if (first && typeof first === "object" && "over" in (first as object)) {
      return o.data as BallByBallData[];
    }
  }

  const nestedData = o.data;
  if (
    nestedData &&
    typeof nestedData === "object" &&
    !Array.isArray(nestedData)
  ) {
    const nd = nestedData as Record<string, unknown>;
    const inner = nd.data;
    if (Array.isArray(inner)) {
      return inner as BallByBallData[];
    }
    if (Array.isArray(nd.balls)) {
      const balls = nd.balls as BallInner[];
      const inn = Number(nd.innings ?? nd.innings_index ?? nd.inning ?? 0);
      const onum = Number(nd.over_number ?? nd.over ?? 0);
      if (
        balls.length > 0 &&
        typeof balls[0] === "object" &&
        balls[0] !== null &&
        "over" in (balls[0] as object)
      ) {
        return balls as unknown as BallByBallData[];
      }
      return [
        {
          key: String(nd.key ?? o.match_key ?? "nested-balls"),
          over: {
            index: { innings: inn, over_number: onum },
            balls,
          },
        } as BallByBallData,
      ];
    }
  }

  if (Array.isArray(o.ranks)) return o.ranks as BallByBallData[];
  if (Array.isArray(o.items)) return o.items as BallByBallData[];

  const over = o.over;
  if (
    over &&
    typeof over === "object" &&
    Array.isArray((over as { balls?: unknown }).balls)
  ) {
    return [o as unknown as BallByBallData];
  }

  if (Array.isArray(o.balls)) {
    const balls = o.balls as BallInner[];
    if (
      balls.length > 0 &&
      typeof balls[0] === "object" &&
      balls[0] !== null &&
      "over" in (balls[0] as object)
    ) {
      return balls as unknown as BallByBallData[];
    }
    const inn = Number(o.innings ?? o.innings_index ?? o.inning ?? 0);
    const onum = Number(o.over_number ?? o.over ?? 0);
    return [
      {
        key: String(o.key ?? o.match_key ?? "balls-wrap"),
        over: {
          index: { innings: inn, over_number: onum },
          balls,
        },
      } as BallByBallData,
    ];
  }

  return null;
}

/** Per-delivery key (no `batting_team` — feeds disagree on team ids and hid 2nd-innings rows). */
function innerBallMergeKey(inningsIdx: number, b: BallInner): string {
  const o = b.overs;
  const os = Array.isArray(o) && o.length >= 2 ? `${o[0]}.${o[1]}` : "?";
  const ext = (b as Record<string, unknown>).entry_time;
  const et = ext != null ? String(ext) : "";
  return [
    String(inningsIdx),
    et,
    os,
    String(b.index ?? ""),
    (b.comment ?? "").slice(0, 120),
  ].join("|");
}

type FlatBallEntry = {
  ball: BallInner;
  idx: { innings: number; over_number: number };
};

/**
 * Pull the leading side letter (`a` / `b`) from STEM-style values such as
 * `"a"`, `"b"`, `"a_1"`, `"b_2"`. Returns `null` when no letter is present.
 */
function sideLetterFromRaw(raw: unknown): "a" | "b" | null {
  if (typeof raw !== "string") return null;
  const m = /^([ab])(?:[_-]?\d+)?$/i.exec(raw.trim());
  if (!m) return null;
  return m[1].toLowerCase() as "a" | "b";
}

/**
 * Convert a side letter (`"a"` / `"b"`) to a commentary slot using
 * `scoreCard.first_batting`: the side that batted first is slot `0`, the
 * other side is slot `1`.
 */
function slotFromSideLetter(
  letter: "a" | "b" | null,
  scoreCard: CurrentScoreCardData | null | undefined,
): 0 | 1 | null {
  if (!letter || !scoreCard) return null;
  const fb = scoreCard.first_batting === "b" ? "b" : "a";
  return letter === fb ? 0 : 1;
}

/**
 * STEM/API `over.index.innings` (and per-ball `innings`) may be:
 *   - a plain number `0` / `1`
 *   - a side letter `"a"` / `"b"`
 *   - STEM-style `"a_1"` / `"b_2"` (letter + match innings index)
 *
 * Commentary tabs use slots `0` (first batting) and `1` (second batting). When the
 * value is letter-prefixed we need the scoreCard to resolve which side batted first.
 */
export function commentaryInningsSlotFromOverIndex(
  raw: unknown,
  scoreCard?: CurrentScoreCardData | null,
): 0 | 1 | null {
  if (raw === 0 || raw === 1) return raw;
  if (typeof raw === "number" && Number.isFinite(raw)) {
    const n = Math.floor(raw);
    if (n === 0 || n === 1) return n as 0 | 1;
    return null;
  }
  if (typeof raw === "string") {
    const s = raw.trim();
    if (s === "0" || s === "1") return Number(s) as 0 | 1;
    const letter = sideLetterFromRaw(s);
    if (letter) return slotFromSideLetter(letter, scoreCard);
  }
  return null;
}

function inningsFromRowAndBall(
  row: BallByBallData,
  ball: BallInner,
  scoreCard?: CurrentScoreCardData | null,
): number {
  const rowInn = row.over?.index?.innings;
  const fromRowIndex = commentaryInningsSlotFromOverIndex(rowInn, scoreCard);
  if (fromRowIndex != null) return fromRowIndex;
  const br = ball as Record<string, unknown>;
  const ballInnRaw = br.innings ?? br.innings_index ?? br.inning;
  const fromBallIndex = commentaryInningsSlotFromOverIndex(ballInnRaw, scoreCard);
  if (fromBallIndex != null) return fromBallIndex;
  /** Prefer row-level innings (`reassignInningsByOversProgression` / `over.index`) — STEM often sends `0` on every ball. */
  if (Number.isFinite(Number(rowInn)) && Number(rowInn) >= 0) {
    return Math.floor(Number(rowInn));
  }
  const fromBall = Number(ballInnRaw);
  if (Number.isFinite(fromBall) && fromBall >= 0) {
    return Math.floor(fromBall);
  }
  return 0;
}

/**
 * Map each ball’s `batting_team` to innings slot **0 / 1** (first / second batting),
 * same idea as web commentary tabs. Used when overs-reset inference leaves everything on 0
 * (e.g. feed only has the chase, or API never resets overs in the payload).
 */
export type BallByBallToCommentaryOpts = {
  scoreCard?: CurrentScoreCardData | null;
  match?: LiveMatch;
};

function inningsSlotFromBallBattingTeam(
  battingTeam: unknown,
  scoreCard: CurrentScoreCardData,
  match?: LiveMatch,
): 0 | 1 | null {
  const bt = String(battingTeam ?? "").trim();
  if (!bt) return null;
  /**
   * Fast path: STEM feeds set `batting_team` to the side letter (`"a"` / `"b"`)
   * or `"a_1"` / `"b_1"`. Resolve directly against `first_batting`.
   */
  const letter = sideLetterFromRaw(bt);
  if (letter) {
    const slot = slotFromSideLetter(letter, scoreCard);
    if (slot != null) return slot;
  }
  const firstLetter = scoreCard.first_batting;
  const blob0 = firstLetter === "a" ? scoreCard.a : scoreCard.b;
  const blob1 = firstLetter === "a" ? scoreCard.b : scoreCard.a;
  const k0 = inningsTeamKey(blob0);
  const k1 = inningsTeamKey(blob1);
  if (k0 && inningsKeyMatchesBatting(k0, bt)) return 0;
  if (k1 && inningsKeyMatchesBatting(k1, bt)) return 1;
  const f0 = flattenInningsApiShape(blob0);
  const f1 = flattenInningsApiShape(blob1);
  const codes0 = [f0.code, f0.alternate_code]
    .map((x) => String(x ?? "").trim().toUpperCase())
    .filter(Boolean);
  const codes1 = [f1.code, f1.alternate_code]
    .map((x) => String(x ?? "").trim().toUpperCase())
    .filter(Boolean);
  const BT = bt.toUpperCase();
  const codeMatchesList = (codes: string[]) =>
    codes.some(
      (c) =>
        c === BT ||
        inningsKeyMatchesBatting(c, BT) ||
        inningsKeyMatchesBatting(BT, c),
    );
  if (BT && codeMatchesList(codes0)) return 0;
  if (BT && codeMatchesList(codes1)) return 1;

  if (match) {
    const label0 = teamShortForInningsBlob(match, blob0).trim().toUpperCase();
    const label1 = teamShortForInningsBlob(match, blob1).trim().toUpperCase();
    if (label0 && (BT === label0 || inningsKeyMatchesBatting(BT, label0))) {
      return 0;
    }
    if (label1 && (BT === label1 || inningsKeyMatchesBatting(BT, label1))) {
      return 1;
    }
  }

  /** Only when the list-card key clearly maps to exactly one innings blob. */
  const slotForListKey = (listKey: string | undefined): 0 | 1 | null => {
    if (!listKey?.trim()) return null;
    const on0 = k0 && inningsKeyMatchesBatting(k0, listKey);
    const on1 = k1 && inningsKeyMatchesBatting(k1, listKey);
    if (on0 && !on1) return 0;
    if (on1 && !on0) return 1;
    return null;
  };
  if (match?.team1Key && inningsKeyMatchesBatting(bt, match.team1Key)) {
    const s = slotForListKey(match.team1Key);
    if (s != null) return s;
  }
  if (match?.team2Key && inningsKeyMatchesBatting(bt, match.team2Key)) {
    const s = slotForListKey(match.team2Key);
    if (s != null) return s;
  }
  return null;
}

function resolveCommentaryInningsForBall(
  row: BallByBallData,
  ball: BallInner,
  opts?: BallByBallToCommentaryOpts | null,
): number {
  const sc = opts?.scoreCard;
  /**
   * Prefer the explicit `batting_team` on the ball (most reliable for STEM
   * feeds that set `over.index.innings` to a constant `0`). Falls through to
   * `over.index` / ball `innings` parsing when there's no scoreCard.
   */
  if (sc) {
    const br = ball as Record<string, unknown>;
    const btRaw =
      br.batting_team ?? br.batting_team_key ?? br.team_key ?? br.team ?? "";
    const slot = inningsSlotFromBallBattingTeam(btRaw, sc, opts?.match);
    if (slot != null) return slot;
  }
  return inningsFromRowAndBall(row, ball, sc);
}

/** Row belongs to an innings tab if `over.index` or any ball maps to `slot` (with `batting_team` fix). */
export function ballRowTouchesCommentaryInningsSlot(
  row: BallByBallData,
  slot: 0 | 1,
  opts?: BallByBallToCommentaryOpts | null,
): boolean {
  const sc = opts?.scoreCard ?? null;
  const rowAny = row as unknown as Record<string, unknown>;
  const balls = row.over?.balls ?? [];
  const rowBattingTeam =
    rowAny.batting_team ?? rowAny.team_key ?? rowAny.batting_team_key ?? null;

  /**
   * **Authoritative path** when we have a scoreCard. STEM puts the side
   * letter on each inner ball (`batting_team: "a"` / `"b"` plus
   * `innings: "a_1"` / `"b_1"`). The row-level `over.index.innings` is often
   * a constant `0` on every row, so we MUST NOT fall back to it once any
   * ball / row-level `batting_team` resolves to a concrete slot.
   */
  if (sc) {
    let mapped: 0 | 1 | null = null;
    for (const b of balls) {
      const br = b as Record<string, unknown>;
      const btRaw =
        br.batting_team ?? br.batting_team_key ?? br.team_key ?? br.team ?? "";
      const m = inningsSlotFromBallBattingTeam(btRaw, sc, opts?.match);
      if (m != null) {
        mapped = m;
        break;
      }
      const fromBallInn = commentaryInningsSlotFromOverIndex(
        br.innings ?? br.innings_index ?? br.inning,
        sc,
      );
      if (fromBallInn != null) {
        mapped = fromBallInn;
        break;
      }
    }
    if (mapped == null && rowBattingTeam) {
      mapped = inningsSlotFromBallBattingTeam(rowBattingTeam, sc, opts?.match);
    }
    if (mapped == null) {
      const rawRowInn = row.over?.index?.innings;
      if (typeof rawRowInn === "string") {
        mapped = commentaryInningsSlotFromOverIndex(rawRowInn, sc);
      }
    }
    if (mapped != null) return mapped === slot;
    /** Truly nothing mapped → fall back to numeric / commentary defaults below. */
  }

  /**
   * Last-resort (no scoreCard): trust `over.index.innings` and `commentary`
   * rows as-is.
   */
  const rawRowInn = row.over?.index?.innings;
  if (typeof rawRowInn === "string") {
    const fromRowIndex = commentaryInningsSlotFromOverIndex(rawRowInn, sc);
    if (fromRowIndex != null) return fromRowIndex === slot;
  } else if (typeof rawRowInn === "number" && Number.isFinite(rawRowInn)) {
    if (Math.floor(rawRowInn) === slot) return true;
  }
  if (row.commentary) return slot === 0;
  for (const b of balls) {
    if (resolveCommentaryInningsForBall(row, b, opts) === slot) return true;
  }
  return false;
}

export function filterBallRowsByCommentaryInningsSlot(
  rows: BallByBallData[],
  slot: 0 | 1,
  opts?: BallByBallToCommentaryOpts | null,
): BallByBallData[] {
  return rows.filter((r) => ballRowTouchesCommentaryInningsSlot(r, slot, opts));
}

/** Completed overs as a float (e.g. 45.5 → 45 + 5/6). */
function oversToFloat(overs?: [number, number]): number {
  if (!overs || overs.length < 2) return 0;
  return overs[0] + overs[1] / 6;
}

/** Parse "45.5" / row.ball display into the same float scale as `oversToFloat`. */
function floatFromDisplayOverLabel(raw: unknown): number {
  const s = String(raw ?? "").trim();
  const m = s.match(/^(\d+)\.(\d+)/);
  if (!m) return 0;
  return parseInt(m[1], 10) + parseInt(m[2], 10) / 6;
}

/**
 * When STEM/socket rows omit `over.index.innings`, infer 0 / 1 / … from overs
 * **resetting** (e.g. 45.5 → 0.1 starts the chase). Keeps SL-W balls ahead of BAN-W
 * in `commentaryItemSortKey` / newest-first lists.
 */
function buildSeqToInningsMap(rows: BallByBallData[]): Map<number, number> {
  type E = { seq: number; f: number };
  const list: E[] = [];
  let seq = 0;
  for (const row of rows) {
    if (row.commentary) {
      const f = floatFromDisplayOverLabel(
        row.ball ?? `${row.over?.index?.over_number ?? 0}.0`,
      );
      list.push({ seq: seq++, f });
      continue;
    }
    for (const ball of row.over?.balls ?? []) {
      list.push({ seq: seq++, f: oversToFloat(ball.overs as [number, number]) });
    }
  }
  if (!list.length) return new Map();

  const sorted = [...list].sort((a, b) =>
    a.f !== b.f ? a.f - b.f : a.seq - b.seq,
  );
  let inn = 0;
  let prev = -1;
  const seqToInn = new Map<number, number>();
  for (const e of sorted) {
    if (prev >= 0 && e.f < prev - 1e-3) {
      inn += 1;
    }
    seqToInn.set(e.seq, inn);
    prev = Math.max(prev, e.f);
  }
  return seqToInn;
}

/** Fill `over.index.innings` from chronological overs so 2nd-innings feeds sort correctly. */
export function reassignInningsByOversProgression(
  rows: BallByBallData[],
): BallByBallData[] {
  if (!rows.length) return rows;
  const map = buildSeqToInningsMap(rows);
  let walk = 0;
  const out: BallByBallData[] = [];

  for (const row of rows) {
    if (row.commentary) {
      const inn = map.get(walk++) ?? 0;
      out.push({
        ...row,
        over: {
          balls: row.over?.balls ?? [],
          index: {
            innings: inn,
            over_number: row.over?.index?.over_number ?? 0,
          },
        },
      });
      continue;
    }

    const balls = row.over?.balls ?? [];
    if (!balls.length) {
      out.push(row);
      continue;
    }

    let rowInn = 0;
    for (let i = 0; i < balls.length; i += 1) {
      rowInn = Math.max(rowInn, map.get(walk++) ?? 0);
    }
    const idxBase = row.over?.index ?? { innings: 0, over_number: 0 };
    out.push({
      ...row,
      over: {
        ...row.over!,
        index: {
          innings: rowInn,
          over_number: idxBase.over_number ?? 0,
        },
        balls: [...balls],
      },
    });
  }

  return out;
}

function flattenBallRows(rows: BallByBallData[]): FlatBallEntry[] {
  const out: FlatBallEntry[] = [];
  for (const row of rows) {
    const onum = row.over?.index?.over_number ?? 0;
    const balls = row.over?.balls ?? [];
    for (const ball of balls) {
      const inn = inningsFromRowAndBall(row, ball);
      out.push({ ball, idx: { innings: inn, over_number: onum } });
    }
  }
  return out;
}

function flatBallSortKey(e: FlatBallEntry): number {
  const inn = e.idx.innings ?? 0;
  const b = e.ball;
  const o = b.overs;
  const overStr =
    Array.isArray(o) && o.length >= 2
      ? `${o[0]}.${o[1]}`
      : `${e.idx.over_number}.${b.index ?? 0}`;
  return inn * 1e9 + parseOverSortKey(overStr) * 1000 + (b.index ?? 0);
}

/**
 * Merge REST + Socket.IO ball feeds (same idea as `mergeBallByBall` in web
 * `useSocket.ts`): last payload wins per delivery key; keeps chronological order.
 */
export function mergeBallByBallSocketData(
  prev: BallByBallData[] | undefined,
  incoming: BallByBallData[],
): BallByBallData[] {
  if (!incoming.length) return prev ?? [];
  const byKey = new Map<string, FlatBallEntry>();

  const ingest = (rows: BallByBallData[]) => {
    for (const e of flattenBallRows(rows)) {
      byKey.set(innerBallMergeKey(e.idx.innings, e.ball), e);
    }
  };

  if (prev?.length) ingest(prev);
  ingest(incoming);

  const merged = Array.from(byKey.values()).sort(
    (a, b) => flatBallSortKey(a) - flatBallSortKey(b),
  );

  return merged.map((e, i) => ({
    key: `m-${innerBallMergeKey(e.idx.innings, e.ball)}-${i}`,
    over: {
      index: {
        innings: e.idx.innings,
        over_number: e.ball.overs?.[0] ?? e.idx.over_number,
      },
      balls: [e.ball],
    },
  }));
}

export function inningsTeamKey(inn?: InningsType | null): string {
  if (!inn) return "";
  const o = inn as Record<string, unknown>;
  return String(o.team_key ?? o.team ?? o.batting_team ?? "").trim();
}

/**
 * STEM scoreboard nests totals under `innings.score` while `score_str` / `team_key`
 * stay on the parent. Merge so `inningsToScoreString` / run rate see both.
 */
export function flattenInningsApiShape(
  inn?: InningsType | null,
): Record<string, unknown> {
  if (!inn || typeof inn !== "object") return {};
  const o = inn as Record<string, unknown>;
  const nested = o.score;
  if (nested && typeof nested === "object" && !Array.isArray(nested)) {
    return { ...(nested as Record<string, unknown>), ...o };
  }
  return { ...o };
}

/** Prefer API `score_str`, then runs/wk, like reference RenderMatchCard. */
export function inningsToScoreString(inn?: InningsType | null): string {
  if (!inn) return "—";
  const o = flattenInningsApiShape(inn);
  if (typeof o.score_str === "string" && o.score_str.trim().length > 0) {
    return o.score_str.trim();
  }
  const runs =
    o.runs ??
    o.total_runs ??
    o.score_runs ??
    (typeof o.score === "string" ? o.score : undefined);
  const wk = o.wickets ?? o.wk;
  if (runs != null && wk != null) {
    return `${runs}/${wk}`;
  }
  if (typeof o.score === "string") return o.score;
  if (runs != null) return String(runs);
  return "—";
}

/**
 * Map live scorecard innings to fixed columns (team A = home row, team B = away row),
 * mirroring reference logic: toss → batting order; innings `team_key` → column.
 */
export function computeTeamDisplayScores(params: {
  match: LiveMatch;
  scoreCard: CurrentScoreCardData | undefined;
  scoreboardRaw: unknown;
}): { teamAScore: string; teamBScore: string } {
  const { match, scoreCard, scoreboardRaw } = params;

  const teamAKey = match.team1Key ?? "";
  const teamBKey = match.team2Key ?? "";

  const scoreForTeamKey = (wantKey: string): string | null => {
    if (!wantKey) return null;
    const entries = match.scoreEntries;
    if (entries?.length) {
      const row = entries.find(
        (e) =>
          e.team === wantKey ||
          (e.team && wantKey && e.team.includes(wantKey)) ||
          (e.team && wantKey.includes(e.team)),
      );
      if (row?.score) return row.score;
    }
    return null;
  };

  if (scoreCard) {
    const firstBat =
      scoreCard.first_batting === "a" ? scoreCard.a : scoreCard.b;
    const secondBat =
      scoreCard.first_batting === "a" ? scoreCard.b : scoreCard.a;

    const k1 = inningsTeamKey(firstBat);
    const k2 = inningsTeamKey(secondBat);
    const s1 = inningsToScoreString(firstBat);
    const s2 = inningsToScoreString(secondBat);

    const pickForKey = (key: string): string => {
      if (!key) return "—";
      if (k1 && (k1 === key || k1.includes(key) || key.includes(k1))) {
        return s1;
      }
      if (k2 && (k2 === key || k2.includes(key) || key.includes(k2))) {
        return s2;
      }
      return "—";
    };

    let a = pickForKey(teamAKey);
    let b = pickForKey(teamBKey);

    if (a === "—" && teamAKey) {
      a = scoreForTeamKey(teamAKey) ?? a;
    }
    if (b === "—" && teamBKey) {
      b = scoreForTeamKey(teamBKey) ?? b;
    }

    // Toss-based fallback (reference): if keys still missing, map by batting order vs team1/team2
    if (a === "—" || b === "—") {
      const toss = scoreCard?.toss;
      const elected = toss?.elected;
      const winnerKey = toss?.winner?.key ?? "";
      let battingFirstKey = teamAKey;
      let bowlingFirstKey = teamBKey;
      if (winnerKey && elected) {
        if (elected === "bat") {
          battingFirstKey = winnerKey;
          bowlingFirstKey =
            winnerKey === teamAKey ? teamBKey : teamAKey;
        } else {
          bowlingFirstKey = winnerKey;
          battingFirstKey =
            winnerKey === teamAKey ? teamBKey : teamAKey;
        }
      }
      const firstScore = s1;
      const secondScore = s2;
      if (a === "—" && teamAKey) {
        if (teamAKey === battingFirstKey) a = firstScore;
        else if (teamAKey === bowlingFirstKey) a = secondScore;
      }
      if (b === "—" && teamBKey) {
        if (teamBKey === battingFirstKey) b = firstScore;
        else if (teamBKey === bowlingFirstKey) b = secondScore;
      }
    }

    if (a === "—" && b === "—") {
      const pair = scoresFromScoreboard(scoreboardRaw);
      if (pair) {
        return { teamAScore: pair.s1, teamBScore: pair.s2 };
      }
    }

    return {
      teamAScore: a !== "—" ? a : match.teamA.score,
      teamBScore: b !== "—" ? b : match.teamB.score,
    };
  }

  const pair = scoresFromScoreboard(scoreboardRaw);
  if (pair) {
    return { teamAScore: pair.s1, teamBScore: pair.s2 };
  }

  if (teamAKey && teamBKey) {
    const fa = scoreForTeamKey(teamAKey);
    const fb = scoreForTeamKey(teamBKey);
    if (fa || fb) {
      return {
        teamAScore: fa ?? match.teamA.score,
        teamBScore: fb ?? match.teamB.score,
      };
    }
  }

  return {
    teamAScore: match.teamA.score,
    teamBScore: match.teamB.score,
  };
}

export type CommentaryType =
  | "wicket"
  | "four"
  | "six"
  | "bat"
  | "zero"
  | "one"
  | "two"
  | "three"
  | "wide"
  | "noball";

export type CommentaryItem = {
  id: string;
  over: string;
  /** Innings index from feed (0/1/2…); used so 2nd-innings `0.1` sorts above 1st-innings `45.6`. */
  innings?: number;
  bowler: string;
  text: string;
  type: CommentaryType;
  /** Short run outcome for header (e.g. "1 run", "wide") */
  runSummary: string;
};

/** Strip simple HTML from API commentary so `<b>` does not show as raw text. */
export function stripHtmlForCommentary(raw: string): string {
  return String(raw ?? "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function runSummaryFromType(t: CommentaryType): string {
  switch (t) {
    case "zero":
      return "no run";
    case "one":
      return "1 run";
    case "two":
      return "2 runs";
    case "three":
      return "3 runs";
    case "four":
      return "4 runs";
    case "six":
      return "6 runs";
    case "wicket":
      return "wicket";
    case "wide":
      return "wide";
    case "noball":
      return "no ball";
    case "bat":
    default:
      return "";
  }
}

/** Sort key from over string e.g. "14.6" → 1460 for stable comparison */
export function parseOverSortKey(over: string): number {
  const s = String(over).trim();
  const m = s.match(/^(\d+)\.(\d+)/);
  if (m) {
    return parseInt(m[1], 10) * 100 + parseInt(m[2], 10);
  }
  const n = parseFloat(s.replace(/[^\d.]/g, ""));
  return Number.isNaN(n) ? 0 : Math.round(n * 100);
}

/** Chronological / “latest ball” ordering across multiple innings. */
export function commentaryItemSortKey(item: CommentaryItem): number {
  const inn = item.innings ?? 0;
  return inn * 100_000 + parseOverSortKey(item.over);
}

/** Latest ball for animation (works whether API sends oldest-first or newest-first). */
export function getLatestCommentaryItem(
  items: CommentaryItem[],
): CommentaryItem | undefined {
  if (!items.length) return undefined;
  let best = items[0];
  let bestKey = commentaryItemSortKey(best);
  for (let i = 1; i < items.length; i++) {
    const it = items[i];
    const k = commentaryItemSortKey(it);
    if (k > bestKey) {
      best = it;
      bestKey = k;
    } else if (k === bestKey && it.id > best.id) {
      best = it;
    }
  }
  return best;
}

export function sortCommentaryNewestFirst(items: CommentaryItem[]): CommentaryItem[] {
  return [...items].sort((a, b) => {
    const ka = commentaryItemSortKey(a);
    const kb = commentaryItemSortKey(b);
    if (kb !== ka) return kb - ka;
    return b.id.localeCompare(a.id);
  });
}

/** Short text inside each recent-ball circle (Cricbuzz-style). */
export function commentaryTypeToShortLabel(type: CommentaryType): string {
  switch (type) {
    case "zero":
      return "0";
    case "one":
      return "1";
    case "two":
      return "2";
    case "three":
      return "3";
    case "four":
      return "4";
    case "six":
      return "6";
    case "wicket":
      return "W";
    case "wide":
      return "Wd";
    case "noball":
      return "Nb";
    case "bat":
    default:
      return "·";
  }
}

export type RecentBallCircle = {
  id: string;
  label: string;
  kind: CommentaryType;
};

/**
 * Last `count` deliveries in chronological order.
 * Before any feed arrives we keep empty slots; once real balls exist, only render
 * real deliveries so stale "-" circles do not remain beside live ball data.
 */
export function buildRecentBallCircles(
  items: CommentaryItem[],
  count = 6,
): Array<RecentBallCircle | null> {
  const slots: Array<RecentBallCircle | null> = Array.from(
    { length: count },
    () => null,
  );
  if (!items.length) return slots;

  const sorted = [...items].sort((a, b) => {
    const ka = commentaryItemSortKey(a);
    const kb = commentaryItemSortKey(b);
    if (ka !== kb) return ka - kb;
    return a.id.localeCompare(b.id);
  });
  return sorted.slice(-count).map((b) => ({
      id: b.id,
      label: commentaryTypeToShortLabel(b.type),
      kind: b.type,
  }));
}

/**
 * Runs on **this delivery** only.
 * Many APIs put **cumulative innings total** in `team_score.runs` — never use that as per-ball runs.
 */
function runsOnDelivery(b: {
  team_score?: { extras?: number; runs?: number };
  batsman?: { runs?: number };
  bowler?: {
    extras?: number;
    bye_runs?: number;
    leg_bye_runs?: number;
    no_ball?: boolean;
  };
}): number {
  const bat = Number(b.batsman?.runs ?? 0);
  const ex = Number(b.bowler?.extras ?? 0);
  const lb = Number(b.bowler?.leg_bye_runs ?? 0);
  const bye = Number(b.bowler?.bye_runs ?? 0);
  const fromParts = bat + ex + lb + bye;

  const ts = b.team_score;
  if (ts && typeof ts === "object" && typeof ts.runs === "number") {
    const tr = Number(ts.runs);
    if (!Number.isNaN(tr)) {
      // Per-ball runs are almost always 0–6; rare extras (e.g. wide+4) stay ≤ ~8
      if (tr >= 0 && tr <= 8) {
        return tr;
      }
    }
  }
  return fromParts;
}

function estimatedRunsFromCommentaryType(t: CommentaryType): number {
  switch (t) {
    case "zero":
    case "wicket":
      return 0;
    case "wide":
    case "noball":
      return 1;
    case "one":
      return 1;
    case "two":
      return 2;
    case "three":
      return 3;
    case "four":
      return 4;
    case "six":
      return 6;
    case "bat":
    default:
      return 0;
  }
}

/**
 * Total runs in the **current** (latest) over from structured ball-by-ball rows.
 * `overs[0]` is treated as completed overs before this one (so display over = overs[0] + 1).
 */
export function computeCurrentOverSummaryFromRows(
  rows: BallByBallData[] | null | undefined,
  commentaryOpts?: BallByBallToCommentaryOpts | null,
): { overDisplay: string; totalRuns: number; ballsInOver: number } | null {
  if (!rows?.length) return null;
  type E = { inningsIdx: number; overIdx: number; runs: number; sort: number };
  const entries: E[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    const balls = row.over?.balls ?? [];
    for (const raw of balls) {
      const b = raw as {
        overs?: [number, number];
        team_score?: { runs?: number };
        batsman?: { runs?: number };
        bowler?: Record<string, unknown>;
        index?: number;
        innings?: number;
        innings_index?: number;
        inning?: number;
      };
      const inningsIdx = resolveCommentaryInningsForBall(
        row,
        raw as BallInner,
        commentaryOpts,
      );
      const overIdx = Number(b.overs?.[0] ?? 0);
      const ballIdx = Number(b.overs?.[1] ?? b.index ?? 0);
      const dedupeKey = `${inningsIdx}-${overIdx}-${ballIdx}-${b.index ?? ""}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      const runs = runsOnDelivery(b);
      entries.push({
        inningsIdx,
        overIdx,
        runs,
        sort: inningsIdx * 1_000_000 + overIdx * 100 + ballIdx,
      });
    }
  }
  if (!entries.length) return null;
  entries.sort((a, b) => a.sort - b.sort);
  const last = entries[entries.length - 1];
  const cur = last.overIdx;
  const curInn = last.inningsIdx;
  const inOver = entries.filter(
    (e) => e.overIdx === cur && e.inningsIdx === curInn,
  );
  const totalRuns = inOver.reduce((s, e) => s + e.runs, 0);
  const overDisplay = String(cur + 1);
  return {
    overDisplay,
    totalRuns,
    ballsInOver: inOver.length,
  };
}

/** Fallback when feed has commentary lines but no `over.balls` (estimate runs from ball type). */
export function computeCurrentOverSummaryFromCommentary(
  items: CommentaryItem[],
): { overDisplay: string; totalRuns: number } | null {
  if (!items.length) return null;
  const latest = getLatestCommentaryItem(items);
  if (!latest) return null;
  const m = String(latest.over).match(/^(\d+)\.(\d+)/);
  if (!m) return null;
  const currentOverIdx = parseInt(m[1], 10);
  const latestInn = latest.innings ?? 0;
  const same = items.filter((it) => {
    const m2 = String(it.over).match(/^(\d+)\.(\d+)/);
    return (
      (it.innings ?? 0) === latestInn &&
      m2 &&
      parseInt(m2[1], 10) === currentOverIdx
    );
  });
  const totalRuns = same.reduce(
    (s, it) => s + estimatedRunsFromCommentaryType(it.type),
    0,
  );
  return {
    overDisplay: String(currentOverIdx + 1),
    totalRuns,
  };
}

export function computeCurrentOverSummaryUnified(
  rows: BallByBallData[] | null | undefined,
  items: CommentaryItem[],
  commentaryOpts?: BallByBallToCommentaryOpts | null,
): { overDisplay: string; totalRuns: number } | null {
  const fromRows = computeCurrentOverSummaryFromRows(rows, commentaryOpts);
  if (fromRows && fromRows.ballsInOver > 0) {
    return {
      overDisplay: fromRows.overDisplay,
      totalRuns: fromRows.totalRuns,
    };
  }
  return computeCurrentOverSummaryFromCommentary(items);
}

function inferCommentaryType(b: {
  ball_type?: string;
  batsman?: { is_six?: boolean; is_four?: boolean; runs?: number };
  bowler?: { is_wicket?: boolean; no_ball?: boolean; extras?: number };
  wicket?: { wicket_type?: string };
}): CommentaryType {
  if (b.wicket || b.bowler?.is_wicket) return "wicket";
  const bt = String(b.ball_type ?? "")
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/-+/g, "_");
  if (bt === "wide" || bt === "wd" || bt.includes("wide")) {
    return "wide";
  }
  if (
    bt === "no_ball" ||
    bt === "noball" ||
    bt === "nb" ||
    bt.includes("no_ball") ||
    b.bowler?.no_ball === true
  ) {
    return "noball";
  }
  if (b.batsman?.is_six) return "six";
  if (b.batsman?.is_four) return "four";
  const r = b.batsman?.runs;
  if (r === 6) return "six";
  if (r === 4) return "four";
  if (r === 0) return "zero";
  if (r === 1) return "one";
  if (r === 2) return "two";
  if (r === 3) return "three";
  return "bat";
}

/** When only plain commentary text is available (no structured ball). */
export function inferCommentaryTypeFromText(text: string): CommentaryType {
  const s = text.toLowerCase();
  if (/\bwide\b|\(wd\)|\bwd\b/.test(s) && !/\bwicket\b/.test(s)) {
    return "wide";
  }
  if (/\bno ball\b|\bno-ball\b|\bnoball\b|\bnb\b/.test(s)) {
    return "noball";
  }
  if (
    /\b(wicket|wickets|bowled|caught|lbw|stumped|run out|run-out)\b/.test(s)
  ) {
    return "wicket";
  }
  if (/\bsix\b|\b6 runs\b|maximum\b|over the rope.*6|flicked.*six/.test(s)) {
    return "six";
  }
  if (/\bfour\b|\b4 runs\b|boundary for four|cracking four/.test(s)) {
    return "four";
  }
  if (/\bno run\b|dot ball|no runs\b/.test(s)) return "zero";
  if (/\b1 run\b|\bsingle\b/.test(s)) return "one";
  if (/\b2 runs\b|\b2 run\b|\bdouble\b/.test(s)) return "two";
  if (/\b3 runs\b|\b3 run\b|\btriple\b/.test(s)) return "three";
  return "bat";
}

export function ballByBallToCommentaryItems(
  rows: BallByBallData[],
  opts?: BallByBallToCommentaryOpts | null,
): CommentaryItem[] {
  const out: CommentaryItem[] = [];
  let seq = 0;
  const sc = opts?.scoreCard ?? undefined;
  for (const row of rows) {
    const rowKey = String(row.key ?? "row");
    if (row.commentary) {
      const line = String(row.commentary);
      const type = inferCommentaryTypeFromText(line);
      let inn: number = 0;
      const br = row as unknown as Record<string, unknown>;
      const rowBattingTeam =
        br.batting_team ?? br.team_key ?? br.batting_team_key ?? null;
      /**
       * Prefer `batting_team` (most reliable when STEM keeps `over.index.innings`
       * at 0 for every row), then the parsed letter/number index, then raw.
       */
      if (sc && rowBattingTeam) {
        const mapped = inningsSlotFromBallBattingTeam(
          rowBattingTeam,
          sc,
          opts?.match,
        );
        if (mapped != null) inn = mapped;
        else {
          const fromIdx = commentaryInningsSlotFromOverIndex(
            row.over?.index?.innings,
            sc,
          );
          inn = fromIdx ?? Number(row.over?.index?.innings ?? 0) ?? 0;
        }
      } else {
        const fromIdx = commentaryInningsSlotFromOverIndex(
          row.over?.index?.innings,
          sc,
        );
        inn = fromIdx ?? Number(row.over?.index?.innings ?? 0) ?? 0;
      }
      out.push({
        id: `${rowKey}-c-${seq++}`,
        over: row.ball ?? row.over?.index?.over_number?.toString() ?? "—",
        innings: Number.isFinite(inn) ? inn : 0,
        bowler: "",
        text: line,
        type,
        runSummary: runSummaryFromType(type),
      });
      continue;
    }
    const balls = row.over?.balls ?? [];
    for (let bi = 0; bi < balls.length; bi++) {
      const b = balls[bi];
      const overStr = `${b.overs?.[0] ?? 0}.${b.overs?.[1] ?? 0}`;
      const commentText = b.comment ?? "";
      const ballIndex = b.index ?? bi;
      const innings = resolveCommentaryInningsForBall(row, b, opts);
      let type = inferCommentaryType(b);
      if (type === "bat" && commentText) {
        const fromText = inferCommentaryTypeFromText(commentText);
        if (fromText !== "bat") type = fromText;
      }
      out.push({
        id: `${rowKey}-inn${innings}-o${overStr}-i${ballIndex}-${seq++}`,
        over: overStr,
        innings,
        bowler: commentText.split("\n")[0] ?? "",
        text: commentText,
        type,
        runSummary: runSummaryFromType(type),
      });
    }
  }
  return out;
}

/** Same shape as home feed: `score[]` with `score` per team. */
export function scoresFromScoreboard(raw: unknown): {
  s1: string;
  s2: string;
} | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (r.a != null && r.b != null) {
    const sa = inningsToScoreString(r.a as InningsType);
    const sb = inningsToScoreString(r.b as InningsType);
    if (sa !== "—" || sb !== "—") {
      return { s1: sa, s2: sb };
    }
  }
  const list = Array.isArray(r.score)
    ? r.score
    : Array.isArray(r.scores)
      ? r.scores
      : null;
  if (!list || list.length < 2) return null;
  const e0 = list[0] as Record<string, unknown>;
  const e1 = list[1] as Record<string, unknown>;
  const s1 = e0?.score ?? e0;
  const s2 = e1?.score ?? e1;
  return { s1: String(s1 ?? "—"), s2: String(s2 ?? "—") };
}

/** One row for the scorecard batting table. */
export type BattingRow = {
  id: string;
  name: string;
  runs: string;
  balls: string;
  fours: string;
  sixes: string;
  sr: string;
  dismissal?: string;
  roles?: string;
  /** On strike — show * in Batter column (live feed). */
  isStriker?: boolean;
};

function getBattingArrayFromInnings(
  inn: InningsType | Record<string, unknown> | undefined | null,
): unknown[] | null {
  if (!inn || typeof inn !== "object") return null;
  const o = inn as Record<string, unknown>;
  if (Array.isArray(o.batting)) return o.batting;
  if (Array.isArray(o.batsmen)) return o.batsmen;
  if (Array.isArray(o.batting_card)) return o.batting_card;
  return null;
}

function rolesFromBatsman(p: Record<string, unknown>): string {
  const bits: string[] = [];
  if (p.wicket_keeper === true || p.is_wicket_keeper === true) bits.push("(WK)");
  if (p.captain === true || p.is_captain === true) bits.push("(C)");
  const role = String(p.role ?? "").toLowerCase();
  if (role.includes("wk") || role.includes("keeper")) bits.push("(WK)");
  if (role.includes("captain")) bits.push("(C)");
  return [...new Set(bits)].join(" ");
}

function isStrikerBatsman(p: Record<string, unknown>): boolean {
  const onStrike = p["is_striker"] ?? p.on_strike ?? p.striker;
  if (onStrike === true || String(onStrike).toLowerCase() === "true") {
    return true;
  }
  const bs = String(p.batting_status ?? p.bat_status ?? "").toLowerCase();
  if (bs.includes("striker") || bs.includes("on strike") || bs === "_striker") {
    return true;
  }
  return false;
}

function mapOneBatsman(p: Record<string, unknown>, i: number): BattingRow {
  const name = String(
    p.batsman_name ?? p.name ?? p.player_name ?? p.title ?? "—",
  ).trim();
  const roles = rolesFromBatsman(p);
  return {
    id: String(p.player_key ?? p.key ?? `bat-${i}`),
    name,
    runs: String(p.runs ?? p.R ?? p.run ?? 0),
    balls: String(p.balls ?? p.B ?? p.balls_faced ?? 0),
    fours: String(p.fours ?? p["4s"] ?? 0),
    sixes: String(p.sixes ?? p["6s"] ?? 0),
    sr: String(
      p.strike_rate ?? p.sr ?? p.SR ?? (p as { strike_rate_str?: string }).strike_rate_str ?? "—",
    ),
    dismissal: p.dismissal
      ? String(p.dismissal)
      : p.out_str
        ? String(p.out_str)
        : p.how_out
          ? String(p.how_out)
          : undefined,
    roles: roles || undefined,
    isStriker: isStrikerBatsman(p),
  };
}

/**
 * Batting rows for one innings (`a` or `b`), from scorecard Redux + raw scoreboard fallback.
 */
export function extractBattingRowsForInning(
  scoreboardRaw: unknown,
  scoreCard: CurrentScoreCardData | undefined,
  inningLetter: "a" | "b",
): BattingRow[] {
  const inn = inningLetter === "a" ? scoreCard?.a : scoreCard?.b;
  let arr = getBattingArrayFromInnings(inn as InningsType);
  if (!arr?.length && scoreboardRaw && typeof scoreboardRaw === "object") {
    const r = scoreboardRaw as Record<string, unknown>;
    const blob = inningLetter === "a" ? r.a : r.b;
    arr = getBattingArrayFromInnings(blob as InningsType);
  }
  if (!arr?.length) return [];
  return arr.map((x, i) => mapOneBatsman(x as Record<string, unknown>, i));
}

/** Batting rows from a single innings blob (no Redux wrapper). */
export function battingRowsFromInningsBlob(inn: unknown): BattingRow[] {
  const arr = getBattingArrayFromInnings(inn as InningsType);
  if (!arr?.length) return [];
  return arr.map((x, i) => mapOneBatsman(x as Record<string, unknown>, i));
}

export type BowlingRow = {
  id: string;
  name: string;
  overs: string;
  maidens: string;
  runs: string;
  wickets: string;
  economy: string;
  noBalls?: string;
  wides?: string;
  /** Current bowler — show * in Bowler column. */
  isCurrentBowler?: boolean;
};

function getBowlingArrayFromInnings(
  inn: InningsType | Record<string, unknown> | undefined | null,
): unknown[] | null {
  if (!inn || typeof inn !== "object") return null;
  const o = inn as Record<string, unknown>;
  if (Array.isArray(o.bowling)) return o.bowling;
  if (Array.isArray(o.bowlers)) return o.bowlers;
  return null;
}

function isCurrentBowlerFrom(p: Record<string, unknown>): boolean {
  const cur = p["is_striker"] ?? p.current_bowler ?? p.is_current;
  if (cur === true || String(cur).toLowerCase() === "true") {
    return true;
  }
  const s = String(p.bowling_status ?? p.status ?? "").toLowerCase();
  return s.includes("current") || s.includes("bowling");
}

function mapOneBowler(p: Record<string, unknown>, i: number): BowlingRow {
  return {
    id: String(p.player_key ?? p.key ?? `bowl-${i}`),
    name: String(
      p.bowler_name ?? p.name ?? p.player_name ?? p.title ?? "—",
    ).trim(),
    overs: String(p.overs ?? p.O ?? p.over ?? "0"),
    maidens: String(p.maidens ?? p.M ?? p.m ?? 0),
    runs: String(p.runs ?? p.R ?? 0),
    wickets: String(p.wickets ?? p.W ?? 0),
    economy: String(
      p.economy ?? p.econ ?? p.eco ?? p.economy_rate ?? "—",
    ),
    noBalls: String(p.no_balls ?? p.nb ?? p.noball ?? p.no_ball ?? 0),
    wides: String(p.wides ?? p.wd ?? p.wide ?? 0),
    isCurrentBowler: isCurrentBowlerFrom(p),
  };
}

export function bowlingRowsFromInningsBlob(inn: unknown): BowlingRow[] {
  const arr = getBowlingArrayFromInnings(inn as InningsType);
  if (!arr?.length) return [];
  return arr.map((x, i) => mapOneBowler(x as Record<string, unknown>, i));
}

export type FallOfWicketRow = {
  id: string;
  /** Single-line fallback */
  text: string;
  batsman?: string;
  scoreAt?: string;
  over?: string;
};

function getFallOfWicketsArray(
  inn: InningsType | Record<string, unknown> | undefined | null,
): unknown[] | null {
  if (!inn || typeof inn !== "object") return null;
  const o = inn as Record<string, unknown>;
  if (Array.isArray(o.fall_of_wickets)) return o.fall_of_wickets;
  if (Array.isArray(o.wicket_order)) return o.wicket_order;
  if (Array.isArray(o.fow)) return o.fow;
  return null;
}

export function fallOfWicketsFromInningsBlob(inn: unknown): FallOfWicketRow[] {
  const arr = getFallOfWicketsArray(inn as InningsType);
  if (!arr?.length) return [];
  return arr.map((x, i) => {
    const p = x as Record<string, unknown>;
    const over = p.over ?? p.ov ?? p.over_number ?? p.ball;
    const score = p.score ?? p.team_score ?? p.runs_at_wicket ?? p.runs;
    const name = p.batsman_name ?? p.player_name ?? p.name ?? p.batsman;
    const bat = name != null ? String(name).trim() : "";
    const sc = score != null ? String(score).trim() : "";
    const ov = over != null ? String(over).trim() : "";
    const parts = [over != null ? `Ov ${over}` : "", score, name]
      .filter((v) => v != null && String(v).trim() !== "")
      .map(String);
    const text =
      parts.join(" — ") ||
      (typeof p.text === "string" ? p.text : JSON.stringify(p));
    return {
      id: `fow-${i}`,
      text,
      batsman: bat || undefined,
      scoreAt: sc || undefined,
      over: ov || undefined,
    };
  });
}

export type PartnershipRow = {
  id: string;
  text: string;
  player1Name: string;
  player2Name: string;
  player1Key?: string;
  player2Key?: string;
  runs: string;
  balls: string;
  /** Per-batsman figures when the feed includes them (for partnership split UI). */
  player1Runs?: number;
  player1Balls?: number;
  player2Runs?: number;
  player2Balls?: number;
};

export function partnershipsFromInningsBlob(
  inn: unknown,
  players: PlayerData[],
): PartnershipRow[] {
  if (!inn || typeof inn !== "object") return [];
  const o = inn as Record<string, unknown>;
  const arr = Array.isArray(o.partnerships) ? o.partnerships : null;
  if (!arr?.length) return [];
  const lookup = playersToKeyMap(players);
  const asNum = (v: unknown): number | undefined => {
    const n = Number(v);
    return Number.isFinite(n) ? n : undefined;
  };
  return arr.map((x, i) => {
    const p = x as Record<string, unknown>;
    const r = p.runs ?? p.run;
    const b = p.balls ?? p.ball;
    const k1 = String(p.player_key_1 ?? p.batsman_1 ?? p.p1 ?? "");
    const k2 = String(p.player_key_2 ?? p.batsman_2 ?? p.p2 ?? "");
    const name1 = lookup[k1]?.name ?? k1;
    const name2 = lookup[k2]?.name ?? k2;
    const n1 = String(name1 || "—").trim();
    const n2 = String(name2 || "—").trim();
    const runsStr = r != null ? String(r) : "—";
    const ballsStr = b != null ? String(b) : "—";
    const text = [r != null && b != null ? `${r} (${b})` : r, n1, n2]
      .filter(Boolean)
      .join(" · ");
    let p1r = asNum(
      p.batsman_1_runs ??
        p.player_1_runs ??
        p.runs_1 ??
        p.p1_runs ??
        p.batsman1_runs,
    );
    let p1b = asNum(
      p.batsman_1_balls ??
        p.player_1_balls ??
        p.balls_1 ??
        p.p1_balls ??
        p.batsman1_balls,
    );
    let p2r = asNum(
      p.batsman_2_runs ??
        p.player_2_runs ??
        p.runs_2 ??
        p.p2_runs ??
        p.batsman2_runs,
    );
    let p2b = asNum(
      p.batsman_2_balls ??
        p.player_2_balls ??
        p.balls_2 ??
        p.p2_balls ??
        p.batsman2_balls,
    );
    const totalR = asNum(r);
    if (totalR != null) {
      if (p1r != null && p2r == null) p2r = Math.max(0, totalR - p1r);
      else if (p2r != null && p1r == null) p1r = Math.max(0, totalR - p2r);
    }
    const totalB = asNum(b);
    if (totalB != null) {
      if (p1b != null && p2b == null) p2b = Math.max(0, totalB - p1b);
      else if (p2b != null && p1b == null) p1b = Math.max(0, totalB - p2b);
    }
    return {
      id: `ps-${i}`,
      text: text || JSON.stringify(p),
      player1Name: n1,
      player2Name: n2,
      player1Key: k1 || undefined,
      player2Key: k2 || undefined,
      runs: runsStr,
      balls: ballsStr,
      player1Runs: p1r,
      player1Balls: p1b,
      player2Runs: p2r,
      player2Balls: p2b,
    };
  });
}

function playersToKeyMap(players: PlayerData[]): Record<string, PlayerData> {
  const out: Record<string, PlayerData> = {};
  for (const pl of players) {
    const k = pl.key ? String(pl.key) : "";
    if (k) out[k] = pl;
  }
  return out;
}

/** Map UI team column to innings `a`/`b` using `team_key` on innings when possible. */
export function inningKeyForTeamColumn(
  column: "teamA" | "teamB",
  team1Key: string,
  team2Key: string,
  scoreCard: CurrentScoreCardData | undefined,
): "a" | "b" {
  const want = column === "teamA" ? team1Key : team2Key;
  const aKey = inningsTeamKey(scoreCard?.a);
  const bKey = inningsTeamKey(scoreCard?.b);
  if (want) {
    if (aKey && (aKey === want || aKey.includes(want) || want.includes(aKey))) {
      return "a";
    }
    if (bKey && (bKey === want || bKey.includes(want) || want.includes(bKey))) {
      return "b";
    }
  }
  return column === "teamA" ? "a" : "b";
}

/** e.g. "182/3 in 14.0" for the scorecard team header. */
export function inningsSummaryLine(inn?: InningsType | null): string {
  if (!inn) return "";
  const score = inningsToScoreString(inn);
  const o = inn as Record<string, unknown>;
  const ov = o.overs ?? o.overs_str ?? o.over;
  const ovStr = ov != null && String(ov).trim() !== "" ? String(ov) : "";
  return ovStr ? `${score} in ${ovStr}` : score;
}

export type SquadLineup = "playing" | "bench" | "substitute" | "unknown";

export type SquadPlayerItem = {
  id: string;
  name: string;
  imageUrl: string | null;
  /** e.g. "Batsman · Captain", "Bowler" */
  roleLabel?: string;
  playerKey?: string;
  /** Batsmen / all-rounders / keepers first; bowlers after */
  group: "bat" | "bowl";
  /** Playing XI vs bench when API / scorecard provides it */
  lineup: SquadLineup;
};

function capitalizeWords(s: string): string {
  return s
    .split(/\s+/)
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : ""))
    .join(" ")
    .trim();
}

/** Classify API row: bowlers last; everything else (incl. unknown) with bat group. */
function squadGroupFromRaw(p: Record<string, unknown>): "bat" | "bowl" {
  const rl = String(p.role ?? p.player_role ?? p.playing_role ?? "").toLowerCase();
  if (rl.includes("bowl")) return "bowl";
  return "bat";
}

/** Per-player playing XI / bench / substitute hints from squad API rows. */
function lineupFromPlayerRaw(p: Record<string, unknown>): SquadLineup {
  if (
    p.is_playing === true ||
    p.in_playing_xi === true ||
    p.playing_xi === true ||
    p.is_playing11 === true ||
    p.in_playing11 === true
  ) {
    return "playing";
  }
  if (
    p.is_substitute === true ||
    p.substitute === true ||
    p.is_impact_sub === true ||
    p.is_impact_substitute === true
  ) {
    return "substitute";
  }
  if (p.is_bench === true || p.bench === true) {
    return "bench";
  }
  if (p.is_playing === false || p.in_playing_xi === false) {
    return "bench";
  }
  const st = String(p.squad_status ?? p.availability ?? p.status ?? "").toLowerCase();
  if (st.includes("playing") && st.includes("xi")) return "playing";
  if (st.includes("substitute") || st.includes("replacement")) return "substitute";
  if (st.includes("bench") || st.includes("reserve")) return "bench";
  return "unknown";
}

function addXiKeysFromArray(keys: Set<string>, arr: unknown) {
  if (!Array.isArray(arr)) return;
  for (const x of arr) {
    const k = String(x).trim();
    if (k) keys.add(k);
  }
}

/**
 * Collect playing-XI player keys (same idea as cric_arabia `squad.playing_xi`):
 * match detail `otherInfo.squad[teamKey].playing_xi`, scorecard innings, raw scoreboard.
 */
export function extractPlayingXiKeysForTeam(
  teamKey: string,
  opts: {
    matchDetail?: Record<string, unknown> | null;
    scoreboardRaw?: unknown;
    scoreCard?: CurrentScoreCardData | null;
  },
): Set<string> | null {
  if (!teamKey?.trim()) return null;
  const out = new Set<string>();

  const md = opts.matchDetail;
  if (md && typeof md === "object") {
    const oi = md.otherInfo as Record<string, unknown> | undefined;
    const squad = oi?.squad as Record<string, unknown> | undefined;
    const teamSquad = squad?.[teamKey] as Record<string, unknown> | undefined;
    if (teamSquad && typeof teamSquad === "object") {
      addXiKeysFromArray(out, teamSquad.playing_xi);
    }
  }

  const sc = opts.scoreCard;
  if (sc) {
    for (const inn of [sc.a, sc.b]) {
      if (!inn || typeof inn !== "object") continue;
      const tk = inningsTeamKey(inn);
      if (
        !tk ||
        (tk !== teamKey && !tk.includes(teamKey) && !teamKey.includes(tk))
      ) {
        continue;
      }
      const o = inn as Record<string, unknown>;
      addXiKeysFromArray(out, o.playing_xi);
    }
  }

  const raw = opts.scoreboardRaw;
  if (raw && typeof raw === "object") {
    const r = raw as Record<string, unknown>;
    const trySquad = (squad: unknown) => {
      if (!squad || typeof squad !== "object") return;
      const teamSquad = (squad as Record<string, unknown>)[teamKey] as
        | Record<string, unknown>
        | undefined;
      if (teamSquad && typeof teamSquad === "object") {
        addXiKeysFromArray(out, teamSquad.playing_xi);
      }
    };
    trySquad(r.squad);
    const oi = r.otherInfo as Record<string, unknown> | undefined;
    if (oi?.squad) trySquad(oi.squad);
  }

  return out.size > 0 ? out : null;
}

function replacementKeyFromEntry(entry: unknown): string {
  if (typeof entry === "string") return entry.trim();
  if (!entry || typeof entry !== "object") return "";
  const o = entry as Record<string, unknown>;
  const inn = o.player_in ?? o.playerIn ?? o.in_player ?? o.in;
  if (typeof inn === "string") return inn.trim();
  if (inn && typeof inn === "object" && !Array.isArray(inn)) {
    return String((inn as Record<string, unknown>).key ?? "").trim();
  }
  return "";
}

function addReplacementKeysFromArray(keys: Set<string>, arr: unknown) {
  if (!Array.isArray(arr)) return;
  for (const x of arr) {
    const k = replacementKeyFromEntry(x);
    if (k) keys.add(k);
  }
}

/**
 * Replacement / impact-sub player keys (`replacements[].player_in`) — same as web
 * `Cricket_Gyan_Frontened` `MatchSquad.tsx` `replacementIds`.
 */
export function extractReplacementKeysForTeam(
  teamKey: string,
  opts: {
    matchDetail?: Record<string, unknown> | null;
    scoreboardRaw?: unknown;
    scoreCard?: CurrentScoreCardData | null;
  },
): Set<string> | null {
  if (!teamKey?.trim()) return null;
  const out = new Set<string>();

  const md = opts.matchDetail;
  if (md && typeof md === "object") {
    const oi = md.otherInfo as Record<string, unknown> | undefined;
    const squad = oi?.squad as Record<string, unknown> | undefined;
    const teamSquad = squad?.[teamKey] as Record<string, unknown> | undefined;
    if (teamSquad && typeof teamSquad === "object") {
      addReplacementKeysFromArray(out, teamSquad.replacements);
    }
  }

  const sc = opts.scoreCard;
  if (sc) {
    for (const inn of [sc.a, sc.b]) {
      if (!inn || typeof inn !== "object") continue;
      const tk = inningsTeamKey(inn);
      if (
        !tk ||
        (tk !== teamKey && !tk.includes(teamKey) && !teamKey.includes(tk))
      ) {
        continue;
      }
      const o = inn as Record<string, unknown>;
      addReplacementKeysFromArray(out, o.replacements);
    }
  }

  const raw = opts.scoreboardRaw;
  if (raw && typeof raw === "object") {
    const r = raw as Record<string, unknown>;
    const trySquad = (squad: unknown) => {
      if (!squad || typeof squad !== "object") return;
      const teamSquad = (squad as Record<string, unknown>)[teamKey] as
        | Record<string, unknown>
        | undefined;
      if (teamSquad && typeof teamSquad === "object") {
        addReplacementKeysFromArray(out, teamSquad.replacements);
      }
    };
    trySquad(r.squad);
    const oi = r.otherInfo as Record<string, unknown> | undefined;
    if (oi?.squad) trySquad(oi.squad);
  }

  return out.size > 0 ? out : null;
}

/**
 * Classify squad like web `MatchSquad`: **Playing XI** → **Substitute** (`player_in`)
 * → **Bench** (everyone else). XI membership wins if a key appears in both lists.
 */
export function applySquadLineupBuckets(
  squad: SquadPlayerItem[],
  xiKeys: Set<string> | null,
  replacementKeys: Set<string> | null,
): SquadPlayerItem[] {
  const hasXi = Boolean(xiKeys && xiKeys.size > 0);
  const hasRepl = Boolean(replacementKeys && replacementKeys.size > 0);

  return squad.map((s) => {
    const k = String(s.playerKey ?? s.id).trim();
    const keyIn = (set: Set<string>) =>
      Boolean(
        (k && set.has(k)) ||
          (s.playerKey && set.has(String(s.playerKey).trim())),
      );

    if (hasXi && keyIn(xiKeys!)) {
      return { ...s, lineup: "playing" };
    }
    if (hasRepl && keyIn(replacementKeys!)) {
      return { ...s, lineup: "substitute" };
    }
    if (hasXi) {
      return { ...s, lineup: "bench" };
    }

    if (s.lineup === "substitute" || s.lineup === "playing" || s.lineup === "bench") {
      return s;
    }
    return s;
  });
}

/** @deprecated Use `applySquadLineupBuckets` with replacement keys from `extractReplacementKeysForTeam`. */
export function applyPlayingXiLineup(
  squad: SquadPlayerItem[],
  xiKeys: Set<string> | null,
): SquadPlayerItem[] {
  return applySquadLineupBuckets(squad, xiKeys, null);
}

/**
 * Build section list: Playing XI, Substitute (`replacements[].player_in`), Bench
 * (includes unknown when XI keys exist). One "Squad" section when unclassified only.
 */
export function buildSquadSections(
  players: SquadPlayerItem[],
): { title: string; data: SquadPlayerItem[] }[] {
  const sorted = (arr: SquadPlayerItem[]) => sortSquadPlayersForDisplay(arr);
  const playing = sorted(players.filter((p) => p.lineup === "playing"));
  const substitutes = sorted(players.filter((p) => p.lineup === "substitute"));
  const bench = sorted(players.filter((p) => p.lineup === "bench"));
  const unknown = sorted(players.filter((p) => p.lineup === "unknown"));

  if (
    playing.length === 0 &&
    substitutes.length === 0 &&
    bench.length === 0 &&
    unknown.length === 0
  ) {
    return [{ title: "Squad", data: sorted(players) }];
  }

  if (
    playing.length === 0 &&
    substitutes.length === 0 &&
    bench.length === 0 &&
    unknown.length > 0
  ) {
    return [{ title: "Squad", data: sorted(players) }];
  }

  const sections: { title: string; data: SquadPlayerItem[] }[] = [];
  if (playing.length > 0) {
    sections.push({ title: "Playing XI", data: playing });
  }
  if (substitutes.length > 0) {
    sections.push({ title: "Substitute", data: substitutes });
  }
  const benchAll = [...bench, ...unknown];
  if (benchAll.length > 0) {
    sections.push({
      title: "Bench",
      data: sortSquadPlayersForDisplay(benchAll),
    });
  }
  return sections;
}

/** Build a short role line from squad / player API fields. */
export function formatSquadRoleLabel(p: Record<string, unknown>): string {
  const role = String(p.role ?? p.player_role ?? p.playing_role ?? "").trim();
  const rl = role.toLowerCase();
  const isCap = Boolean(p.is_captain ?? p.captain ?? rl.includes("captain"));
  const isWk =
    Boolean(p.wicket_keeper ?? p.is_wicket_keeper) ||
    rl.includes("wicket") ||
    rl.includes("keeper") ||
    rl === "wk";

  const parts: string[] = [];

  if (rl.includes("bowl") && !rl.includes("bat")) {
    parts.push("Bowler");
  } else if (rl.includes("all")) {
    parts.push("All-rounder");
  } else if (isWk || rl.includes("wicket") || rl.includes("keeper") || rl === "wk") {
    parts.push("Wicket-keeper");
  } else if (rl.includes("bat")) {
    parts.push("Batsman");
  } else if (role) {
    parts.push(capitalizeWords(role.replace(/_/g, " ")));
  }

  if (isCap) {
    parts.push("Captain");
  }

  return [...new Set(parts)].join(" · ");
}

function playerDataToRoleRecord(pl: PlayerData): Record<string, unknown> {
  const o = pl as Record<string, unknown>;
  return {
    role: o.role,
    player_role: o.player_role,
    playing_role: o.playing_role,
    is_captain: o.is_captain,
    captain: o.captain,
    wicket_keeper: o.wicket_keeper,
    is_wicket_keeper: o.is_wicket_keeper,
  };
}

/** First non-empty image URL from common STEM / squad API shapes. */
export function extractPlayerImageUrl(p: Record<string, unknown>): string | null {
  const candidates = [
    p.profile_pic,
    p.profile_picture,
    p.profile_image_url,
    p.headshot,
    p.head_shot,
    p.player_image,
    p.player_image_url,
    p.image_url,
    p.photo_url,
    p.profile_image,
    p.image,
    p.avatar,
    p.img,
    p.photo,
    p.picture,
    p.thumbnail,
    p.thumb,
  ];
  for (const c of candidates) {
    if (typeof c === "string" && c.trim().length > 0) {
      return c.trim();
    }
  }
  return null;
}

/** Fill missing roles from scorecard `players` for the same team. */
export function enrichSquadFromScorecard(
  squad: SquadPlayerItem[],
  scorePlayers: PlayerData[] | undefined,
  teamKey: string,
): SquadPlayerItem[] {
  if (!scorePlayers?.length || !teamKey) return squad;
  return squad.map((s) => {
    if (s.roleLabel && s.imageUrl) return s;
    const match = scorePlayers.find((pl) => {
      if (pl.team_key && pl.team_key !== teamKey) return false;
      const k = pl.key ?? "";
      if (k && (k === s.playerKey || k === s.id)) return true;
      const n = String(pl.name ?? "")
        .trim()
        .toLowerCase();
      return n && n === s.name.trim().toLowerCase();
    });
    if (!match) return s;
    const mrec = match as Record<string, unknown>;
    const label = formatSquadRoleLabel(playerDataToRoleRecord(match));
    const g = squadGroupFromRaw(playerDataToRoleRecord(match));
    const fromScoreImg = extractPlayerImageUrl(mrec);
    return {
      ...s,
      roleLabel: label || s.roleLabel,
      group: g,
      lineup: s.lineup,
      imageUrl: s.imageUrl ?? fromScoreImg ?? null,
    };
  });
}

export function sortSquadPlayersForDisplay(players: SquadPlayerItem[]): SquadPlayerItem[] {
  return [...players].sort((a, b) => {
    if (a.group !== b.group) {
      return a.group === "bat" ? -1 : 1;
    }
    return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
  });
}

/** Loose team / innings key match (feed keys are not always identical strings). */
export function inningsKeyMatchesBatting(innKey: string, battingKey: string): boolean {
  if (!innKey || !battingKey) return false;
  return (
    innKey === battingKey ||
    innKey.includes(battingKey) ||
    battingKey.includes(innKey)
  );
}

export function inningsOversBallCount(inn: InningsType | undefined): number {
  if (!inn || typeof inn !== "object") return 0;
  const o = inn as Record<string, unknown>;
  const s = String(o.overs ?? o.overs_str ?? "0").trim();
  const m = s.match(/^(\d+)\.(\d+)$/);
  if (m) return parseInt(m[1], 10) * 6 + parseInt(m[2], 10);
  const m2 = s.match(/^(\d+)$/);
  if (m2) return parseInt(m2[1], 10) * 6;
  return 0;
}

const DEFAULT_MAX_WICKETS_ODI = 10;

export function inningsWicketsFromBlob(inn: InningsType | undefined): number {
  if (!inn || typeof inn !== "object") return 0;
  const o = flattenInningsApiShape(inn);
  const wk = o.wickets ?? o.wk;
  if (typeof wk === "number" && Number.isFinite(wk)) {
    return Math.max(0, Math.floor(wk));
  }
  const str = String(o.score_str ?? "").trim();
  const m = str.match(/\/(\d+)\b/);
  if (m) return parseInt(m[1], 10);
  return 0;
}

function inningsAllOut(
  inn: InningsType | undefined,
  maxWickets = DEFAULT_MAX_WICKETS_ODI,
): boolean {
  return inningsWicketsFromBlob(inn) >= maxWickets;
}

function inningsLooksStarted(inn: InningsType | undefined): boolean {
  if (!inn || typeof inn !== "object") return false;
  if (inningsOversBallCount(inn) > 0) return true;
  if (inningsWicketsFromBlob(inn) > 0) return true;
  const o = flattenInningsApiShape(inn);
  const r = Number(o.runs ?? o.score_runs ?? o.total_runs ?? 0);
  return Number.isFinite(r) && r > 0;
}

function latestBattingLetterFromBalls(rows: BallByBallData[]): "a" | "b" | null {
  for (let ri = rows.length - 1; ri >= 0; ri -= 1) {
    const row = rows[ri] as unknown as Record<string, unknown>;
    const balls = rows[ri]?.over?.balls ?? [];
    for (let bi = balls.length - 1; bi >= 0; bi -= 1) {
      const ball = balls[bi] as unknown as Record<string, unknown>;
      const fromBattingTeam = sideLetterFromRaw(
        ball.batting_team ??
          ball.batting_team_key ??
          ball.team_key ??
          ball.team,
      );
      if (fromBattingTeam) return fromBattingTeam;
      const fromInnings = sideLetterFromRaw(
        ball.innings ?? ball.innings_index ?? ball.inning,
      );
      if (fromInnings) return fromInnings;
    }
    const fromRow = sideLetterFromRaw(
      row.batting_team ?? row.batting_team_key ?? row.team_key ?? row.team,
    );
    if (fromRow) return fromRow;
  }
  return null;
}

/**
 * Innings currently batting (Live summary + batter/bowler strip).
 * Uses wickets / chase target / which innings has started — **not** “more overs”
 * alone (a completed 45.5-over 1st innings would otherwise beat a 38.2 chase).
 */
export function pickInningsForCrr(
  scoreCard: CurrentScoreCardData | undefined,
  rows: BallByBallData[],
): InningsType | undefined {
  if (!scoreCard) return undefined;
  const a = scoreCard.a;
  const b = scoreCard.b;
  const latestLetter = latestBattingLetterFromBalls(rows);
  if (latestLetter === "a") return a;
  if (latestLetter === "b") return b;
  const allA = inningsAllOut(a);
  const allB = inningsAllOut(b);
  const ca = inningsOversBallCount(a);
  const cb = inningsOversBallCount(b);
  const second = scoreCard.first_batting === "a" ? b : a;
  const first = scoreCard.first_batting === "a" ? a : b;
  const targetRuns = Number(scoreCard.target?.runs ?? 0);

  if (allA && !allB) return b;
  if (allB && !allA) return a;

  if (ca > 0 && cb === 0 && !allA) return a;
  if (cb > 0 && ca === 0 && !allB) return b;

  const play = String(scoreCard.play_status ?? "").toLowerCase();
  const st = String(scoreCard.status ?? "").toLowerCase();
  if (st === "completed" || play === "result" || play === "completed") {
    if (cb > ca) return b;
    if (ca > cb) return a;
    return scoreCard.first_batting === "a" ? b : a;
  }

  if (!allA && !allB) {
    if (targetRuns > 0 && inningsLooksStarted(second)) {
      return second;
    }
    if (inningsLooksStarted(second) && !inningsLooksStarted(first)) {
      return second;
    }
    if (cb > ca) return b;
    if (ca > cb) return a;
  }

  if (!allA) return a;
  if (!allB) return b;

  return scoreCard.first_batting === "a" ? b : a;
}

export function inningLetterForInningsBlob(
  scoreCard: CurrentScoreCardData,
  inn: InningsType | undefined,
): "a" | "b" | null {
  if (!inn) return null;
  if (inn === scoreCard.a) return "a";
  if (inn === scoreCard.b) return "b";
  const kt = inningsTeamKey(inn);
  const ka = inningsTeamKey(scoreCard.a);
  const kb = inningsTeamKey(scoreCard.b);
  if (kt) {
    if (inningsKeyMatchesBatting(ka, kt)) return "a";
    if (inningsKeyMatchesBatting(kb, kt)) return "b";
  }
  const fa = flattenInningsApiShape(scoreCard.a);
  const fb = flattenInningsApiShape(scoreCard.b);
  const fi = flattenInningsApiShape(inn);
  const ca = String(fa.code ?? fa.alternate_code ?? "").trim().toUpperCase();
  const cb = String(fb.code ?? fb.alternate_code ?? "").trim().toUpperCase();
  const ci = String(fi.code ?? fi.alternate_code ?? "").trim().toUpperCase();
  if (ci && ca && ci === ca) return "a";
  if (ci && cb && ci === cb) return "b";
  return null;
}

function isAtCreaseBatter(r: BattingRow): boolean {
  const d = (r.dismissal ?? "").trim().toLowerCase();
  if (!d) return true;
  return d === "not out" || d === "batting";
}

/** `otherInfo.players` map (same structure as web `scoreData.otherInfo.players`). */
function otherInfoPlayersFromSource(src: unknown): Record<string, unknown> | null {
  if (!src || typeof src !== "object" || Array.isArray(src)) return null;
  const oi = (src as Record<string, unknown>).otherInfo as
    | Record<string, unknown>
    | undefined;
  const pm = oi?.players;
  if (pm && typeof pm === "object" && !Array.isArray(pm)) {
    return pm as Record<string, unknown>;
  }
  return null;
}

function mergeOtherInfoPlayerMaps(
  a: Record<string, unknown> | null | undefined,
  b: Record<string, unknown> | null | undefined,
): Record<string, unknown> | null {
  const out: Record<string, unknown> = {};
  for (const src of [a, b]) {
    if (!src) continue;
    for (const [k, v] of Object.entries(src)) {
      out[k] = v;
    }
  }
  return Object.keys(out).length ? out : null;
}

/** Match STEM map keys ↔ `player.key` when formats differ. */
export function keysLooselyEqual(a: string, b: string): boolean {
  const ta = String(a ?? "").trim().toLowerCase();
  const tb = String(b ?? "").trim().toLowerCase();
  if (!ta || !tb) return false;
  if (ta === tb) return true;
  if (ta.includes(tb) || tb.includes(ta)) return true;
  return false;
}

/** Readable title from cache keys like `c__player__gull_firoza__73c15`. */
export function humanizePlayerCacheKey(key: string): string {
  const s = String(key ?? "").trim();
  if (!s) return "—";
  const parts = s.split("__").filter(Boolean);
  if (parts.length >= 2 && parts[0] === "c" && parts[1] === "player") {
    const slug = parts.slice(2, -1).join("_") || parts[2] || "";
    if (!slug) return s;
    return slug
      .split(/[_\s]+/)
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");
  }
  if (s.includes("__")) {
    const tail = s.split("__").pop() ?? s;
    return String(tail)
      .replace(/_/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }
  if (s.includes("_")) {
    return s
      .split(/[_\s]+/)
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");
  }
  return s;
}

export function playerNameFromScorecardPlayers(
  players: PlayerData[] | undefined | null,
  key: string,
): string {
  if (!key || !players?.length) return "";
  for (const p of players) {
    const rec = p as Record<string, unknown>;
    const k = String(p.key ?? rec.player_key ?? "").trim();
    if (k && (k === key || keysLooselyEqual(k, key))) {
      return String(
        p.name ?? rec.full_name ?? rec.short_name ?? rec.display_name ?? "",
      ).trim();
    }
  }
  return "";
}

export type LivePlayerKeysFromScoreboard = {
  strikerKey: string;
  nonStrikerKey: string;
  bowlerKey: string;
  prevBowlerKey: string;
};

/** Same keys as web `MatchLiveScreen` `findNestedKey(live, …)` fallbacks. */
export function readLivePlayerKeysFromScoreboard(
  raw: unknown,
): LivePlayerKeysFromScoreboard {
  const empty: LivePlayerKeysFromScoreboard = {
    strikerKey: "",
    nonStrikerKey: "",
    bowlerKey: "",
    prevBowlerKey: "",
  };
  if (!raw || typeof raw !== "object") return empty;
  const live = (raw as Record<string, unknown>).live as
    | Record<string, unknown>
    | undefined;
  if (!live || typeof live !== "object") return empty;
  const pick = (...keys: string[]): string => {
    for (const k of keys) {
      const v = live[k];
      if (typeof v === "string" && v.trim()) return v.trim();
      if (v && typeof v === "object" && !Array.isArray(v)) {
        const o = v as Record<string, unknown>;
        const nk = String(
          o.key ?? o.player_key ?? o.playerKey ?? o.id ?? "",
        ).trim();
        if (nk) return nk;
      }
    }
    return "";
  };
  return {
    strikerKey: pick(
      "striker_key",
      "striker",
      "batsman_key",
      "batsman",
      "batter",
    ),
    nonStrikerKey: pick(
      "non_striker_key",
      "non_striker",
      "nonStriker",
      "runner",
    ),
    bowlerKey: pick(
      "bowler_key",
      "current_bowler_key",
      "bowler",
      "current_bowler",
    ),
    prevBowlerKey: pick(
      "prev_over_bowler_key",
      "prev_over_bowler",
      "previous_bowler_key",
      "previous_bowler",
      "last_bowler_key",
      "last_bowler",
    ),
  };
}

function pickPlayerDisplayFromEntry(entry: Record<string, unknown> | undefined): string {
  if (!entry) return "";
  const pl = (entry.player ?? {}) as Record<string, unknown>;
  return String(
    pl.name ??
      pl.full_name ??
      pl.short_name ??
      pl.display_name ??
      pl.player_name ??
      "",
  ).trim();
}

/** `live.recent_players` entry for this player id (slot = striker | non_striker | bowler | …). */
function findRecentPlayerSlot(
  raw: unknown,
  playerId: string,
): { slot: string; entry: Record<string, unknown> } | null {
  if (!playerId || !raw || typeof raw !== "object") return null;
  const live = (raw as Record<string, unknown>).live as
    | Record<string, unknown>
    | undefined;
  const rp = live?.recent_players;
  if (!rp || typeof rp !== "object" || Array.isArray(rp)) return null;
  for (const [slot, slotVal] of Object.entries(rp)) {
    if (!slotVal || typeof slotVal !== "object" || Array.isArray(slotVal)) continue;
    const e = slotVal as Record<string, unknown>;
    const k = String(e.key ?? e.player_key ?? "").trim();
    if (!k) continue;
    if (k === playerId || keysLooselyEqual(k, playerId)) {
      return { slot, entry: e };
    }
  }
  return null;
}

/** Display names from `live.recent_players` (striker, non_striker, bowler, prev_over_bowler). */
function playerNameFromRecentPlayers(raw: unknown, playerId: string): string {
  const hit = findRecentPlayerSlot(raw, playerId);
  if (!hit) return "";
  const n = String(
    hit.entry.name ??
      hit.entry.full_name ??
      hit.entry.short_name ??
      hit.entry.display_name ??
      "",
  ).trim();
  return n;
}

function isBattingRecentSlot(slot: string): boolean {
  const s = slot.toLowerCase();
  if (s === "striker") return true;
  // recent_players batting slots: striker, non_striker, runner (same naming as live keys)
  if (s === "non_striker" || s === "non" || s === "runner") return true;
  return false;
}

function isBowlingRecentSlot(slot: string): boolean {
  const s = slot.toLowerCase();
  return s === "bowler" || s === "prev_over_bowler" || s === "previous_bowler";
}

/** Overs string from `live.recent_players.*.stats` (STEM: overs array, balls, or string). */
function oversStringFromRecentBowlerStats(stats: Record<string, unknown>): string {
  const o = stats.overs;
  if (typeof o === "string" && o.trim()) return o.trim();
  if (typeof o === "number" && Number.isFinite(o) && o >= 0) return String(o);
  if (Array.isArray(o) && o.length >= 2) {
    const full = Number(o[0]);
    const b = Number(o[1]);
    if (Number.isFinite(full) && Number.isFinite(b)) {
      return `${Math.max(0, Math.floor(full))}.${Math.min(5, Math.max(0, Math.floor(b)))}`;
    }
  }
  if (Array.isArray(o) && o.length === 1) {
    const only = Number(o[0]);
    if (Number.isFinite(only)) return String(only);
  }
  const balls = Number(stats.balls ?? stats.legal_balls);
  if (Number.isFinite(balls) && balls > 0) {
    return `${Math.floor(balls / 6)}.${balls % 6}`;
  }
  return "0.0";
}

function applyRecentPlayersToBattingRow(row: BattingRow, raw: unknown): BattingRow {
  const hit = findRecentPlayerSlot(raw, row.id);
  if (!hit || !isBattingRecentSlot(hit.slot)) return row;
  const s = hit.entry.stats as Record<string, unknown> | undefined;
  if (!s || typeof s !== "object" || Array.isArray(s)) return row;
  const hasFigures =
    s.runs != null ||
    s.balls != null ||
    s.fours != null ||
    s["4s"] != null ||
    s.sixes != null ||
    s["6s"] != null ||
    s.strike_rate != null ||
    s.sr != null ||
    s.SR != null;
  if (!hasFigures) return row;
  const next = { ...row };
  if (s.runs !== undefined && s.runs !== null) next.runs = String(s.runs);
  if (s.balls !== undefined && s.balls !== null) next.balls = String(s.balls);
  const f4 = s.fours ?? s["4s"];
  if (f4 !== undefined && f4 !== null) next.fours = String(f4);
  const s6 = s.sixes ?? s["6s"];
  if (s6 !== undefined && s6 !== null) next.sixes = String(s6);
  if (s.strike_rate !== undefined && s.strike_rate !== null) {
    next.sr = String(s.strike_rate);
  } else if (s.sr !== undefined && s.sr !== null) {
    next.sr = String(s.sr);
  } else if (s.SR !== undefined && s.SR !== null) {
    next.sr = String(s.SR);
  }
  return next;
}

function applyRecentPlayersToBowlingRow(row: BowlingRow, raw: unknown): BowlingRow {
  const hit = findRecentPlayerSlot(raw, row.id);
  if (!hit || !isBowlingRecentSlot(hit.slot)) return row;
  const s = hit.entry.stats as Record<string, unknown> | undefined;
  if (!s || typeof s !== "object" || Array.isArray(s)) return row;
  const hasFigures =
    s.balls != null ||
    s.runs != null ||
    s.wickets != null ||
    s.overs != null ||
    s.economy != null ||
    s.econ != null ||
    s.eco != null;
  if (!hasFigures) return row;
  const brk = (s.balls_breakup as Record<string, unknown>) ?? {};
  const next = { ...row };
  next.overs = oversStringFromRecentBowlerStats(s);
  if (s.maiden_overs !== undefined && s.maiden_overs !== null) {
    next.maidens = String(s.maiden_overs);
  } else if (s.maidens !== undefined && s.maidens !== null) {
    next.maidens = String(s.maidens);
  }
  if (s.runs !== undefined && s.runs !== null) next.runs = String(s.runs);
  if (s.wickets !== undefined && s.wickets !== null) next.wickets = String(s.wickets);
  if (s.economy !== undefined && s.economy !== null) {
    next.economy = String(s.economy);
  } else if (s.econ !== undefined && s.econ !== null) {
    next.economy = String(s.econ);
  } else if (s.eco !== undefined && s.eco !== null) {
    next.economy = String(s.eco);
  }
  next.noBalls = String(brk.no_balls ?? s.no_balls ?? s.nb ?? row.noBalls ?? 0);
  next.wides = String(brk.wides ?? s.wides ?? s.wd ?? row.wides ?? 0);
  return next;
}

/** Resolve name from `otherInfo.players` (map key often equals row `player_key`). */
export function playerNameFromOtherInfoMap(
  pm: Record<string, unknown> | null,
  key: string,
): string {
  if (!key) return humanizePlayerCacheKey(key);
  if (!pm) return humanizePlayerCacheKey(key);
  const direct = pm[key] as Record<string, unknown> | undefined;
  const n0 = pickPlayerDisplayFromEntry(direct);
  if (n0) return n0;
  for (const [mk, ent] of Object.entries(pm)) {
    if (mk === key || keysLooselyEqual(mk, key)) {
      const n = pickPlayerDisplayFromEntry(ent as Record<string, unknown>);
      if (n) return n;
    }
  }
  for (const entry of Object.values(pm)) {
    const p = entry as Record<string, unknown>;
    const pl = (p.player ?? {}) as Record<string, unknown>;
    const k = String(pl.key ?? pl.player_key ?? "").trim();
    if (k && (k === key || keysLooselyEqual(k, key))) {
      const n = pickPlayerDisplayFromEntry(entry as Record<string, unknown>);
      if (n) return n;
    }
  }
  return humanizePlayerCacheKey(key);
}

/** Live tab / strips: XI list → `live.recent_players` → otherInfo → title-case STEM slug. */
export function displayPlayerNameForLive(
  scoreCard: CurrentScoreCardData | undefined,
  pm: Record<string, unknown> | null,
  playerId: string,
  rowFallbackName?: string,
  scoreboardRaw?: unknown,
): string {
  const fromXi = playerNameFromScorecardPlayers(scoreCard?.players, playerId);
  if (fromXi) return fromXi;

  const raw = String(rowFallbackName ?? "").trim();
  const decent =
    raw &&
    raw !== "—" &&
    raw !== playerId &&
    (raw.includes(" ") || (!raw.includes("__") && !raw.includes("_")));
  if (decent) return raw;

  const fromRecent = playerNameFromRecentPlayers(scoreboardRaw, playerId);
  if (fromRecent) return fromRecent;

  return playerNameFromOtherInfoMap(pm, playerId);
}

/** Not-out batters for an innings letter from `otherInfo.players` (web `battingRows` loop). */
export function battingRowsNotOutFromOtherInfo(
  playersMap: Record<string, unknown>,
  inningLetter: "a" | "b",
): BattingRow[] {
  const out: BattingRow[] = [];
  for (const [mapKey, entry] of Object.entries(playersMap)) {
    const p = entry as Record<string, unknown>;
    const score = p.score as Record<string, unknown> | undefined;
    if (!score) continue;
    for (const innRaw of Object.values(score)) {
      const inn = innRaw as Record<string, unknown>;
      const batting = inn.batting as Record<string, unknown> | undefined;
      if (!batting) continue;
      if (batting.dismissal) continue;
      const batScore = batting.score as Record<string, unknown> | undefined;
      if (!batScore) continue;
      const idx = String(batScore.innings_index ?? "");
      if (!idx.startsWith(inningLetter)) continue;
      const player = (p.player ?? {}) as Record<string, unknown>;
      const id = String(
        mapKey || player.key || player.player_key || "",
      ).trim();
      if (!id) continue;
      const nameRaw = String(
        player.name ??
          player.full_name ??
          player.short_name ??
          player.display_name ??
          "",
      ).trim();
      const name =
        nameRaw || playerNameFromOtherInfoMap(playersMap, id) || humanizePlayerCacheKey(id);
      out.push({
        id,
        name,
        runs: String(batScore.runs ?? 0),
        balls: String(batScore.balls ?? 0),
        fours: String(batScore.fours ?? batScore["4s"] ?? 0),
        sixes: String(batScore.sixes ?? batScore["6s"] ?? 0),
        sr: String(
          batScore.strike_rate ??
            batScore.sr ??
            batScore.SR ??
            (batScore as { strike_rate_str?: string }).strike_rate_str ??
            "—",
        ),
        dismissal: undefined,
        isStriker: isStrikerBatsman({
          ...(batting as Record<string, unknown>),
          ...(batScore as Record<string, unknown>),
        } as Record<string, unknown>),
      });
    }
  }
  return dedupeBattingRowsPreferRicher(out);
}

function dedupeBattingRowsPreferRicher(rows: BattingRow[]): BattingRow[] {
  const byId = new Map<string, BattingRow>();
  for (const r of rows) {
    const prev = byId.get(r.id);
    if (!prev) {
      byId.set(r.id, r);
      continue;
    }
    const pb = parseInt(String(prev.balls).replace(/,/g, ""), 10) || 0;
    const rb = parseInt(String(r.balls).replace(/,/g, ""), 10) || 0;
    byId.set(r.id, rb >= pb ? r : prev);
  }
  return Array.from(byId.values());
}

function dedupeBowlingRowsPreferRicher(rows: BowlingRow[]): BowlingRow[] {
  const byId = new Map<string, BowlingRow>();
  for (const r of rows) {
    const prev = byId.get(r.id);
    if (!prev) {
      byId.set(r.id, r);
      continue;
    }
    const po = parseFloat(String(prev.overs).replace(/,/g, "")) || 0;
    const ro = parseFloat(String(r.overs).replace(/,/g, "")) || 0;
    byId.set(r.id, ro >= po ? r : prev);
  }
  return Array.from(byId.values());
}

/** Bowling figures for an innings letter from `otherInfo.players` (web loop). */
export function bowlingRowsFromOtherInfoForInnings(
  playersMap: Record<string, unknown>,
  inningLetter: "a" | "b",
): BowlingRow[] {
  const out: BowlingRow[] = [];
  for (const [mapKey, entry] of Object.entries(playersMap)) {
    const p = entry as Record<string, unknown>;
    const score = p.score as Record<string, unknown> | undefined;
    if (!score) continue;
    for (const innRaw of Object.values(score)) {
      const inn = innRaw as Record<string, unknown>;
      const bowling = inn.bowling as Record<string, unknown> | undefined;
      if (!bowling) continue;
      const bowlScore = bowling.score as Record<string, unknown> | undefined;
      if (!bowlScore) continue;
      const idx = String(bowlScore.innings_index ?? "");
      if (!idx.startsWith(inningLetter)) continue;
      const player = (p.player ?? {}) as Record<string, unknown>;
      const brk = bowlScore.balls_breakup as Record<string, unknown> | undefined;
      const id = String(mapKey || player.key || player.player_key || "").trim();
      const nameRaw = String(
        player.name ?? player.full_name ?? player.short_name ?? "",
      ).trim();
      const name =
        nameRaw || playerNameFromOtherInfoMap(playersMap, id) || humanizePlayerCacheKey(id);
      out.push(
        mapOneBowler(
          {
            key: id,
            player_key: id,
            bowler_name: name,
            name,
            overs: bowlScore.overs,
            maidens: bowlScore.maiden_overs ?? bowlScore.maidens ?? bowlScore.M,
            runs: bowlScore.runs,
            wickets: bowlScore.wickets,
            economy: bowlScore.economy ?? bowlScore.econ ?? bowlScore.eco,
            no_balls: brk?.no_balls ?? brk?.nb,
            wides: brk?.wides ?? brk?.wd,
            is_striker: bowlScore.is_current,
            current_bowler: bowlScore.is_current,
          } as Record<string, unknown>,
          out.length,
        ),
      );
    }
  }
  return dedupeBowlingRowsPreferRicher(out);
}

function inningsSlotFromLetterForLive(
  scoreCard: CurrentScoreCardData,
  letter: "a" | "b",
): 0 | 1 {
  return letter === scoreCard.first_batting ? 0 : 1;
}

function deriveBattingPairFromBallsWebStyle(
  rows: BallByBallData[],
  scoreCard: CurrentScoreCardData,
  letter: "a" | "b",
  keys: LivePlayerKeysFromScoreboard,
  playersMap: Record<string, unknown> | null,
  scoreboardRaw?: unknown,
): BattingRow[] {
  const slot = inningsSlotFromLetterForLive(scoreCard, letter);
  const opts: BallByBallToCommentaryOpts = { scoreCard };
  const filtered = filterBallRowsByCommentaryInningsSlot(rows, slot, opts);
  const nameFor = (k: string) =>
    displayPlayerNameForLive(scoreCard, playersMap, k, "", scoreboardRaw);
  const seen = new Set<string>();
  const orderedKeys: string[] = [];
  for (let ri = filtered.length - 1; ri >= 0; ri--) {
    const balls = filtered[ri]?.over?.balls ?? [];
    for (let bi = balls.length - 1; bi >= 0; bi--) {
      const ball = balls[bi] as Record<string, unknown>;
      const ts = ball.team_score as Record<string, unknown> | undefined;
      if (ts?.is_wicket === true) continue;
      const bs = ball.batsman as Record<string, unknown> | undefined;
      const bKey = String(bs?.player_key ?? "").trim();
      const nsKey = String(ball.non_striker_key ?? "").trim();
      for (const key of [bKey, nsKey]) {
        if (!key || seen.has(key)) continue;
        seen.add(key);
        orderedKeys.push(key);
        if (orderedKeys.length >= 2) break;
      }
      if (orderedKeys.length >= 2) break;
    }
    if (orderedKeys.length >= 2) break;
  }
  const toRow = (key: string, striker: boolean): BattingRow => ({
    id: key,
    name: nameFor(key),
    runs: "0",
    balls: "0",
    fours: "0",
    sixes: "0",
    sr: "—",
    isStriker: striker,
  });
  const out: BattingRow[] = [];
  if (orderedKeys.length) {
    const sKey = keys.strikerKey;
    for (const key of orderedKeys) {
      const striker = Boolean(sKey) ? key === sKey : out.length === 0;
      out.push(toRow(key, striker));
    }
  }
  if (!out.length && keys.strikerKey) {
    out.push(toRow(keys.strikerKey, true));
  }
  if (out.length === 1 && keys.nonStrikerKey && keys.nonStrikerKey !== out[0]?.id) {
    out.push(toRow(keys.nonStrikerKey, false));
  }
  if (!out.length) return [];
  const oi = playersMap
    ? dedupeBattingRowsPreferRicher(
        battingRowsNotOutFromOtherInfo(playersMap, letter),
      )
    : [];
  const byOi = new Map(oi.map((r) => [r.id, r]));
  return out.slice(0, 2).map((r) => {
    const hit = byOi.get(r.id);
    if (!hit) return r;
    return {
      ...hit,
      isStriker: r.isStriker,
    };
  });
}

function deriveBowlingPairFromBallsWebStyle(
  rows: BallByBallData[],
  scoreCard: CurrentScoreCardData,
  letter: "a" | "b",
  keys: LivePlayerKeysFromScoreboard,
  playersMap: Record<string, unknown> | null,
  scoreboardRaw?: unknown,
): BowlingRow[] {
  const slot = inningsSlotFromLetterForLive(scoreCard, letter);
  const opts: BallByBallToCommentaryOpts = { scoreCard };
  const filtered = filterBallRowsByCommentaryInningsSlot(rows, slot, opts);
  const nameFor = (k: string) =>
    displayPlayerNameForLive(scoreCard, playersMap, k, "", scoreboardRaw);
  const seen = new Set<string>();
  const orderedKeys: string[] = [];
  for (let ri = filtered.length - 1; ri >= 0; ri--) {
    const balls = filtered[ri]?.over?.balls ?? [];
    for (let bi = balls.length - 1; bi >= 0; bi--) {
      const ball = balls[bi] as Record<string, unknown>;
      const bw = ball.bowler as Record<string, unknown> | undefined;
      const bk = String(bw?.player_key ?? "").trim();
      if (!bk || seen.has(bk)) continue;
      seen.add(bk);
      orderedKeys.push(bk);
      if (orderedKeys.length >= 4) break;
    }
    if (orderedKeys.length >= 4) break;
  }
  const mk = (
    key: string,
    isCur: boolean,
  ): BowlingRow => ({
    id: key,
    name: nameFor(key),
    overs: "0.0",
    maidens: "0",
    runs: "0",
    wickets: "0",
    economy: "—",
    noBalls: "0",
    wides: "0",
    isCurrentBowler: isCur,
  });
  if (keys.bowlerKey) {
    const other =
      keys.prevBowlerKey && keys.prevBowlerKey !== keys.bowlerKey
        ? keys.prevBowlerKey
        : orderedKeys.find((k) => k !== keys.bowlerKey);
    if (other) {
      return [mk(keys.bowlerKey, true), mk(other, false)];
    }
    if (orderedKeys.length) {
      const alt = orderedKeys.find((k) => k !== keys.bowlerKey);
      if (alt) return [mk(keys.bowlerKey, true), mk(alt, false)];
    }
    return [mk(keys.bowlerKey, true)];
  }
  if (orderedKeys.length >= 2) {
    return [mk(orderedKeys[0]!, true), mk(orderedKeys[1]!, false)];
  }
  if (orderedKeys.length === 1) return [mk(orderedKeys[0]!, true)];
  return [];
}

/** Up to two batsmen still in (striker first) for the innings currently batting. */
export function activeBattingPairForLiveTab(params: {
  scoreCard: CurrentScoreCardData | undefined;
  scoreboardRaw: unknown;
  mergedBallRows: BallByBallData[];
}): BattingRow[] {
  const { scoreCard, scoreboardRaw, mergedBallRows } = params;

  if (!scoreCard) return [];

  // ==========================================================
  // TEST MATCH HANDLING
  // ==========================================================
  const sb = scoreboardRaw as any;

  const isTestMatch =
    sb?.match_format?.toLowerCase?.().includes("test") ||
    sb?.play?.innings_order?.length > 2;

  if (isTestMatch) {
    const recentPlayers = sb?.play?.live?.recent_players;

    if (recentPlayers) {
      const rows: BattingRow[] = [];

      const buildRow = (
        player: any,
        isStriker: boolean,
      ): BattingRow | null => {
        if (!player) return null;

        const stats = player.stats ?? {};

        return {
          id: player.key ?? "",
          name: player.name ?? "",
          runs: String(stats.runs ?? "0"),
          balls: String(stats.balls ?? "0"),
          fours: String(stats.fours ?? "0"),
          sixes: String(stats.sixes ?? "0"),
          strikeRate: String(
            stats.strike_rate ??
              stats.strikeRate ??
              "-"
          ),
          isStriker,
          out: false,
        } as BattingRow;
      };

      const striker = buildRow(
        recentPlayers.striker,
        true,
      );

      const nonStriker = buildRow(
        recentPlayers.non_striker,
        false,
      );

      if (striker) rows.push(striker);
      if (nonStriker) rows.push(nonStriker);

      if (rows.length) {
        return rows;
      }
    }
  }

  // ==========================================================
  // EXISTING IMPLEMENTATION (UNCHANGED)
  // ==========================================================

  const inn = pickInningsForCrr(scoreCard, mergedBallRows);
  const letter = inningLetterForInningsBlob(scoreCard, inn);

  if (!letter) return [];

  const pm = mergeOtherInfoPlayerMaps(
    otherInfoPlayersFromSource(scoreboardRaw),
    otherInfoPlayersFromSource(scoreCard),
  );

  const liveKeys = readLivePlayerKeysFromScoreboard(
    scoreboardRaw,
  );

  let pool = dedupeBattingRowsPreferRicher(
    extractBattingRowsForInning(
      scoreboardRaw,
      scoreCard,
      letter,
    ),
  );

  let atCrease = pool.filter(isAtCreaseBatter);

  if (atCrease.length < 2 && pm) {
    const oi = dedupeBattingRowsPreferRicher(
      battingRowsNotOutFromOtherInfo(
        pm,
        letter,
      ),
    );

    if (oi.length) {
      pool = oi;
      atCrease = pool.filter(isAtCreaseBatter);
    }
  }

  if (
    atCrease.length === 0 &&
    mergedBallRows.length > 0
  ) {
    const derived =
      deriveBattingPairFromBallsWebStyle(
        mergedBallRows,
        scoreCard,
        letter,
        liveKeys,
        pm,
        scoreboardRaw,
      );

    if (derived.length) {
      pool = derived;
      atCrease = pool.filter(isAtCreaseBatter);
    }
  }

  const patchStriker = pool.map((r) => ({
    ...r,
    isStriker:
      Boolean(
        liveKeys.strikerKey &&
          (r.id === liveKeys.strikerKey ||
            keysLooselyEqual(
              r.id,
              liveKeys.strikerKey,
            )),
      ) ||
      (!liveKeys.strikerKey &&
        Boolean(r.isStriker)),
  }));

  const at = patchStriker.filter(
    isAtCreaseBatter,
  );

  const list =
    at.length > 0 ? at : patchStriker;

  const strikers = list.filter(
    (r) => r.isStriker,
  );

  const non = list.filter(
    (r) => !r.isStriker,
  );

  return [...strikers, ...non]
    .slice(0, 2)
    .map((r) => {
      const withStats =
        applyRecentPlayersToBattingRow(
          r,
          scoreboardRaw,
        );

      return {
        ...withStats,
        name: displayPlayerNameForLive(
          scoreCard,
          pm,
          withStats.id,
          withStats.name,
          scoreboardRaw,
        ),
      };
    });
}




function bowlingRowsForInningsFetch(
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

/** Bowlers shown against the batting innings (current + recent spell). */
export function activeBowlingPairForLiveTab(params: {
  scoreCard: CurrentScoreCardData | undefined;
  scoreboardRaw: unknown;
  mergedBallRows: BallByBallData[];
}): BowlingRow[] {
  const { scoreCard, scoreboardRaw, mergedBallRows } = params;
  if (!scoreCard) return [];
  const inn = pickInningsForCrr(scoreCard, mergedBallRows);
  const letter = inningLetterForInningsBlob(scoreCard, inn);
  if (!letter) return [];

  const pm = mergeOtherInfoPlayerMaps(
    otherInfoPlayersFromSource(scoreboardRaw),
    otherInfoPlayersFromSource(scoreCard),
  );
  const liveKeys = readLivePlayerKeysFromScoreboard(scoreboardRaw);

  let rows = bowlingRowsForInningsFetch(inn, scoreboardRaw, letter);
  if (!rows.length && pm) {
    const oi = bowlingRowsFromOtherInfoForInnings(pm, letter);
    if (oi.length) rows = oi;
  }

  let patched: BowlingRow[] = rows.map((r) => ({
    ...r,
    isCurrentBowler:
      Boolean(
        liveKeys.bowlerKey &&
          (r.id === liveKeys.bowlerKey ||
            keysLooselyEqual(r.id, liveKeys.bowlerKey)),
      ) || (!liveKeys.bowlerKey && Boolean(r.isCurrentBowler)),
  }));

  let flagged = patched.filter((r) => r.isCurrentBowler);
  if (
    mergedBallRows.length > 0 &&
    (!patched.length || !flagged.length)
  ) {
    const derived = deriveBowlingPairFromBallsWebStyle(
      mergedBallRows,
      scoreCard,
      letter,
      liveKeys,
      pm,
      scoreboardRaw,
    );
    if (derived.length) {
      if (!patched.length) {
        patched = derived;
      } else if (!flagged.length) {
        const byId = new Map(patched.map((r) => [r.id, { ...r }]));
        for (const d of derived) {
          const cur = byId.get(d.id);
          if (cur) {
            byId.set(d.id, { ...cur, isCurrentBowler: d.isCurrentBowler });
          } else {
            byId.set(d.id, d);
          }
        }
        patched = Array.from(byId.values());
      }
      flagged = patched.filter((r) => r.isCurrentBowler);
    }
  }

  const oiFull = pm ? dedupeBowlingRowsPreferRicher(
    bowlingRowsFromOtherInfoForInnings(pm, letter),
  ) : [];
  const enrich = (list: BowlingRow[]): BowlingRow[] => {
    const byOi = new Map(oiFull.map((r) => [r.id, r]));
    return list.map((r) => {
      const hit = byOi.get(r.id);
      if (!hit) return r;
      const ro = parseFloat(String(r.overs).replace(/,/g, "")) || 0;
      const ho = parseFloat(String(hit.overs).replace(/,/g, "")) || 0;
      if (ho > 0 || ro === 0) {
        return {
          ...hit,
          isCurrentBowler: r.isCurrentBowler,
        };
      }
      return r;
    });
  };
  patched = enrich(patched);
  flagged = patched.filter((r) => r.isCurrentBowler);

  const polishBowl = (list: BowlingRow[]): BowlingRow[] =>
    list.map((r) => {
      const withStats = applyRecentPlayersToBowlingRow(r, scoreboardRaw);
      return {
        ...withStats,
        name: displayPlayerNameForLive(
          scoreCard,
          pm,
          withStats.id,
          withStats.name,
          scoreboardRaw,
        ),
      };
    });

  if (flagged.length >= 2) return polishBowl(flagged.slice(0, 2));
  if (flagged.length === 1) {
    const others = patched.filter((r) => !r.isCurrentBowler);
    const recent = others.filter((r) => {
      const o = parseFloat(String(r.overs ?? "0").replace(/,/g, ""));
      return Number.isFinite(o) && o > 0;
    });
    const tail = recent.length ? recent[recent.length - 1] : others[others.length - 1];
    return polishBowl(tail ? [flagged[0]!, tail] : flagged);
  }
  const bowled = patched.filter((r) => {
    const o = parseFloat(String(r.overs ?? "0").replace(/,/g, ""));
    return Number.isFinite(o) && o > 0;
  });
  return polishBowl(bowled.slice(-2));
}

/** Resolve list-card team row ↔ innings blob when `team_key` strings differ (match code / name). */
export function teamShortForInningsBlob(m: LiveMatch, inn: InningsType | undefined): string {
  if (!inn || typeof inn !== "object") return m.teamA.short || "—";
  const tk = inningsTeamKey(inn);
  if (tk && inningsKeyMatchesBatting(tk, m.team1Key ?? "")) {
    return m.teamA.short || m.teamA.name;
  }
  if (tk && inningsKeyMatchesBatting(tk, m.team2Key ?? "")) {
    return m.teamB.short || m.teamB.name;
  }
  const o = flattenInningsApiShape(inn);
  const code = String(o.code ?? o.alternate_code ?? "").trim().toUpperCase();
  const c1 = String(m.teamA.code ?? "").trim().toUpperCase();
  const c2 = String(m.teamB.code ?? "").trim().toUpperCase();
  if (code && c1 && code === c1) return m.teamA.short || m.teamA.name;
  if (code && c2 && code === c2) return m.teamB.short || m.teamB.name;
  const nm = String(o.name ?? o.alternate_name ?? "").trim().toLowerCase();
  const n1 = String(m.teamA.name ?? "").trim().toLowerCase();
  const n2 = String(m.teamB.name ?? "").trim().toLowerCase();
  if (nm && n1 && (nm === n1 || nm.includes(n1) || n1.includes(nm))) {
    return m.teamA.short || m.teamA.name;
  }
  if (nm && n2 && (nm === n2 || nm.includes(n2) || n2.includes(nm))) {
    return m.teamB.short || m.teamB.name;
  }
  return m.teamA.short || "—";
}

export type CommentaryInningsChip = { slot: 0 | 1; label: string };

/** Team short labels for 1st / 2nd batting innings (web-style KK / PZ chips). */
export function commentaryInningsChips(
  scoreCard: CurrentScoreCardData | undefined,
  match: LiveMatch,
): CommentaryInningsChip[] {
  if (!scoreCard) {
    return [
      { slot: 0, label: match.teamA.short || match.teamA.code || "1st" },
      { slot: 1, label: match.teamB.short || match.teamB.code || "2nd" },
    ];
  }
  const firstLetter = scoreCard.first_batting;
  const secondLetter = firstLetter === "a" ? "b" : "a";
  const blob0 = firstLetter === "a" ? scoreCard.a : scoreCard.b;
  const blob1 = secondLetter === "a" ? scoreCard.a : scoreCard.b;
  return [
    { slot: 0, label: teamShortForInningsBlob(match, blob0) },
    { slot: 1, label: teamShortForInningsBlob(match, blob1) },
  ];
}

/** Default chip: innings currently batting (chase when target / 2nd started). */
export function defaultCommentaryInningsSlot(
  scoreCard: CurrentScoreCardData | undefined,
  rows: BallByBallData[],
): 0 | 1 {
  if (!scoreCard) return 0;
  const inn = pickInningsForCrr(scoreCard, rows);
  const letter = inningLetterForInningsBlob(scoreCard, inn);
  if (!letter) return 1;
  return letter === scoreCard.first_batting ? 0 : 1;
}

/**
 * Picks a sensible default tab when `pickInningsForCrr` points at an innings that
 * has **no** commentary rows (e.g. completed match + empty 2nd slot after mapping).
 */
export function defaultCommentaryInningsSlotSmart(
  scoreCard: CurrentScoreCardData | undefined,
  rows: BallByBallData[],
  counts: { n0: number; n1: number },
): 0 | 1 {
  const { n0, n1 } = counts;
  if (n0 === 0 && n1 === 0) return defaultCommentaryInningsSlot(scoreCard, rows);
  if (n1 === 0 && n0 > 0) return 0;
  if (n0 === 0 && n1 > 0) return 1;
  return defaultCommentaryInningsSlot(scoreCard, rows);
}

/** e.g. `LQ (164/3 in 16.0)` for the innings currently batting. */
export function liveCurrentBattingSummaryLine(params: {
  match: LiveMatch;
  scoreCard: CurrentScoreCardData | undefined;
  mergedBallRows: BallByBallData[];
}): string {
  const { match, scoreCard, mergedBallRows } = params;

  // TEST MATCH
  if (match.matchFormat?.toLowerCase().includes("test")) {
    const innings = (match as any)?.play?.innings;

    const getScore = (inning: any) => {
      if (!inning?.score_str) return null;

      const score = inning.score_str.split(" in ")[0].trim();

      if (score === "0/0") return null;

      return score;
    };

    const a1 = getScore(innings?.a_1);
    const a2 = getScore(innings?.a_2);
    const b1 = getScore(innings?.b_1);
    const b2 = getScore(innings?.b_2);

    // Find currently batting team
    const currentInn = pickInningsForCrr(scoreCard, mergedBallRows);
    const teamLetter = inningLetterForInningsBlob(scoreCard, currentInn);

    if (teamLetter === "a") {
      const score = [a1, a2].filter(Boolean).join(" & ");
      return `${match.teamA.code} (${score})`;
    }

    if (teamLetter === "b") {
      const score = [b1, b2].filter(Boolean).join(" & ");
      return `${match.teamB.code} (${score})`;
    }
  }

  // Existing code
  if (!scoreCard) return "";

  const inn = pickInningsForCrr(scoreCard, mergedBallRows);
  if (!inn || typeof inn !== "object") return "";

  const flat = flattenInningsApiShape(inn as InningsType);

  const scoreStr =
    typeof flat.score_str === "string" && flat.score_str.trim()
      ? flat.score_str.trim()
      : inningsToScoreString(inn as InningsType).trim();

  if (!scoreStr || scoreStr === "—") return "";

  const short = teamShortForInningsBlob(match, inn as InningsType);

  return `${short} (${scoreStr})`;
}
/** Prefer API `score_str` on the innings blob; else formatted runs/wk from feed. */
export function scoreStrFromInningsBlob(inn: InningsType | undefined): string {
  if (!inn || typeof inn !== "object") return "";
  const flat = flattenInningsApiShape(inn);
  const direct = typeof flat.score_str === "string" ? flat.score_str.trim() : "";
  if (direct) return direct;
  const s = inningsToScoreString(inn).trim();
  return s && s !== "—" ? s : "";
}

export type DisplayTeamRef = {
  teamKey: string;
  teamCode: string;
  teamName: string;
};

function inningsMatchesDisplayTeam(
  inn: InningsType,
  side: DisplayTeamRef,
): boolean {
  const ik = inningsTeamKey(inn);
  if (side.teamKey.trim() && inningsKeyMatchesBatting(ik, side.teamKey)) {
    return true;
  }
  const o = flattenInningsApiShape(inn);
  const code = String(o.code ?? o.alternate_code ?? "").trim().toUpperCase();
  const sc = side.teamCode.trim().toUpperCase();
  if (sc && code === sc) return true;
  const nm = String(o.name ?? o.alternate_name ?? "").trim().toLowerCase();
  const tn = side.teamName.trim().toLowerCase();
  if (tn && nm && (nm === tn || nm.includes(tn) || tn.includes(nm))) return true;
  return false;
}

/**
 * Header score line: prefer live `score_str` from the innings that belongs to this
 * list-card team (`team_key`, else **team code / name** vs innings `code` / `name`).
 */
export function pickInningsScoreStrForDisplayTeam(
  scoreCard: CurrentScoreCardData | undefined,
  side: DisplayTeamRef,
  fallback: string,
): string {
  if (!scoreCard) return fallback;
  const lineFrom = (inn: InningsType) => {
    const s = scoreStrFromInningsBlob(inn);
    return s || "";
  };
  for (const inn of [scoreCard.a, scoreCard.b] as InningsType[]) {
    if (inningsMatchesDisplayTeam(inn, side)) {
      const line = lineFrom(inn);
      if (line) return line;
    }
  }
  return fallback;
}

/** @deprecated Prefer `pickInningsScoreStrForDisplayTeam` with code/name — key-only match. */
export function pickInningsScoreStrForTeamKey(
  scoreCard: CurrentScoreCardData | undefined,
  wantKey: string,
  fallback: string,
): string {
  return pickInningsScoreStrForDisplayTeam(
    scoreCard,
    { teamKey: wantKey, teamCode: "", teamName: "" },
    fallback,
  );
}

/** Normalize team player API / scorecard player rows for squad grid. */
export function normalizeSquadPlayers(raw: unknown): SquadPlayerItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item, i) => {
    if (typeof item === "string") {
      const name = item.trim() || "—";
      return {
        id: `s-${i}`,
        name,
        imageUrl: null,
        group: "bat",
        lineup: "unknown",
      };
    }
    const p = item as Record<string, unknown>;
    const name = String(
      p?.name ?? p?.full_name ?? p?.title ?? p?.player_name ?? "—",
    ).trim();
    const id = String(p?.key ?? p?.player_key ?? p?.id ?? `p-${i}`);
    const playerKey = String(p?.key ?? p?.player_key ?? "").trim() || undefined;
    const imageUrl = extractPlayerImageUrl(p);
    const roleLabel = formatSquadRoleLabel(p);
    const group = squadGroupFromRaw(p);
    const lineup = lineupFromPlayerRaw(p);
    return {
      id,
      name,
      imageUrl,
      playerKey,
      roleLabel: roleLabel || undefined,
      group,
      lineup,
    };
  });
}
