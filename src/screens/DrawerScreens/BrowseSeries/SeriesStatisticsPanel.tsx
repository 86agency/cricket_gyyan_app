import React, { useCallback, useEffect, useMemo, useState, type ComponentProps } from "react";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import {
  ActivityIndicator,
  Image,
  type LayoutChangeEvent,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  ViewStyle,
} from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { Colors } from "../../../Theme/colors";
import {
  devPreviewMostRunsRows,
  SERIES_STATS_UI_DEV_PREVIEW,
} from "./seriesStatisticsDevPreview";

const TEAMS_EMPTY_OBJECT = require("../../../assets/Images/OBJECT.webp");

const RANK_COL_W = 48;
const PLAYER_COL_W = 168;
const STAT_COL_W = 48;

const toStatsRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

const toStatsArray = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : [];

function coerceStatBucket(raw: unknown): Record<string, unknown> {
  if (raw == null) return {};
  if (Array.isArray(raw)) {
    const first = raw[0];
    if (first != null && typeof first === "object" && !Array.isArray(first)) {
      return toStatsRecord(first);
    }
    return {};
  }
  if (typeof raw === "object" && !Array.isArray(raw)) {
    return toStatsRecord(raw);
  }
  return {};
}

function firstRoleStatsObject(
  payload: unknown,
  role: "batting" | "bowling",
): Record<string, unknown> {
  const root = toStatsRecord(payload);
  const data = toStatsRecord(root.data);
  const stats = toStatsRecord(root.stats);
  const dataStats = toStatsRecord(data.stats);
  const nestedData = toStatsRecord(data.data);
  const key = role === "batting" ? "battingStats" : "bowlingStats";
  const candidates = [
    root[key],
    data[key],
    nestedData[key],
    stats[key],
    dataStats[key],
  ];
  for (const c of candidates) {
    const o = coerceStatBucket(c);
    if (Object.keys(o).length > 0) return o;
  }
  return {};
}

function rowsFromStatNode(raw: unknown): unknown[] {
  if (!raw) return [];
  const direct = toStatsArray(raw);
  if (direct.length > 0) return direct;
  const nest = toStatsRecord(raw);
  return toStatsArray(
    nest.items ?? nest.list ?? nest.rows ?? nest.records ?? nest.data,
  );
}

function pickMetricRows(
  payload: unknown,
  role: "batting" | "bowling",
  metricKeys: string[],
): unknown[] {
  const bucket = firstRoleStatsObject(payload, role);
  for (const mk of metricKeys) {
    const rows = rowsFromStatNode(bucket[mk]);
    if (rows.length > 0) return rows;
  }
  return [];
}

function statPickString(obj: Record<string, unknown>, keys: string[]): string {
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === "string" && v.trim()) return v.trim();
    if (typeof v === "number" && Number.isFinite(v)) return String(v);
  }
  return "";
}

type SeriesStatChip = { id: string; label: string; keys: string[] };

const SERIES_STAT_BATTING_CHIPS: SeriesStatChip[] = [
  { id: "most_runs", label: "Most Runs", keys: ["most_runs", "top_scorers"] },
  {
    id: "best_batting_average",
    label: "Best Batting Average",
    keys: ["best_batting_average", "best_average", "best_batting_avg"],
  },
  {
    id: "best_strike_rate",
    label: "Best Strike Rate",
    keys: ["best_batting_sr", "best_strike_rate", "strike_rate"],
  },
  {
    id: "highest_score",
    label: "Highest Score",
    keys: ["highest_runs", "highest_score", "best_score", "high_score"],
  },
  { id: "most_fifties", label: "Most Fifties", keys: ["most_fifties", "fifties"] },
  { id: "most_fours", label: "Most Fours", keys: ["most_fours", "fours"] },
  {
    id: "most_hundreds",
    label: "Most Hundreds",
    keys: ["most_hundreds", "hundreds"],
  },
  { id: "most_sixes", label: "Most Sixes", keys: ["most_sixes", "sixes"] },
  {
    id: "most_thirties",
    label: "Most Thirties",
    keys: ["most_thirties", "thirties"],
  },
];

const SERIES_STAT_BOWLING_CHIPS: SeriesStatChip[] = [
  {
    id: "most_wickets",
    label: "Most Wickets",
    keys: ["most_wickets", "top_wickets"],
  },
  {
    id: "best_bowling",
    label: "Best Bowling",
    keys: ["best_bowling", "best_figures", "best_bowling_figures"],
  },
  {
    id: "best_bowling_average",
    label: "Best Bowling Average",
    keys: ["best_bowling_average", "best_bowling_avg"],
  },
  {
    id: "best_economy",
    label: "Best Economy",
    keys: ["best_economy", "economy"],
  },
  {
    id: "most_four_wickets",
    label: "Most 4 Wickets",
    keys: ["most_four_wickets", "four_wickets", "four_wicket"],
  },
  {
    id: "most_five_wickets",
    label: "Most 5 Wickets",
    keys: ["most_five_wickets", "five_wickets", "five_wicket"],
  },
  { id: "most_maidens", label: "Most Maidens", keys: ["most_maidens"] },
];

