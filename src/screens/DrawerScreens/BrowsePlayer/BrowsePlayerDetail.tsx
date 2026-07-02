import React, { useMemo } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { RouteProp, useRoute } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { Colors } from "../../../Theme/colors";
import { useGetPlayerByIdQuery } from "../../../redux/match/matchApi";

type Params = {
  BrowsePlayerDetail: {
    player: {
      id?: string;
      key?: string;
      player_key?: string;
      name?: string;
      country?: string;
      imageUrl?: string;
      raw?: Record<string, unknown>;
    };
  };
};

type FormatKey = "test" | "odi" | "t20" | "ipl";

type OneFormat = {
  M: string;
  IN: string;
  RUN: string;
  BF: string;
  HS: string;
  AVG: string;
  SR: string;
  NO: string;
  boundaries: string;
  duck: string;
  milestones: string;
};

/** Placeholder cells when a stat block or field is missing from the API. */
const EMPTY_BAT: OneFormat = {
  M: "—",
  IN: "—",
  RUN: "—",
  BF: "—",
  HS: "—",
  AVG: "—",
  SR: "—",
  NO: "—",
  boundaries: "—",
  duck: "—",
  milestones: "—",
};

type BowlingRow = {
  M: string;
  IN: string;
  balls: string;
  runs: string;
  wkts: string;
  avg: string;
  econ: string;
  sr: string;
  three: string;
  four: string;
  five: string;
  best: string;
};

const EMPTY_BOWL: BowlingRow = {
  M: "—",
  IN: "—",
  balls: "—",
  runs: "—",
  wkts: "—",
  avg: "—",
  econ: "—",
  sr: "—",
  three: "—",
  four: "—",
  five: "—",
  best: "—",
};

const BOWLING_ROWS: { key: keyof BowlingRow; label: string }[] = [
  { key: "M", label: "M" },
  { key: "IN", label: "IN" },
  { key: "balls", label: "Balls" },
  { key: "runs", label: "Runs" },
  { key: "wkts", label: "Wkts" },
  { key: "avg", label: "Avg" },
  { key: "econ", label: "Econ" },
  { key: "sr", label: "SR" },
  { key: "three", label: "3W" },
  { key: "four", label: "4W" },
  { key: "five", label: "5W" },
  { key: "best", label: "Best" },
];

const STAT_ROWS: { key: keyof OneFormat; label: string }[] = [
  { key: "M", label: "M" },
  { key: "IN", label: "IN" },
  { key: "RUN", label: "RUN" },
  { key: "BF", label: "BF" },
  { key: "HS", label: "HS" },
  { key: "AVG", label: "AVG" },
  { key: "SR", label: "SR" },
  { key: "NO", label: "NO" },
  { key: "boundaries", label: "4s / 6s" },
  { key: "duck", label: "Duck" },
  { key: "milestones", label: "50s / 100s / 200s…" },
];

const FORMAT_LABELS: { key: FormatKey; label: string }[] = [
  { key: "test", label: "Test" },
  { key: "odi", label: "ODI" },
  { key: "t20", label: "T20" },
  { key: "ipl", label: "IPL" },
];

const FORMAT_TO_PICK_KEYS: Record<FormatKey, string[]> = {
  test: ["test", "Test"],
  odi: ["oneday", "odi", "ODI"],
  t20: ["t20", "T20"],
  ipl: ["ipl", "IPL", "t20", "T20"],
};

/** Normalise API root (`data` vs envelope) before reading `stats`. */
function unwrapPlayerPayload(data: unknown): Record<string, unknown> | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const d = data as Record<string, unknown>;
  if (d.stats != null || d.name != null || d.key != null || d.player_key != null) {
    return d;
  }
  const inner = d.data;
  if (inner && typeof inner === "object" && !Array.isArray(inner)) {
    return inner as Record<string, unknown>;
  }
  return d;
}

function pickFmtBlock(
  blockRoot: Record<string, unknown> | undefined,
  keys: string[],
): Record<string, unknown> | undefined {
  if (!blockRoot) return undefined;
  for (const k of keys) {
    const b = blockRoot[k];
    if (b && typeof b === "object" && !Array.isArray(b)) {
      return b as Record<string, unknown>;
    }
  }
  return undefined;
}