type SeriesStatTableColumn = {
  header: string;
  keys: string[];
  primary?: boolean;
  wide?: boolean;
  /** Best bowling innings as `wickets-runs` when API splits fields. */
  format?: "bbi";
};

function statCellFromKeys(row: unknown, keys: string[]): string {
  const s = statPickString(toStatsRecord(row), keys);
  return s || "—";
}

/** BBI column: prefer `5-23` / `5/23` string fields; else wickets + runs for that spell. */
function statCellBbi(row: unknown): string {
  const r = toStatsRecord(row);
  const direct = statPickString(r, [
    "bbi",
    "best_bowling_innings",
    "bbm",
    "best_figure",
    "best_figures",
    "figures",
    "bowling_figures",
    "figure",
    "best_bowling",
  ]);
  if (direct) return direct.replace(/\s*\/\s*/g, "-").replace(/\s*-\s*/g, "-").trim();

  const w = statPickString(r, [
    "innings_wickets",
    "spell_wickets",
    "wickets_in_innings",
    "wickets",
    "wkts",
    "wicket",
  ]);
  const run = statPickString(r, [
    "innings_runs",
    "spell_runs",
    "runs_in_innings",
    "runs",
    "runs_conceded",
    "runs_given",
  ]);
  if (w && run) return `${w}-${run}`;
  return "—";
}

function statCellForColumn(row: unknown, col: SeriesStatTableColumn): string {
  if (col.format === "bbi") return statCellBbi(row);
  return statCellFromKeys(row, col.keys);
}

/** True when the table shows a placeholder / empty cell (hide column if all rows match). */
function isBlankStatDisplay(value: string): boolean {
  const t = value.trim();
  if (t === "") return true;
  if (t === "—" || t === "-" || t === "–") return true;
  if (/^n\/?a$/i.test(t)) return true;
  return false;
}

function filterStatColumnsWithAnyData(
  columns: SeriesStatTableColumn[],
  rows: unknown[],
): SeriesStatTableColumn[] {
  if (rows.length === 0) return columns;
  return columns.filter((col) =>
    rows.some((row) => !isBlankStatDisplay(statCellForColumn(row, col))),
  );
}

type SeriesSpotlightCard = {
  id: string;
  icon: string;
  value: string;
  unitLabel: string;
  playerName: string;
  matchesLabel: string;
};

function formatMatchesBadge(row: unknown): string {
  const m = statPickString(toStatsRecord(row), [
    "matches",
    "mat",
    "m",
    "match_played",
  ]);
  if (!m || isBlankStatDisplay(m)) return "";
  const n = Number(m);
  if (Number.isFinite(n) && n === 1) return "1 match";
  return `${m} matches`;
}

function buildSpotlightCards(
  runRow: unknown | undefined,
  wicketRow: unknown | undefined,
  srRow: unknown | undefined,
): SeriesSpotlightCard[] {
  const cards: SeriesSpotlightCard[] = [];
  if (runRow) {
    const r = toStatsRecord(runRow);
    const val = statPickString(r, ["runs", "run", "total_runs"]);
    if (val && !isBlankStatDisplay(val)) {
      cards.push({
        id: "runs",
        icon: "trophy",
        value: val,
        unitLabel: "Runs",
        playerName: statPlayerName(runRow),
        matchesLabel: formatMatchesBadge(runRow),
      });
    }
  }
  if (wicketRow) {
    const r = toStatsRecord(wicketRow);
    const val = statPickString(r, ["wickets", "wkts", "wicket"]);
    if (val && !isBlankStatDisplay(val)) {
      cards.push({
        id: "wickets",
        icon: "target",
        value: val,
        unitLabel: "Wickets",
        playerName: statPlayerName(wicketRow),
        matchesLabel: formatMatchesBadge(wicketRow),
      });
    }
  }
  if (srRow) {
    const r = toStatsRecord(srRow);
    const val = statPickString(r, ["strike_rate", "sr", "batting_sr"]);
    if (val && !isBlankStatDisplay(val)) {
      cards.push({
        id: "strike_rate",
        icon: "pulse",
        value: val,
        unitLabel: "Strike Rate",
        playerName: statPlayerName(srRow),
        matchesLabel: formatMatchesBadge(srRow),
      });
    }
  }
  return cards;
}

/** Content width for RANK + PLAYER + numeric columns (batting or bowling). */
function statGridContentWidth(columns: SeriesStatTableColumn[]): number {
  const statW = columns.reduce(
    (acc, c) => acc + (c.wide ? STAT_COL_W + 16 : STAT_COL_W),
    0,
  );
  return RANK_COL_W + PLAYER_COL_W + statW + 20;
}

function getBattingStatColumns(chip: SeriesStatChip): SeriesStatTableColumn[] {
  switch (chip.id) {
    case "best_strike_rate":
      return [
        { header: "MAT", keys: ["matches", "mat", "m", "match_played"] },
        { header: "INNS", keys: ["innings", "inns", "i"] },
        { header: "RUNS", keys: ["runs", "run", "total_runs"] },
        { header: "AVG", keys: ["average", "avg", "batting_average"] },
        { header: "SR", keys: ["strike_rate", "sr"], primary: true },
      ];
    case "most_runs":
      return [
        { header: "MAT", keys: ["matches", "mat", "m", "match_played"] },
        { header: "INNS", keys: ["innings", "inns", "i"] },
        { header: "RUNS", keys: ["runs", "run", "total_runs"], primary: true },
        { header: "AVG", keys: ["average", "avg", "batting_average"] },
        { header: "SR", keys: ["strike_rate", "sr"] },
        { header: "4S", keys: ["fours", "four", "boundary_fours"] },
        { header: "6S", keys: ["sixes", "six", "boundary_sixes"] },
      ];
    case "highest_score":
      return [
        { header: "RUNS", keys: ["runs", "run", "total_runs"], primary: true },
        { header: "BALLS", keys: ["balls", "balls_faced", "bf"] },
        { header: "SR", keys: ["strike_rate", "sr"] },
        {
          header: "VS",
          keys: ["vs", "opposition", "versus", "against", "opponent", "opp"],
          wide: true,
        },
        { header: "4S", keys: ["fours", "four", "boundary_fours"] },
        { header: "6S", keys: ["sixes", "six", "boundary_sixes"] },
      ];
    case "most_fours":
      return [
        { header: "MAT", keys: ["matches", "mat", "m", "match_played"] },
        { header: "INNS", keys: ["innings", "inns", "i"] },
        { header: "RUNS", keys: ["runs", "run", "total_runs"] },
        { header: "4S", keys: ["fours", "four", "boundary_fours"], primary: true },
      ];
    case "most_fifties":
      return [
        { header: "MAT", keys: ["matches", "mat", "m", "match_played"] },
        { header: "INNS", keys: ["innings", "inns", "i"] },
        { header: "HS", keys: ["highest_score", "high_score", "hs", "high", "best"] },
        { header: "50S", keys: ["fifties", "fifty", "50s", "most_fifties"], primary: true },
      ];
    case "most_hundreds":
      return [
        { header: "MAT", keys: ["matches", "mat", "m", "match_played"] },
        { header: "INNS", keys: ["innings", "inns", "i"] },
        { header: "RUNS", keys: ["runs", "run", "total_runs"] },
        { header: "HS", keys: ["highest_score", "high_score", "hs", "high", "best"] },
        {
          header: "100S",
          keys: ["hundreds", "hundred", "100s", "centuries", "most_hundreds"],
          primary: true,
        },
      ];
    case "most_thirties":
      return [
        { header: "RUNS", keys: ["runs", "run", "total_runs"] },
        { header: "HS", keys: ["highest_score", "high_score", "hs", "high", "best"] },
        { header: "30S", keys: ["thirties", "thirty", "30s", "most_thirties"], primary: true },
      ];
    case "best_batting_average":
      return [
        { header: "MAT", keys: ["matches", "mat", "m", "match_played"] },
        { header: "INNS", keys: ["innings", "inns", "i"] },
        { header: "RUNS", keys: ["runs", "run", "total_runs"] },
        { header: "AVG", keys: ["average", "avg", "batting_average"], primary: true },
        { header: "SR", keys: ["strike_rate", "sr"] },
      ];
    case "most_sixes":
      return [
        { header: "MAT", keys: ["matches", "mat", "m", "match_played"] },
        { header: "INNS", keys: ["innings", "inns", "i"] },
        { header: "RUNS", keys: ["runs", "run", "total_runs"] },
        { header: "AVG", keys: ["average", "avg", "batting_average"] },
        { header: "SR", keys: ["strike_rate", "sr"] },
        { header: "4S", keys: ["fours", "four", "boundary_fours"] },
        { header: "6S", keys: ["sixes", "six", "boundary_sixes"], primary: true },
      ];
    default:
      return [
        { header: "MAT", keys: ["matches", "mat", "m", "match_played"] },
        { header: "INNS", keys: ["innings", "inns", "i"] },
        { header: "RUNS", keys: ["runs", "run", "total_runs"], primary: true },
        { header: "AVG", keys: ["average", "avg", "batting_average"] },
        { header: "SR", keys: ["strike_rate", "sr"] },
      ];
  }
}