function isPerFormatBlocks(root: Record<string, unknown> | undefined): boolean {
  if (!root) return false;
  const keys = [
    "test",
    "Test",
    "oneday",
    "odi",
    "ODI",
    "t20",
    "T20",
    "ipl",
    "IPL",
  ];
  return keys.some((k) => {
    const v = root[k];
    return v && typeof v === "object" && !Array.isArray(v);
  });
}

function strStat(v: unknown, empty = "—"): string {
  if (v == null || v === "") return empty;
  if (typeof v === "number") {
    if (!Number.isFinite(v)) return empty;
    if (v === 0) return "0";
    return Number.isInteger(v) ? String(v) : String(v);
  }
  const s = String(v).trim();
  return s || empty;
}

function formatBowlingBest(best: unknown): string {
  if (!best || typeof best !== "object" || Array.isArray(best)) return "—";
  const o = best as Record<string, unknown>;
  const w = strStat(o.wickets, "0");
  const r = strStat(o.runs, "0");
  const b = strStat(o.balls, "");
  if (b && b !== "—") return `${w}/${r} (${b}b)`;
  return `${w}/${r}`;
}

function mapBowlingBlock(
  b: Record<string, unknown> | undefined,
  empty: BowlingRow,
): BowlingRow {
  if (!b) return empty;
  return {
    M: strStat(b.matches ?? b.M, empty.M),
    IN: strStat(b.innings ?? b.IN, empty.IN),
    balls: strStat(b.balls ?? b.balls_bowled, empty.balls),
    runs: strStat(b.runs, empty.runs),
    wkts: strStat(b.wickets ?? b.wkts, empty.wkts),
    avg: strStat(b.average ?? b.avg, empty.avg),
    econ: strStat(b.economy ?? b.econ, empty.econ),
    sr: strStat(b.strike_rate ?? b.sr, empty.sr),
    three: strStat(b.three_wickets ?? b.threeWickets, empty.three),
    four: strStat(b.four_wickets ?? b.fourWickets, empty.four),
    five: strStat(b.five_wickets ?? b.fiveWickets, empty.five),
    best: (() => {
      const bb = formatBowlingBest(b.best);
      if (bb !== "—") return bb;
      return strStat(b.best_str, empty.best);
    })(),
  };
}

function mapFieldingBlock(
  f: Record<string, unknown> | undefined,
): {
  catches: string;
  stumpings: string;
  runouts: string;
  runoutAssists: string;
} | null {
  if (!f || typeof f !== "object") return null;
  const catches = strStat(f.catches, "0");
  const stumpings = strStat(f.stumpings, "0");
  const runouts = strStat(f.runouts ?? f.run_outs, "0");
  const runoutAssists = strStat(f.runout_assists ?? f.run_out_assists, "0");
  if (
    catches === "—" &&
    stumpings === "—" &&
    runouts === "—" &&
    runoutAssists === "—"
  ) {
    return null;
  }
  return { catches, stumpings, runouts, runoutAssists };
}

type CareerStatsView = {
  formatCols: { key: string; label: string }[];
  battingByCol: Record<string, OneFormat>;
  bowlingByCol: Record<string, BowlingRow>;
  /** When batting has multiple format columns but bowling payload is flat, show one bowling block (not duplicated per column). */
  bowlingSingle?: BowlingRow | null;
  fielding: {
    catches: string;
    stumpings: string;
    runouts: string;
    runoutAssists: string;
  } | null;
  hasBatting: boolean;
};