function getBowlingStatColumns(chip: SeriesStatChip): SeriesStatTableColumn[] {
  switch (chip.id) {
    case "most_wickets":
      return [
        { header: "MAT", keys: ["matches", "mat", "m", "match_played"] },
        { header: "INNS", keys: ["innings", "inns", "i"] },
        { header: "OV", keys: ["overs", "ovs", "o"], wide: true },
        { header: "WKT", keys: ["wickets", "wkts", "wicket"], primary: true },
        { header: "RUNS", keys: ["runs", "runs_conceded"] },
        { header: "BALLS", keys: ["balls"] },
        { header: "ECON", keys: ["ecom", "economy", "econ", "economy_rate"] },
        { header: "SR", keys: ["strike_rate", "sr", "bowling_sr"] },
        { header: "4W", keys: ["four_fers", "four_wickets", "four_wkt"] },
        { header: "5W", keys: ["five_fers", "five_wickets", "five_wkt"] },
      ];
    case "most_maidens":
      return [
        { header: "MAT", keys: ["matches", "mat", "m", "match_played"] },
        { header: "INNS", keys: ["innings", "inns", "i"] },
        { header: "OV", keys: ["overs", "ovs", "o"], wide: true },
        { header: "MDN", keys: ["maidens", "maiden", "mdn", "most_maidens"], primary: true },
        { header: "WKT", keys: ["wickets", "wkts", "wicket"] },
      ];
    case "best_bowling_average":
      return [
        { header: "MAT", keys: ["matches", "mat", "m", "match_played"] },
        { header: "INNS", keys: ["innings", "inns", "i"] },
        { header: "OV", keys: ["overs", "ovs", "o"], wide: true },
        { header: "WKT", keys: ["wickets", "wkts", "wicket"] },
        { header: "RUNS", keys: ["runs", "runs_conceded"] },
        { header: "AVG", keys: ["avg", "average", "bowling_average"], primary: true },
      ];
    case "best_economy":
      return [
        { header: "MAT", keys: ["matches", "mat", "m", "match_played"] },
        { header: "INNS", keys: ["innings", "inns", "i"] },
        { header: "OV", keys: ["overs", "ovs", "o"], wide: true },
        { header: "WKT", keys: ["wickets", "wkts", "wicket"] },
        { header: "ECON", keys: ["ecom", "economy", "econ", "economy_rate"], primary: true },
        { header: "AVG", keys: ["avg", "average", "bowling_average"] },
      ];
    case "best_bowling":
      return [
        { header: "OVERS", keys: ["overs", "ovs", "o", "over"], wide: true },
        {
          header: "W",
          keys: [
            "wickets",
            "wkts",
            "wicket",
            "spell_wickets",
            "innings_wickets",
          ],
          primary: true,
        },
        {
          header: "RUNS",
          keys: [
            "runs",
            "runs_conceded",
            "runs_given",
            "spell_runs",
            "innings_runs",
          ],
        },
        { header: "MDN", keys: ["maidens", "maiden", "mdn", "maiden_overs"] },
        {
          header: "BBI",
          keys: ["bbi", "bbm", "best_figures", "best_figure", "figures"],
          format: "bbi",
          wide: true,
        },
        { header: "ECON", keys: ["ecom", "economy", "econ", "economy_rate"] },
        {
          header: "VS",
          keys: [
            "vs",
            "opposition",
            "versus",
            "against",
            "opponent",
            "opp",
            "opponent_team",
            "team",
          ],
          wide: true,
        },
      ];
    case "most_four_wickets":
      return [
        { header: "MAT", keys: ["matches", "mat", "m", "match_played"] },
        { header: "INNS", keys: ["innings", "inns", "i"] },
        { header: "OV", keys: ["overs", "ovs", "o"], wide: true },
        { header: "WKT", keys: ["wickets", "wkts", "wicket"] },
        { header: "4W", keys: ["four_fers", "four_wickets", "four_wkt"], primary: true },
      ];
    case "most_five_wickets":
      return [
        { header: "MAT", keys: ["matches", "mat", "m", "match_played"] },
        { header: "INNS", keys: ["innings", "inns", "i"] },
        { header: "OV", keys: ["overs", "ovs", "o"], wide: true },
        { header: "WKT", keys: ["wickets", "wkts", "wicket"] },
        { header: "5W", keys: ["five_fers", "five_wickets", "five_wkt"], primary: true },
      ];
    default:
      return [
        { header: "MAT", keys: ["matches", "mat", "m", "match_played"] },
        { header: "INNS", keys: ["innings", "inns", "i"] },
        { header: "WKT", keys: ["wickets", "wkts", "wicket"], primary: true },
        { header: "AVG", keys: ["avg", "average", "bowling_average", "economy", "econ"] },
      ];
  }
}