function buildCareerStatsView(playerData: unknown): CareerStatsView {
  const noStats: CareerStatsView = {
    formatCols: [{ key: "agg", label: "Season" }],
    battingByCol: { agg: { ...EMPTY_BAT } },
    bowlingByCol: { agg: { ...EMPTY_BOWL } },
    bowlingSingle: null,
    fielding: null,
    hasBatting: false,
  };

  const root = unwrapPlayerPayload(playerData);
  if (!root) {
    return noStats;
  }

  const stats = (root.stats as Record<string, unknown>) ?? {};
  const batRoot = stats.batting as Record<string, unknown> | undefined;
  const bowlRoot = stats.bowling as Record<string, unknown> | undefined;
  const fld = stats.fielding as Record<string, unknown> | undefined;
  const fielding = mapFieldingBlock(fld);

  if (!batRoot || typeof batRoot !== "object" || Array.isArray(batRoot)) {
    return { ...noStats, fielding };
  }

  const batNested = isPerFormatBlocks(batRoot);
  const bowlNested = bowlRoot ? isPerFormatBlocks(bowlRoot) : false;

  if (!batNested) {
    const batting = mapBattingBlockToOneFormat(batRoot, EMPTY_BAT);
    const bowling = mapBowlingBlock(bowlRoot, EMPTY_BOWL);
    const hasBatting = STAT_ROWS.some((row) => batting[row.key] !== "—");
    return {
      formatCols: [{ key: "agg", label: "Season" }],
      battingByCol: { agg: batting },
      bowlingByCol: { agg: bowling },
      bowlingSingle: null,
      fielding,
      hasBatting,
    };
  }

  const battingByCol: Record<string, OneFormat> = {};
  const bowlingByCol: Record<string, BowlingRow> = {};
  for (const { key } of FORMAT_LABELS) {
    const blk = pickFmtBlock(batRoot, FORMAT_TO_PICK_KEYS[key]);
    battingByCol[key] = mapBattingBlockToOneFormat(blk, EMPTY_BAT);
    const bowlBlk = bowlRoot
      ? pickFmtBlock(bowlRoot, FORMAT_TO_PICK_KEYS[key])
      : undefined;
    bowlingByCol[key] = mapBowlingBlock(bowlBlk, EMPTY_BOWL);
  }

  let bowlingSingle: BowlingRow | null = null;
  if (bowlRoot && !bowlNested) {
    bowlingSingle = mapBowlingBlock(bowlRoot, EMPTY_BOWL);
  }

  const hasBatting = FORMAT_LABELS.some(({ key }) =>
    STAT_ROWS.some((row) => battingByCol[key]?.[row.key] !== "—"),
  );

  return {
    formatCols: FORMAT_LABELS.map((f) => ({ key: f.key, label: f.label })),
    battingByCol,
    bowlingByCol,
    bowlingSingle,
    fielding,
    hasBatting,
  };
}

function mapBattingBlockToOneFormat(
  b: Record<string, unknown> | undefined,
  fallback: OneFormat,
): OneFormat {
  if (!b) return fallback;
  const str = (v: unknown, fb: string) => {
    if (v == null || v === "") return fb;
    if (typeof v === "number" && Number.isFinite(v)) {
      if (v === 0 && fb === "—") return "0";
      return Number.isInteger(v) ? String(v) : String(v);
    }
    return String(v);
  };
  return {
    M: str(b.matches ?? b.M, fallback.M),
    IN: str(b.innings ?? b.IN, fallback.IN),
    RUN: str(b.runs ?? b.RUN, fallback.RUN),
    BF: str(b.balls ?? b.balls_faced ?? b.BF, fallback.BF),
    HS: str(b.high_score_str ?? b.high_score ?? b.HS, fallback.HS),
    AVG: str(b.average ?? b.avg ?? b.AVG, fallback.AVG),
    SR: str(b.strike_rate ?? b.SR, fallback.SR),
    NO: str(b.not_outs ?? b.no ?? b.NO, fallback.NO),
    boundaries: `${str(b.fours, "0")} / ${str(b.sixes, "0")}`,
    duck: str(b.ducks ?? b.duck, fallback.duck),
    milestones: [
      str(b.fifties ?? b.fifty, "0"),
      str(b.hundreds ?? b.hundred, "0"),
      str(b.double_hundreds ?? b.two_hundred, "0"),
      "0",
      "0",
    ].join(" / "),
  };
}

function pickString(...vals: unknown[]): string {
  for (const v of vals) {
    if (v != null && String(v).trim()) return String(v).trim();
  }
  return "";
}

function formatDob(raw: Record<string, unknown> | undefined): string {
  if (!raw) return "—";
  const d =
    pickString(
      raw.date_of_birth,
      raw.dob,
      raw.birth_date,
      raw.birthday,
    ) || "";
  if (!d) return "—";

  // API often sends unix time as a string of seconds, e.g. "546739200"
  if (/^\d+$/.test(d)) {
    const n = Number(d);
    const ms = n < 1_000_000_000_000 ? n * 1000 : n;
    const dt = new Date(ms);
    if (Number.isFinite(dt.getTime())) {
      return dt.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    }
  }

  const parsed = Date.parse(d);
  if (!Number.isNaN(parsed)) {
    return new Date(parsed).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }
  return "—";
}