type SeriesStatsRole = "batting" | "bowling";

function statPlayerName(row: unknown): string {
  const r = toStatsRecord(row);
  const p = r.player;
  if (typeof p === "string" && p.trim()) return p.trim();
  const pl = toStatsRecord(p);
  return (
    statPickString(pl, ["name", "full_name", "short_name", "player_name"]) ||
    statPickString(r, [
      "name",
      "full_name",
      "short_name",
      "player_name",
      "batsman",
      "bowler",
    ]) ||
    "—"
  );
}

function statProfilePicUrl(row: unknown): string | undefined {
  const r = toStatsRecord(row);
  const p = r.player;
  const nested =
    p != null && typeof p === "object" && !Array.isArray(p)
      ? toStatsRecord(p)
      : {};
  const u =
    statPickString(r, [
      "profile_pic",
      "profile_image_url",
      "player_image_url",
      "profile_image",
      "image_url",
      "avatar",
    ]) ||
    statPickString(nested, [
      "profile_pic",
      "profile_image_url",
      "player_image_url",
      "profile_image",
      "image_url",
      "avatar",
    ]);
  return u || undefined;
}

function StatPlayerFace({
  row,
  containerStyle,
}: {
  row: unknown;
  containerStyle?: StyleProp<ViewStyle>;
}) {
  const name = statPlayerName(row);
  const initial = (name.charAt(0) || "?").toUpperCase();
  const uri = statProfilePicUrl(row);
  const [failed, setFailed] = useState(false);
  const showImg = Boolean(uri) && !failed;
  return (
    <View style={[styles.playerCell, containerStyle]}>
      {showImg ? (
        <Image
          source={{ uri: uri! }}
          style={styles.avatar}
          resizeMode="cover"
          onError={() => setFailed(true)}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <View style={styles.avatarPh}>
          <Text style={styles.avatarInitial}>{initial}</Text>
        </View>
      )}
      <Text style={[styles.playerName, styles.playerNameFlex]} numberOfLines={2}>
        {name}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 10, paddingTop: 12, paddingBottom: 24 },
  title: {
    fontSize: 20,
    fontWeight: "800",
    color: "#0f2744",
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.textMuted,
    marginBottom: 10,
    lineHeight: 20,
  },
  seriesPick: {
    fontSize: 15,
    fontWeight: "800",
    color: Colors.text,
    marginBottom: 4,
  },
  seriesMeta: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.textMuted,
    marginBottom: 14,
  },
  roleWrap: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 14,
  },
  roleBtn: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: Colors.white,
  },
  roleBtnOn: {
    backgroundColor: "#0f2744",
    borderColor: "#0f2744",
  },
  roleTxt: { fontSize: 14, fontWeight: "800", color: "#0f2744" },
  roleTxtOn: { color: Colors.white },
  chipSectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0f172a",
    marginBottom: 10,
    marginTop: 2,
  },
  chipScroll: { marginBottom: 12, marginHorizontal: -2 },
  chipScrollContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 2,
    paddingRight: 8,
  },
  chip: {
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#93C5FD",
    backgroundColor: Colors.white,
    maxWidth: 220,
  },
  chipOn: { backgroundColor: "#0f2744", borderColor: "#0f2744" },
  chipTxt: { fontSize: 12, fontWeight: "700", color: "#0f2744" },
  chipTxtOn: { color: Colors.white },
  tableCard: {
    backgroundColor: Colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingTop: 14,
    paddingBottom: 8,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  tableTitleRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    marginBottom: 12,
    paddingHorizontal: 12,
  },
  tableTitle: { fontSize: 17, fontWeight: "800", color: "#0f2744" },
  tableCount: { fontSize: 13, fontWeight: "600", color: Colors.textMuted },
  hScrollViewport: { width: "100%" },
  hScroll: {},
  hScrollContent: {
    paddingBottom: 4,
    paddingRight: 12,
    paddingLeft: 12,
  },
  tableGrid: { alignSelf: "flex-start" },
  tableHead: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E2E8F0",
    paddingBottom: 8,
    marginBottom: 4,
  },
  th: { fontSize: 10, fontWeight: "800", color: Colors.textMuted },
  rankCol: { width: RANK_COL_W, paddingRight: 4 },
  playerCell: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minWidth: 0,
    paddingRight: 6,
  },
  playerCellFixed: {
    width: PLAYER_COL_W,
    minWidth: PLAYER_COL_W,
    flexGrow: 0,
    flexShrink: 0,
    paddingRight: 8,
  },
  avatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: "#E2E8F0" },
  avatarPh: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#0f2744",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: { fontSize: 14, fontWeight: "800", color: Colors.white },
  playerName: { fontSize: 13, fontWeight: "700", color: Colors.text },
  playerNameFlex: { flex: 1, minWidth: 0 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#f1f5f9",
  },
  td: { fontSize: 12, fontWeight: "600", color: Colors.text },
  tdMuted: { fontSize: 12, fontWeight: "600", color: Colors.textMuted },
  tdPrimary: {
    fontSize: 12,
    fontWeight: "800",
    color: Colors.text,
    textDecorationLine: "underline",
    textDecorationColor: Colors.text,
  },
  thNum: {
    width: STAT_COL_W,
    minWidth: STAT_COL_W,
    textAlign: "right",
    paddingLeft: 2,
  },
  thVs: {
    width: STAT_COL_W + 16,
    minWidth: STAT_COL_W + 16,
    textAlign: "right",
    paddingLeft: 2,
  },
  tdNum: {
    width: STAT_COL_W,
    minWidth: STAT_COL_W,
    textAlign: "right",
    paddingLeft: 2,
  },
  tdVs: {
    width: STAT_COL_W + 16,
    minWidth: STAT_COL_W + 16,
    textAlign: "right",
    paddingLeft: 2,
  },
  colNum: { width: 34, textAlign: "right" },
  colWide: { width: 44, textAlign: "right" },
  emptyInner: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 28,
    paddingHorizontal: 16,
  },
  emptyImage: { width: 160, height: 160, marginBottom: 14 },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: Colors.text,
    textAlign: "center",
  },
  emptySub: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: 20,
  },
  loading: { paddingVertical: 24, alignItems: "center" },
  retryWrap: { paddingVertical: 16, alignItems: "center" },
  para: { fontSize: 14, color: Colors.textMuted, textAlign: "center" },
  retryBtn: {
    marginTop: 12,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
    backgroundColor: Colors.primary,
  },
  retryBtnText: { color: Colors.white, fontWeight: "700", fontSize: 14 },
  spotlightSection: {
    marginTop: 18,
    marginBottom: 8,
  },
  spotlightCarouselHost: {
    width: "100%",
  },
  spotlightScroll: { width: "100%" },
  spotlightPage: {
    justifyContent: "center",
  },
  spotlightCard: {
    width: "100%",
    alignSelf: "stretch",
    backgroundColor: Colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E8ECF1",
    padding: 16,
    minHeight: 148,
  },
  spotlightTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  spotlightIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#0f2744",
    alignItems: "center",
    justifyContent: "center",
  },
  spotlightBadge: {
    backgroundColor: "#E0EFFF",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  spotlightBadgeTxt: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0f2744",
  },
  spotlightValue: {
    fontSize: 28,
    fontWeight: "800",
    color: "#0f2744",
    letterSpacing: -0.5,
  },
  spotlightUnit: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: "600",
    color: Colors.textMuted,
  },
  spotlightPlayer: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: "800",
    color: "#0f2744",
  },
  spotlightDots: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    marginTop: 12,
  },
  spotlightDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#CBD5E1",
  },
  spotlightDotOn: {
    backgroundColor: "#0f2744",
    width: 9,
    height: 9,
    borderRadius: 5,
  },
});