function debutYear(raw: Record<string, unknown> | undefined): string {
  if (!raw) return "—";
  const y = pickString(
    raw.debut_year,
    raw.international_debut_year,
    raw.career_start_year,
  );
  if (y) return y;
  const dd = pickString(raw.debut_date, raw.first_match_date);
  if (dd) {
    const p = Date.parse(dd);
    if (!Number.isNaN(p)) return String(new Date(p).getFullYear());
    const m = dd.match(/(\d{4})/);
    if (m) return m[1];
  }
  return "—";
}

function roleLabel(raw: Record<string, unknown> | undefined): string {
  if (!raw) return "Batter";
  const r = pickString(
    raw.playing_role,
    raw.player_role,
    raw.role,
    raw.primary_role,
  );
  if (!r) return "Batter";
  return r.charAt(0).toUpperCase() + r.slice(1).toLowerCase();
}

function titleCaseSnake(s: string): string {
  return s
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

function battingStyle(raw: Record<string, unknown> | undefined): string {
  if (!raw) return "—";
  const v = pickString(
    raw.batting_style,
    raw.bat_style,
    raw.bat_hand,
  );
  if (!v) return "—";
  return titleCaseSnake(v.replace(/-/g, "_"));
}

function formatBowlingObject(o: Record<string, unknown>): string {
  const arm = titleCaseSnake(String(o.arm ?? "").replace(/-/g, "_"));
  const pace = titleCaseSnake(String(o.pace ?? "").replace(/-/g, "_"));
  const typ = titleCaseSnake(
    String(o.bowling_type ?? o.type ?? "").replace(/-/g, "_"),
  );
  const parts = [arm, pace, typ].filter((p) => p.length > 0);
  return parts.length > 0 ? parts.join(" · ") : "—";
}

function bowlingStyle(raw: Record<string, unknown> | undefined): string {
  if (!raw) return "—";
  const direct = raw.bowling_style ?? raw.bowl_style ?? raw.bowl_hand;
  if (direct && typeof direct === "object" && !Array.isArray(direct)) {
    return formatBowlingObject(direct as Record<string, unknown>);
  }
  const v = pickString(
    raw.bowling_style,
    raw.bowl_style,
    raw.bowl_hand,
  );
  if (!v) return "—";
  const trimmed = v.trim();
  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      if (parsed && typeof parsed === "object") {
        return formatBowlingObject(parsed);
      }
    } catch {
      /* fall through */
    }
  }
  return titleCaseSnake(trimmed.replace(/-/g, "_"));
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.screenMuted,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  inlineLoader: {
    paddingVertical: 12,
    alignItems: "center",
  },
  apiErr: {
    fontSize: 12,
    color: Colors.trendingRed,
    textAlign: "center",
    marginBottom: 8,
    paddingHorizontal: 8,
  },
  heroOuter: {
    marginTop: 8,
    marginBottom: 16,
    borderRadius: 16,
    overflow: "hidden",
    minHeight: 200,
  },
  heroInner: {
    flexDirection: "row",
    padding: 16,
    alignItems: "center",
    minHeight: 200,
  },
  heroPhotoWrap: {
    width: 120,
    height: 168,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  heroPhoto: {
    width: "100%",
    height: "100%",
  },
  heroPhotoPh: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.15)",
  },
  heroInitial: {
    fontSize: 36,
    fontWeight: "900",
    color: Colors.white,
  },
  heroTextCol: {
    flex: 1,
    marginLeft: 14,
    justifyContent: "center",
  },
  heroName: {
    fontSize: 20,
    fontWeight: "900",
    color: Colors.white,
    letterSpacing: 0.5,
    lineHeight: 26,
  },
  heroRole: {
    marginTop: 6,
    fontSize: 14,
    fontWeight: "600",
    color: "rgba(255,255,255,0.92)",
  },
  debutPill: {
    alignSelf: "flex-start",
    marginTop: 12,
    backgroundColor: "rgba(37,99,235,0.95)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  debutPillText: {
    fontSize: 11,
    fontWeight: "800",
    color: Colors.white,
    letterSpacing: 0.6,
  },
  infoGrid: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 12,
  },
  infoCell: {
    flex: 1,
    backgroundColor: Colors.screenMuted,
    borderRadius: 10,
    padding: 12,
  },
  infoLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: Colors.textMuted,
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.text,
    lineHeight: 20,
  },
  aboutTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.primary,
    marginBottom: 10,
  },
  aboutBody: {
    fontSize: 15,
    lineHeight: 24,
    color: "#334155",
    marginBottom: 12,
  },
  sectionHeading: {
    fontSize: 17,
    fontWeight: "800",
    color: Colors.text,
    marginTop: 8,
    marginBottom: 12,
  },
  statsSubHeading: {
    fontSize: 14,
    fontWeight: "800",
    color: Colors.primary,
    marginBottom: 8,
    letterSpacing: 0.3,
  },
  statsSubHeadingSpaced: {
    fontSize: 14,
    fontWeight: "800",
    color: Colors.primary,
    marginTop: 18,
    marginBottom: 8,
    letterSpacing: 0.3,
  },
  emptyStatsText: {
    fontSize: 14,
    color: Colors.textMuted,
    marginBottom: 12,
  },
  tableScroll: {
    paddingBottom: 8,
    // paddingRight: 32,
  },
  matrixTable: {
    borderRadius: 10,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 20,
    alignSelf: "flex-start",
  },
  matrixRow: {
    flexDirection: "row",
    alignItems: "stretch",
    backgroundColor: Colors.white,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  matrixRowHeader: {
    backgroundColor: Colors.primary,
    borderBottomWidth: 0,
  },
  matrixCorner: {
    width: 64,
    minWidth: 64,
  },
  matrixColHead: {
    width: 54,
    minWidth: 54,
    maxWidth: 72,
    flexGrow: 1,
    paddingVertical: 10,
    paddingHorizontal: 3,
    fontSize: 10,
    fontWeight: "800",
    color: Colors.white,
    textAlign: "center",
  },
  matrixRowLabel: {
    width: 64,
    minWidth: 64,
    paddingVertical: 10,
    paddingHorizontal: 4,
    fontSize: 11,
    fontWeight: "800",
    color: Colors.text,
    backgroundColor: "#F1F5F9",
    textAlign: "center",
    alignSelf: "stretch",
  },
  matrixCell: {
    width: 54,
    minWidth: 54,
    maxWidth: 80,
    flexGrow: 1,
    paddingVertical: 10,
    paddingHorizontal: 3,
    fontSize: 12,
    fontWeight: "700",
    color: Colors.primary,
    textAlign: "center",
  },
  matrixCellWide: {
    minWidth: 72,
    maxWidth: 100,
  },
  fieldingCard: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    marginBottom: 20,
  },
  fieldingRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  fieldingChip: {
    flex: 1,
    minWidth: 140,
    backgroundColor: Colors.screenMuted,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  fieldingChipLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: Colors.textMuted,
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  fieldingChipValue: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.text,
  },
  videoSectionHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  videoSectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: Colors.text,
  },
  seeAll: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.featuredBadge,
  },
  videoCard: {
    marginBottom: 18,
  },
  videoThumbWrap: {
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: Colors.border,
    marginBottom: 8,
  },
  videoThumb: {
    width: "100%",
    aspectRatio: 16 / 9,
  },
  playOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  playFab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.playIconBg,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  videoTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: Colors.text,
    lineHeight: 21,
  },
  videoMeta: {
    marginTop: 4,
    fontSize: 12,
    color: Colors.textMuted,
  },
});
const BrowsePlayerDetail = () => {
  const route = useRoute<RouteProp<Params, "BrowsePlayerDetail">>();
  const { width } = useWindowDimensions();
  const playerParam = route.params?.player ?? {};

  const playerId = useMemo(
    () =>
      pickString(
        playerParam.id,
        playerParam.key,
        playerParam.player_key,
      ),
    [playerParam.id, playerParam.key, playerParam.player_key],
  );

  const { data: playerApi, isLoading, isError } = useGetPlayerByIdQuery(
    playerId,
    { skip: !playerId },
  );

  const apiRecord = useMemo((): Record<string, unknown> => {
    const unwrapped = unwrapPlayerPayload(playerApi);
    if (unwrapped) return unwrapped;
    if (
      playerApi != null &&
      typeof playerApi === "object" &&
      !Array.isArray(playerApi)
    ) {
      return playerApi as Record<string, unknown>;
    }
    return {};
  }, [playerApi]);

  const raw = useMemo(() => {
    const fromRoute = (playerParam.raw ?? {}) as Record<string, unknown>;
    return { ...fromRoute, ...apiRecord };
  }, [playerParam.raw, apiRecord]);

  const name = pickString(
    playerParam.name,
    raw.name,
    raw.full_name,
    raw.player_name,
    raw.short_name,
    "Player",
  );

  const firstName = name.split(/\s+/)[0] ?? "Player";
  const imageUrl = pickString(
    playerParam.imageUrl,
    raw.profile_pic,
    raw.profile_image,
    raw.image_url,
    raw.image,
    raw.avatar,
  );

  const nationalityObj = raw.nationality;
  const nationalityName =
    nationalityObj &&
    typeof nationalityObj === "object" &&
    !Array.isArray(nationalityObj)
      ? pickString(
          (nationalityObj as Record<string, unknown>).name,
          (nationalityObj as Record<string, unknown>).short_name,
        )
      : "";

  const country = pickString(
    playerParam.country,
    nationalityName,
    raw.team_name,
    typeof raw.nationality === "string"
      ? (raw.nationality as string)
      : "",
  );

  const aboutText = useMemo(() => {
    const bio = pickString(raw.bio, raw.description, raw.summary);
    if (bio) {
      return bio.split(/\n\n+/).filter(Boolean);
    }
    return [
      `${name} is one of the most consistent batters in world cricket, known for tempo control, chasing under pressure, and converting starts into match-defining scores.`,
      `Representing ${country || "their side"}, ${firstName} combines technical discipline with aggressive intent in white-ball cricket, and patience with strike rotation in the longest format.`,
    ];
  }, [name, firstName, country, raw]);

  const career = useMemo(
    () => buildCareerStatsView(playerApi),
    [playerApi],
  );

  return (
    <SafeAreaView style={styles.safe} edges={["bottom", "left", "right"]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {isLoading && playerId ? (
          <View style={styles.inlineLoader}>
            <ActivityIndicator color={Colors.primary} />
          </View>
        ) : null}
        {isError && playerId ? (
          <Text style={styles.apiErr}>
            Could not load the latest profile; showing cached or placeholder
            details.
          </Text>
        ) : null}
        <View style={styles.heroOuter}>
          <Svg
            width={width - 32}
            height={200}
            style={StyleSheet.absoluteFillObject}
          >
            <Defs>
              <LinearGradient id="heroGrad" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#1e5a9e" />
                <Stop offset="1" stopColor={Colors.primary} />
              </LinearGradient>
            </Defs>
            <Rect
              width={width - 32}
              height={200}
              rx={16}
              fill="url(#heroGrad)"
            />
          </Svg>
          <View style={styles.heroInner}>
            <View style={styles.heroPhotoWrap}>
              {imageUrl ? (
                <Image
                  source={{ uri: imageUrl }}
                  style={styles.heroPhoto}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.heroPhotoPh}>
                  <Text style={styles.heroInitial}>
                    {name.slice(0, 2).toUpperCase()}
                  </Text>
                </View>
              )}
            </View>
            <View style={styles.heroTextCol}>
              <Text style={styles.heroName} numberOfLines={2}>
                {name.toUpperCase()}
              </Text>
              <Text style={styles.heroRole}>{roleLabel(raw)}</Text>
              <View style={styles.debutPill}>
                <Text style={styles.debutPillText}>
                  DEBUT {debutYear(raw)}
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.infoGrid}>
          <View style={styles.infoRow}>
            <InfoCell label="ROLE" value={roleLabel(raw)} />
            <InfoCell label="BATTING STYLE" value={battingStyle(raw)} />
          </View>
          <View style={styles.infoRow}>
            <InfoCell label="BOWLING STYLE" value={bowlingStyle(raw)} />
            <InfoCell label="DOB" value={formatDob(raw)} />
          </View>
        </View>

        <Text style={styles.aboutTitle}>About {firstName}</Text>
        {aboutText.map((para, i) => (
          <Text key={i} style={styles.aboutBody}>
            {para}
          </Text>
        ))}

        <Text style={styles.sectionHeading}>Career statistics</Text>
        {!career.hasBatting && playerId && !isLoading ? (
          <Text style={styles.emptyStatsText}>
            No career figures from the feed yet.
          </Text>
        ) : null}

        <Text style={styles.statsSubHeading}>Batting</Text>
        <PlayerBattingMatrix career={career} />

        <Text style={styles.statsSubHeadingSpaced}>Bowling</Text>
        <PlayerBowlingMatrix career={career} />

        {career.fielding ? (
          <>
            <Text style={styles.statsSubHeadingSpaced}>Fielding</Text>
            <View style={styles.fieldingCard}>
              <View style={styles.fieldingRow}>
                <View style={styles.fieldingChip}>
                  <Text style={styles.fieldingChipLabel}>CATCHES</Text>
                  <Text style={styles.fieldingChipValue}>
                    {career.fielding.catches}
                  </Text>
                </View>
                <View style={styles.fieldingChip}>
                  <Text style={styles.fieldingChipLabel}>STUMPINGS</Text>
                  <Text style={styles.fieldingChipValue}>
                    {career.fielding.stumpings}
                  </Text>
                </View>
                <View style={styles.fieldingChip}>
                  <Text style={styles.fieldingChipLabel}>RUN OUTS</Text>
                  <Text style={styles.fieldingChipValue}>
                    {career.fielding.runouts}
                  </Text>
                </View>
                <View style={styles.fieldingChip}>
                  <Text style={styles.fieldingChipLabel}>RUN-OUT ASSISTS</Text>
                  <Text style={styles.fieldingChipValue}>
                    {career.fielding.runoutAssists}
                  </Text>
                </View>
              </View>
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
};

const WIDE_BAT_KEYS = new Set<keyof OneFormat>(["boundaries", "milestones"]);
const WIDE_BOWL_KEYS = new Set<keyof BowlingRow>(["best"]);

function PlayerBattingMatrix({ career }: { career: CareerStatsView }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.tableScroll}
    >
      <View style={styles.matrixTable}>
        <View style={[styles.matrixRow, styles.matrixRowHeader]}>
          <View style={styles.matrixCorner} />
          {STAT_ROWS.map((row) => (
            <Text
              key={row.key}
              style={[
                styles.matrixColHead,
                WIDE_BAT_KEYS.has(row.key) && styles.matrixCellWide,
              ]}
              numberOfLines={2}
            >
              {row.label}
            </Text>
          ))}
        </View>
        {career.formatCols.map((f) => (
          <View key={f.key} style={styles.matrixRow}>
            <Text style={styles.matrixRowLabel} numberOfLines={2}>
              {f.label}
            </Text>
            {STAT_ROWS.map((row) => (
              <Text
                key={row.key}
                style={[
                  styles.matrixCell,
                  WIDE_BAT_KEYS.has(row.key) && styles.matrixCellWide,
                ]}
                numberOfLines={2}
                adjustsFontSizeToFit
                minimumFontScale={0.78}
              >
                {career.battingByCol[f.key]?.[row.key] ?? "—"}
              </Text>
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

function PlayerBowlingMatrix({ career }: { career: CareerStatsView }) {
  const cols = career.bowlingSingle
    ? [{ key: "single", label: "Season" }]
    : career.formatCols;
  const getBowl = (f: { key: string }): BowlingRow | undefined =>
    career.bowlingSingle && f.key === "single"
      ? career.bowlingSingle
      : career.bowlingByCol[f.key];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.tableScroll}
    >
      <View style={styles.matrixTable}>
        <View style={[styles.matrixRow, styles.matrixRowHeader]}>
          <View style={styles.matrixCorner} />
          {BOWLING_ROWS.map((row) => (
            <Text
              key={row.key}
              style={[
                styles.matrixColHead,
                WIDE_BOWL_KEYS.has(row.key) && styles.matrixCellWide,
              ]}
              numberOfLines={2}
            >
              {row.label}
            </Text>
          ))}
        </View>
        {cols.map((f) => (
          <View key={f.key} style={styles.matrixRow}>
            <Text style={styles.matrixRowLabel} numberOfLines={2}>
              {f.label}
            </Text>
            {BOWLING_ROWS.map((row) => (
              <Text
                key={row.key}
                style={[
                  styles.matrixCell,
                  WIDE_BOWL_KEYS.has(row.key) && styles.matrixCellWide,
                ]}
                numberOfLines={2}
                adjustsFontSizeToFit
                minimumFontScale={0.78}
              >
                {getBowl(f)?.[row.key] ?? "—"}
              </Text>
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

function InfoCell({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoCell}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

export default BrowsePlayerDetail;