export type SeriesStatisticsPanelProps = {
  tournamentKey: string;
  statsData: unknown;
  statsLoading: boolean;
  statsError: boolean;
  onRetry: () => void;
  seriesName: string;
  seriesDatesLine: string;
};

export function SeriesStatisticsPanel({
  tournamentKey,
  statsData,
  statsLoading,
  statsError,
  onRetry,
  seriesName,
  seriesDatesLine,
}: SeriesStatisticsPanelProps) {
  const [role, setRole] = useState<SeriesStatsRole>("batting");
  const chips =
    role === "batting" ? SERIES_STAT_BATTING_CHIPS : SERIES_STAT_BOWLING_CHIPS;
  const [metricId, setMetricId] = useState(SERIES_STAT_BATTING_CHIPS[0].id);

  useEffect(() => {
    setMetricId(
      role === "batting"
        ? SERIES_STAT_BATTING_CHIPS[0].id
        : SERIES_STAT_BOWLING_CHIPS[0].id,
    );
  }, [role]);

  const activeChip = useMemo(
    () => chips.find((c) => c.id === metricId) ?? chips[0],
    [chips, metricId],
  );

  const useDevMostRunsPreview =
    __DEV__ &&
    SERIES_STATS_UI_DEV_PREVIEW &&
    role === "batting" &&
    activeChip.id === "most_runs";

  const metricRows = useMemo(() => {
    if (useDevMostRunsPreview) {
      return devPreviewMostRunsRows;
    }
    return pickMetricRows(statsData, role, activeChip.keys);
  }, [statsData, role, activeChip, useDevMostRunsPreview]);

  const tableColumns = useMemo(() => {
    if (role === "batting") return getBattingStatColumns(activeChip);
    return getBowlingStatColumns(activeChip);
  }, [role, activeChip]);

  const displayedMetricRows = useMemo(
    () => metricRows.slice(0, 50),
    [metricRows],
  );

  const visibleTableColumns = useMemo(
    () => filterStatColumnsWithAnyData(tableColumns, displayedMetricRows),
    [tableColumns, displayedMetricRows],
  );

  const tableContentWidth = useMemo(
    () => statGridContentWidth(visibleTableColumns),
    [visibleTableColumns],
  );

  const { width: windowWidth } = useWindowDimensions();
  /** Measured carousel strip width (matches ScrollView viewport for paging). */
  const [spotlightCarouselW, setSpotlightCarouselW] = useState(0);
  /** Parent padding (e.g. BrowseSeriesDetail bodyHorizontalPad + this panel pad) — fallback before layout. */
  const spotlightPageWidthFallback = Math.max(1, windowWidth - 52);
  const spotlightPageWidth =
    spotlightCarouselW > 0 ? spotlightCarouselW : spotlightPageWidthFallback;

  const onSpotlightCarouselLayout = useCallback((e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w <= 0) return;
    setSpotlightCarouselW((prev) => (prev === w ? prev : w));
  }, []);

  const rawMostRunsForSpotlight = useMemo(
    () => pickMetricRows(statsData, "batting", ["most_runs", "top_scorers"]),
    [statsData],
  );

  const spotlightRunsList = useMemo(
    () =>
      useDevMostRunsPreview ? devPreviewMostRunsRows : rawMostRunsForSpotlight,
    [useDevMostRunsPreview, rawMostRunsForSpotlight],
  );

  const spotlightWicketsList = useMemo(
    () => pickMetricRows(statsData, "bowling", ["most_wickets", "top_wickets"]),
    [statsData],
  );

  const spotlightSrList = useMemo(
    () =>
      pickMetricRows(statsData, "batting", [
        "best_batting_sr",
        "best_strike_rate",
        "strike_rate",
      ]),
    [statsData],
  );

  const spotlightCards = useMemo(
    () =>
      buildSpotlightCards(
        spotlightRunsList[0],
        spotlightWicketsList[0],
        spotlightSrList[0],
      ),
    [spotlightRunsList, spotlightWicketsList, spotlightSrList],
  );

  const [spotlightPage, setSpotlightPage] = useState(0);

  useEffect(() => {
    setSpotlightPage(0);
  }, [spotlightCards.length]);

  const onSpotlightScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const w = spotlightPageWidth;
      if (w <= 0 || spotlightCards.length === 0) return;
      const i = Math.round(e.nativeEvent.contentOffset.x / w);
      setSpotlightPage(
        Math.max(0, Math.min(i, spotlightCards.length - 1)),
      );
    },
    [spotlightPageWidth, spotlightCards.length],
  );

  if (!tournamentKey) {
    return (
      <View style={styles.pad}>
        <Text style={styles.para}>
          This series has no tournament key, so statistics cannot be loaded.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.pad}>
      <Text style={styles.title}>Series Statistics</Text>
      <Text style={styles.subtitle}>
        Compare players and track performance across cricket series
      </Text>
      <Text style={styles.seriesPick} numberOfLines={2}>
        {seriesName}
      </Text>
      <Text style={styles.seriesMeta} numberOfLines={2}>
        Matches · {seriesDatesLine}
      </Text>

      <View style={styles.roleWrap}>
        <Pressable
          style={[styles.roleBtn, role === "batting" && styles.roleBtnOn]}
          onPress={() => setRole("batting")}
        >
          <Text style={[styles.roleTxt, role === "batting" && styles.roleTxtOn]}>
            Batting
          </Text>
        </Pressable>
        <Pressable
          style={[styles.roleBtn, role === "bowling" && styles.roleBtnOn]}
          onPress={() => setRole("bowling")}
        >
          <Text style={[styles.roleTxt, role === "bowling" && styles.roleTxtOn]}>
            Bowling
          </Text>
        </Pressable>
      </View>

      <Text style={styles.chipSectionTitle}>
        {role === "batting" ? "Batting filters" : "Bowling filters"}
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipScroll}
        contentContainerStyle={styles.chipScrollContent}
        nestedScrollEnabled
      >
        {chips.map((chip) => {
          const on = chip.id === metricId;
          return (
            <Pressable
              key={chip.id}
              onPress={() => setMetricId(chip.id)}
              style={[styles.chip, on && styles.chipOn]}
            >
              <Text style={[styles.chipTxt, on && styles.chipTxtOn]} numberOfLines={2}>
                {chip.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {statsLoading && !useDevMostRunsPreview ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : statsError && !useDevMostRunsPreview ? (
        <View style={styles.retryWrap}>
          <Text style={styles.para}>Could not load tournament statistics.</Text>
          <Pressable style={styles.retryBtn} onPress={() => onRetry()}>
            <Text style={styles.retryBtnText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <View style={styles.tableCard}>
          <View style={styles.tableTitleRow}>
            <Text style={styles.tableTitle}>
              {role === "batting" ? "Batting" : "Bowling"} Statistics
            </Text>
            <Text style={styles.tableCount}>{metricRows.length} players</Text>
          </View>
          {metricRows.length === 0 ? (
            <View style={styles.emptyInner}>
              <Image
                source={TEAMS_EMPTY_OBJECT}
                style={styles.emptyImage}
                resizeMode="contain"
                accessibilityIgnoresInvertColors
              />
              <Text style={styles.emptyTitle}>No data for this category</Text>
              <Text style={styles.emptySub}>
                No players in this list yet. Try another filter or check back later.
              </Text>
            </View>
          ) : (
            <View style={styles.hScrollViewport}>
              <ScrollView
                horizontal
                nestedScrollEnabled
                showsHorizontalScrollIndicator
                directionalLockEnabled
                style={styles.hScroll}
                contentContainerStyle={styles.hScrollContent}
              >
                <View style={[styles.tableGrid, { width: tableContentWidth }]}>
                  <>
                    <View style={styles.tableHead}>
                        <Text style={[styles.th, styles.rankCol]} numberOfLines={1}>
                          RANK
                        </Text>
                        <Text
                          style={[styles.th, styles.playerCellFixed]}
                          numberOfLines={1}
                        >
                          PLAYER
                        </Text>
                        {visibleTableColumns.map((col, colIdx) => (
                          <Text
                            key={`${col.header}:${col.keys[0] ?? colIdx}`}
                            style={[
                              styles.th,
                              col.wide ? styles.thVs : styles.thNum,
                            ]}
                            numberOfLines={1}
                          >
                            {col.header}
                          </Text>
                        ))}
                      </View>
                      {displayedMetricRows.map((row, idx) => (
                        <View key={`stat-row-${idx}`} style={styles.row}>
                          <Text style={[styles.tdMuted, styles.rankCol]}>{idx + 1}</Text>
                          <StatPlayerFace
                            row={row}
                            containerStyle={styles.playerCellFixed}
                          />
                          {visibleTableColumns.map((col, colIdx) => {
                            const val = statCellForColumn(row, col);
                            const txtStyle = col.primary ? styles.tdPrimary : styles.tdMuted;
                            return (
                              <Text
                                key={`${col.header}:${col.keys[0] ?? colIdx}`}
                                style={[
                                  txtStyle,
                                  col.wide ? styles.tdVs : styles.tdNum,
                                ]}
                                numberOfLines={1}
                              >
                                {val}
                              </Text>
                            );
                          })}
                        </View>
                      ))}
                    </>
                </View>
              </ScrollView>
            </View>
          )}
          </View>
          {spotlightCards.length > 0 ? (
            <View style={styles.spotlightSection}>
              <View
                style={styles.spotlightCarouselHost}
                onLayout={onSpotlightCarouselLayout}
              >
                <ScrollView
                  horizontal
                  pagingEnabled
                  bounces={false}
                  showsHorizontalScrollIndicator={false}
                  nestedScrollEnabled
                  decelerationRate="fast"
                  onMomentumScrollEnd={onSpotlightScrollEnd}
                  style={styles.spotlightScroll}
                >
                {spotlightCards.map((card) => (
                  <View
                    key={card.id}
                    style={[styles.spotlightPage, { width: spotlightPageWidth }]}
                  >
                    <View style={styles.spotlightCard}>
                      <View style={styles.spotlightTopRow}>
                        <View style={styles.spotlightIconCircle}>
                          <MaterialCommunityIcons
                            name={
                              card.icon as ComponentProps<
                                typeof MaterialCommunityIcons
                              >["name"]
                            }
                            size={18}
                            color={Colors.white}
                          />
                        </View>
                        {card.matchesLabel ? (
                          <View style={styles.spotlightBadge}>
                            <Text style={styles.spotlightBadgeTxt}>
                              {card.matchesLabel}
                            </Text>
                          </View>
                        ) : (
                          <View style={{ width: 1 }} />
                        )}
                      </View>
                      <Text style={styles.spotlightValue}>{card.value}</Text>
                      <Text style={styles.spotlightUnit}>{card.unitLabel}</Text>
                      <Text style={styles.spotlightPlayer} numberOfLines={1}>
                        {card.playerName}
                      </Text>
                    </View>
                  </View>
                ))}
              </ScrollView>
              </View>
              {spotlightCards.length > 1 ? (
                <View style={styles.spotlightDots}>
                  {spotlightCards.map((card, i) => (
                    <View
                      key={card.id}
                      style={[
                        styles.spotlightDot,
                        i === spotlightPage && styles.spotlightDotOn,
                      ]}
                    />
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}
