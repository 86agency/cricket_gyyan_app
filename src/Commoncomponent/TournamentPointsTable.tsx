import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  type ImageSourcePropType,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { Colors } from "../Theme/colors";
import type { LiveMatch } from "../screens/BottomScreens/Home/components/LiveMatchCard";
import { TeamFlagImage } from "../screens/BottomScreens/Home/components/TeamFlagImage";
import { mapMixedMatchToLiveMatch } from "../screens/BottomScreens/Home/mapMixedMatchToLiveMatch";
import { useGetAllMatchByTeamKeyQuery } from "../redux/match/matchApi";
import { MATCH_DISPLAY_TZ } from "../utils/matchTimeIst";

export type PointsTableRow = {
  id: string;
  code: string;
  flagImage?: string;
  displayName: string;
  m: string;
  w: string;
  l: string;
  t: string;
  nr: string;
  pts: string;
  nrrNum: number | null;
};

export type PointsTableSection = {
  title: string;
  rows: PointsTableRow[];
};

function sectionTitleFrom(group: Record<string, unknown>, index: number): string {
  const t =
    group.group_name ??
    group.name ??
    group.title ??
    group.group ??
    group.label ??
    group.stage;
  if (typeof t === "string" && t.trim()) return t.trim();
  return `Group ${String.fromCharCode(65 + index)}`;
}

function pickNum(obj: Record<string, unknown> | null | undefined, keys: string[]): string {
  if (!obj) return "0";
  for (const k of keys) {
    const v = obj[k];
    if (v != null && v !== "") return String(v);
  }
  return "0";
}

function parseNrr(v: unknown): number | null {
  if (v == null || v === "") return null;
  if (typeof v === "number" && !Number.isNaN(v)) return v;
  const s = String(v).trim().replace(/^\+/, "");
  const n = parseFloat(s);
  return Number.isNaN(n) ? null : n;
}

function pickStr(obj: Record<string, unknown> | null | undefined, keys: string[]): string {
  if (!obj) return "";
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return "";
}

function cityOnlyTeamLabel(raw: string): string {
  const value = raw.trim();
  const key = value.toLowerCase().replace(/[^a-z0-9]/g, "");
  const aliases: Record<string, string> = {
    rcb: "Bengaluru",
    royalchallengersbengaluru: "Bengaluru",
    royalchallengersbangalore: "Bengaluru",
    mi: "Mumbai",
    mumbaiindians: "Mumbai",
    csk: "Chennai",
    chennaiiplteam: "Chennai",
    chennaikings: "Chennai",
    gt: "Gujarat",
    gujarattitans: "Gujarat",
    srh: "Hyderabad",
    sunrisershyderabad: "Hyderabad",
    rr: "Rajasthan",
    rajasthanroyals: "Rajasthan",
    pbks: "Punjab",
    punjabkings: "Punjab",
    kxip: "Punjab",
    dc: "Delhi",
    delhicapitals: "Delhi",
    kkr: "Kolkata",
    kolkataknightriders: "Kolkata",
    lsg: "Lucknow",
    lucknowsupergiants: "Lucknow",
  };
  return aliases[key] ?? value;
}

function normalizeRow(item: unknown, index: number): PointsTableRow | null {
  if (!item || typeof item !== "object") return null;
  const row = item as Record<string, unknown>;
  const team =
    (row.team as Record<string, unknown> | undefined) ??
    (row.team_detail as Record<string, unknown> | undefined) ??
    (row.country as Record<string, unknown> | undefined);
  const stats =
    (row.stats as Record<string, unknown> | undefined) ?? undefined;
  const merged: Record<string, unknown> = { ...row, ...stats };

  const codeSource = team ?? merged;
  const rawCode = String(
    codeSource.code ??
      codeSource.alternate_code ??
      codeSource.short_name ??
      codeSource.abbr ??
      codeSource.name ??
      merged.code ??
      merged.alternate_code ??
      `T${index + 1}`,
  ).trim();
  const code = rawCode ? rawCode.toUpperCase().slice(0, 8) : `T${index + 1}`;

  const nrrNum = parseNrr(
    merged.nrrNum ??
      merged.nrr ??
      merged.net_run_rate ??
      merged.net_rr ??
      team?.nrr,
  );

  /**
   * Team row id for APIs / expansion — must NOT use `merged.key`: `{ ...row, ...stats }`
   * can pick up stat shorthand fields named `key` (e.g. "w"), which repeat across rows.
   */
  const rawRowKey =
    typeof row.key === "string" ? row.key.trim() : "";
  /** Ignore very short `row.key` values often leaked from stat payloads ("w", "l", …). */
  const rowKeySafe = rawRowKey.length > 2 ? rawRowKey : "";
  const rowKeyOrUndefined = rowKeySafe || undefined;

  const idRaw = String(
    team?.key ??
      team?.team_key ??
      row.team_key ??
      rowKeyOrUndefined ??
      merged.team_key ??
      `${code}-${index}`,
  ).trim();

  const id = idRaw || `${code}-${index}`;
  const teamNameRaw = String(
    team?.name ??
      team?.full_name ??
      team?.team_name ??
      merged.team_name ??
      merged.name ??
      "",
  ).trim();
  const flagImage =
    pickStr(team, [
      "flag_image",
      "flagImage",
      "team_flag_image",
      "team_flag",
      "flag",
      "logo",
      "logo_url",
      "image",
    ]) ||
    pickStr(merged, [
      "flag_image",
      "flagImage",
      "team_flag_image",
      "team_flag",
      "flag",
      "logo",
      "logo_url",
      "image",
    ]);

  return {
    id,
    code,
    ...(flagImage ? { flagImage } : {}),
    displayName: cityOnlyTeamLabel(teamNameRaw || code),
    m: pickNum(merged, ["matches", "played", "m", "match", "mp", "match_played"]),
    w: pickNum(merged, ["won", "w", "win", "wins"]),
    l: pickNum(merged, ["lost", "l", "loss", "losses"]),
    t: pickNum(merged, ["tied", "tie", "t", "ties"]),
    nr: pickNum(merged, ["nr", "no_result", "no_result_matches", "d", "n/r"]),
    pts: pickNum(merged, ["points", "pts", "point", "pt"]),
    nrrNum,
  };
}

export function parsePointsTablePayload(raw: unknown): PointsTableSection[] {
  if (raw == null) return [];

  if (Array.isArray(raw)) {
    if (
      raw.length > 0 &&
      typeof raw[0] === "object" &&
      raw[0] !== null &&
      Array.isArray((raw[0] as Record<string, unknown>).teams)
    ) {
      return (raw as Record<string, unknown>[]).map((g, i) => ({
        title: sectionTitleFrom(g, i),
        rows: ((g.teams as unknown[]) ?? [])
          .map((item, j) => normalizeRow(item, j))
          .filter(Boolean) as PointsTableRow[],
      }));
    }
    const rows = raw
      .map((item, j) => normalizeRow(item, j))
      .filter(Boolean) as PointsTableRow[];
    return rows.length ? [{ title: "", rows }] : [];
  }

  if (typeof raw !== "object") return [];
  const o = raw as Record<string, unknown>;

  const tryNested = o.data ?? o.result ?? o.payload;
  if (
    tryNested !== undefined &&
    tryNested !== raw &&
    (Array.isArray(tryNested) || typeof tryNested === "object")
  ) {
    const inner = parsePointsTablePayload(tryNested);
    if (inner.length) return inner;
  }

  const groups = o.groups;
  if (Array.isArray(groups) && groups.length) {
    const first = groups[0];
    if (
      typeof first === "object" &&
      first !== null &&
      Array.isArray((first as Record<string, unknown>).teams)
    ) {
      return (groups as Record<string, unknown>[]).map((g, i) => ({
        title: sectionTitleFrom(g, i),
        rows: ((g.teams as unknown[]) ?? [])
          .map((item, j) => normalizeRow(item, j))
          .filter(Boolean) as PointsTableRow[],
      }));
    }
  }

  for (const k of [
    "point_table",
    "points_table",
    "standings",
    "table",
    "teams",
    "rows",
    "items",
  ]) {
    const arr = o[k];
    if (Array.isArray(arr) && arr.length) {
      const rows = arr
        .map((item, j) => normalizeRow(item, j))
        .filter(Boolean) as PointsTableRow[];
      return rows.length ? [{ title: "", rows }] : [];
    }
  }

  return [];
}

function parseStatInt(s: string | undefined): number {
  const n = Number.parseInt(String(s ?? "").replace(/\D/g, ""), 10);
  return Number.isFinite(n) ? n : 0;
}

/** One row per team code; on duplicates keep the stronger tournament row (PTS, then matches played). */
function dedupePointsTableRowsByTeamCode(rows: PointsTableRow[]): PointsTableRow[] {
  const map = new Map<string, PointsTableRow>();
  const strength = (r: PointsTableRow) =>
    parseStatInt(r.pts) * 10_000 + parseStatInt(r.m);

  for (const r of rows) {
    const code = (r.code || "").trim().toUpperCase();
    if (!code) continue;
    const prev = map.get(code);
    if (!prev || strength(r) > strength(prev)) {
      map.set(code, r);
    }
  }
  return Array.from(map.values());
}

function sortPointsTableRows(rows: PointsTableRow[]): PointsTableRow[] {
  return [...rows].sort((a, b) => {
    const dp = parseStatInt(b.pts) - parseStatInt(a.pts);
    if (dp !== 0) return dp;
    const na = a.nrrNum;
    const nb = b.nrrNum;
    if (na != null && nb != null && na !== nb) return nb - na;
    return (a.code || "").localeCompare(b.code || "");
  });
}

/**
 * API often returns multiple groups or repeated team rows → same code listed twice.
 * Dedupe by team `code`; if the same code appears across multiple sections, merge into one table.
 */
function dedupeAndMergePointsSections(
  sections: PointsTableSection[],
): PointsTableSection[] {
  if (sections.length === 0) return [];

  const flat = sections.flatMap((s) => s.rows);
  const countByCode = new Map<string, number>();
  for (const r of flat) {
    const c = (r.code || "").trim().toUpperCase();
    if (!c) continue;
    countByCode.set(c, (countByCode.get(c) ?? 0) + 1);
  }
  const hasCrossOrIntraDup = [...countByCode.values()].some((n) => n > 1);

  if (sections.length > 1 && hasCrossOrIntraDup) {
    const title =
      sections.find((s) => s.title?.trim())?.title?.trim() || "Standings";
    const rows = sortPointsTableRows(dedupePointsTableRowsByTeamCode(flat));
    return [{ title, rows }];
  }

  return sections.map((sec) => ({
    ...sec,
    rows: sortPointsTableRows(dedupePointsTableRowsByTeamCode(sec.rows)),
  }));
}

export function tournamentKeyFromSeries(raw: unknown): string {
  if (!raw || typeof raw !== "object") return "";
  const o = raw as Record<string, unknown>;
  return String(
    o.tournament_key ?? o.key ?? o.tournamentKey ?? o._id ?? o.id ?? "",
  ).trim();
}

export function tournamentKeyFromMatchDetail(
  detail: Record<string, unknown> | null | undefined,
): string {
  if (!detail) return "";
  const t = detail.tournament;
  if (t && typeof t === "object" && !Array.isArray(t)) {
    const tr = t as Record<string, unknown>;
    const k = String(tr.key ?? tr.tournament_key ?? tr.tournamentKey ?? "").trim();
    if (k) return k;
  }
  const match = detail.match;
  if (match && typeof match === "object" && !Array.isArray(match)) {
    const mr = match as Record<string, unknown>;
    const nestedT = mr.tournament;
    const fromNested =
      nestedT && typeof nestedT === "object" && !Array.isArray(nestedT)
        ? String(
            (nestedT as Record<string, unknown>).key ??
              (nestedT as Record<string, unknown>).tournament_key ??
              "",
          ).trim()
        : "";
    const k = String(
      mr.tournament_key ?? mr.tournamentKey ?? fromNested,
    ).trim();
    if (k) return k;
  }
  return String(
    detail.tournament_key ?? detail.tournamentKey ?? "",
  ).trim();
}

type Props = {
  payload: unknown;
  isLoading: boolean;
  isError: boolean;
  /** Shown above `emptyMessage` when the table has no rows. */
  emptyIllustrationSource?: ImageSourcePropType;
  emptyMessage?: string;
  unavailableMessage?: string;
  onRetry?: () => void;
  /** When set, team rows can expand to show this tournament's matches (filters team match list). */
  tournamentKey?: string;
  /** Tap a team row to load `/teams/matches` and show match history (Cric Arabia–style). Default: true. */
  expandTeamRows?: boolean;
};

const HEADER_BG = "#F8FAFC";
const HEADER_BORDER = "#E2E8F0";
const HEADER_TEXT = "#0F172A";
const NRR_POS = "#16A34A";
const NRR_NEG = "#DC2626";
const RESULT_ACCENT = "#2563EB";
const SUBTABLE_HEADER_BG = "#f8fafc";

/** Minimum table width so NRR (e.g. -9.99) and team codes are not clipped; smaller screens scroll horizontally. */
const TEAM_COL_FLEX = 2.25;
const NUM_COL_FLEX = 0.72;
const NRR_COL_FLEX = 1;
const CHEVRON_COL_W = 22;

function normKey(s: string): string {
  return String(s).trim().toLowerCase();
}

function extractMatchesPayload(data: unknown): Record<string, unknown>[] {
  if (!data) return [];
  if (Array.isArray(data)) return data as Record<string, unknown>[];
  const o = data as Record<string, unknown>;
  if (Array.isArray(o.matches)) return o.matches as Record<string, unknown>[];
  if (Array.isArray(o.data)) return o.data as Record<string, unknown>[];
  if (Array.isArray(o.items)) return o.items as Record<string, unknown>[];
  return [];
}

function tournamentKeyFromRawMatch(m: Record<string, unknown>): string {
  const t = m.tournament;
  if (t && typeof t === "object") {
    const tr = t as Record<string, unknown>;
    const k = String(tr.key ?? tr.tournament_key ?? "").trim();
    if (k) return k;
  }
  return String(m.tournament_key ?? m.tournamentKey ?? "").trim();
}

function filterMatchesByTournament(
  matches: Record<string, unknown>[],
  tournamentKey: string | undefined,
): Record<string, unknown>[] {
  if (!tournamentKey?.trim()) return matches;
  const want = normKey(tournamentKey);
  return matches.filter((m) => {
    const tk = tournamentKeyFromRawMatch(m);
    return !tk || normKey(tk) === want;
  });
}

function ordinalSuffix(n: number): string {
  const v = n % 100;
  if (v >= 11 && v <= 13) return "th";
  switch (n % 10) {
    case 1:
      return "st";
    case 2:
      return "nd";
    case 3:
      return "rd";
    default:
      return "th";
  }
}

function matchDescriptionLabel(raw: Record<string, unknown>, live: LiveMatch): string {
  const n = raw.match_number ?? raw.match_no ?? raw.game_number ?? raw.match_num;
  if (typeof n === "number" && n > 0) return `${n}${ordinalSuffix(n)} Match`;
  if (typeof n === "string" && /^\d+$/.test(n.trim())) {
    const num = parseInt(n.trim(), 10);
    if (num > 0) return `${num}${ordinalSuffix(num)} Match`;
  }
  const sub = live.cardSubtitle ?? "";
  const first = sub.split("•")[0]?.trim();
  if (first && /match/i.test(first)) return first;
  return live.matchInfo || "—";
}

function pickOpponentSide(
  live: LiveMatch,
  perspectiveKey: string,
): LiveMatch["teamA"] | LiveMatch["teamB"] {
  const pk = normKey(perspectiveKey);
  const k1 = normKey(live.team1Key ?? "");
  const k2 = normKey(live.team2Key ?? "");
  if (k1 && pk === k1) return live.teamB;
  if (k2 && pk === k2) return live.teamA;
  const aCode = normKey(live.teamA.code);
  const bCode = normKey(live.teamB.code);
  if (pk && (pk === aCode || pk === normKey(live.teamA.name))) return live.teamB;
  if (pk && (pk === bCode || pk === normKey(live.teamB.name))) return live.teamA;
  return live.teamB;
}

type BuiltMatchRow = {
  key: string;
  opponentLabel: string;
  desc: string;
  date: string;
  result: string;
  upcoming: boolean;
};

function formatPointsTableDate(live: LiveMatch): string {
  const ms = live.groupDateSortMs;
  if (ms != null && ms > 0 && !Number.isNaN(ms)) {
    try {
      return new Intl.DateTimeFormat("en-GB", {
        timeZone: MATCH_DISPLAY_TZ,
        day: "numeric",
        month: "short",
      }).format(new Date(ms));
    } catch {
      /* fall through */
    }
  }
  const sched = live.scheduleDateLabel?.trim();
  if (sched) {
    const first = sched.split(",")[0]?.trim();
    return first || sched;
  }
  const g = live.groupDateLabel?.split(",")[0]?.trim();
  return g || "—";
}

function neutralResultLabel(raw: string | undefined): string {
  const text = raw?.trim();
  if (!text) return "Completed";
  const margin = text.match(/\bby\s+(.+)$/i)?.[1]?.trim();
  if (margin) return `By ${margin}`;
  if (/tie|tied/i.test(text)) return "Tied";
  if (/no\s*result|abandon/i.test(text)) return "No result";
  return "Completed";
}

function opponentDisplayLabel(opponent: LiveMatch["teamA"]): string {
  return (
    opponent.name?.trim() ||
    opponent.short?.trim() ||
    opponent.code?.trim() ||
    "Opponent"
  );
}

function buildMatchRowsForTeam(
  data: unknown,
  perspectiveTeamKey: string,
  tournamentKey: string | undefined,
): BuiltMatchRow[] {
  const rawList = extractMatchesPayload(data);
  const filtered = filterMatchesByTournament(rawList, tournamentKey);

  const enriched = filtered.map((raw, i) => {
    const live = mapMixedMatchToLiveMatch(raw, i);
    const opp = pickOpponentSide(live, perspectiveTeamKey);
    const upcoming = !live.resultMsg?.trim();
    const resultText = upcoming ? "Upcoming" : neutralResultLabel(live.resultMsg);
    const desc = matchDescriptionLabel(raw, live);
    const date = formatPointsTableDate(live);
    return {
      sortMs: live.groupDateSortMs ?? 0,
      key: live.id,
      opponentLabel: opponentDisplayLabel(opp),
      desc,
      date,
      result: resultText,
      upcoming,
    };
  });

  enriched.sort((a, b) => a.sortMs - b.sortMs);
  return enriched.map(({ sortMs: _s, ...rest }) => rest);
}

function NrrCell({ nrrNum }: { nrrNum: number | null }) {
  const text =
    nrrNum == null || Number.isNaN(nrrNum) ? "—" : nrrNum.toFixed(2);
  const color =
    nrrNum == null || nrrNum === 0
      ? Colors.text
      : nrrNum > 0
        ? NRR_POS
        : NRR_NEG;

  return (
    <Text style={[styles.tdNrr, { color }]} numberOfLines={1}>
      {text}
    </Text>
  );
}

function PointsTableCard({
  rows,
  expandTeamRows,
  expandedTeamKey,
  onToggleTeam,
  expandedMatchRows,
  expandedLoading,
}: {
  rows: PointsTableRow[];
  expandTeamRows: boolean;
  expandedTeamKey: string | null;
  onToggleTeam: (teamKey: string) => void;
  expandedMatchRows: BuiltMatchRow[];
  expandedLoading: boolean;
}) {
  const lastIdx = rows.length - 1;
  
  // Add logging for component render
console.log("test", rows)
  // Log rows data

  
  return (
    <View style={styles.card}>
      <View style={styles.tableBlock}>
        <View style={styles.headerRow}>
          <Text style={[styles.th, styles.colTeams]}>Teams</Text>
          <Text style={[styles.th, styles.colNum]}>M</Text>
          <Text style={[styles.th, styles.colNum]}>W</Text>
          <Text style={[styles.th, styles.colNum]}>L</Text>
          <Text style={[styles.th, styles.colNum]}>T</Text>
          <Text style={[styles.th, styles.colNum]}>NR</Text>
          <Text style={[styles.th, styles.colNum]}>PTS</Text>
          <Text style={[styles.th, styles.colNrr]}>NRR</Text>
          {expandTeamRows ? (
            <View style={styles.colChevronHead} accessibilityElementsHidden />
          ) : null}
        </View>
        {rows.map((r, idx) => {
          const expanded = expandTeamRows && expandedTeamKey === r.id;
          const teamLabel = r.displayName || r.code;
          const showPanel = expanded && expandTeamRows;
          
          // Log each row being rendered
          console.log(`[PointsTableCard] Rendering row ${idx + 1}/${rows.length}:`, {
            teamId: r.id,
            teamCode: r.code,
            teamLabel,
            expanded,
            showPanel,
            stats: {
              m: r.m,
              w: r.w,
              l: r.l,
              t: r.t,
              nr: r.nr,
              pts: r.pts,
              nrrNum: r.nrrNum
            }
          });
          
          return (
            <View
              key={`${r.id}-${idx}`}
              style={[styles.rowCluster, idx < lastIdx && styles.clusterBorderBottom]}
            >
              <Pressable
                style={styles.bodyRow}
                disabled={!expandTeamRows}
                onPress={() => {
                  console.log(`[PointsTableCard] Row pressed:`, {
                    teamId: r.id,
                    teamCode: r.code,
                    expandTeamRowsEnabled: expandTeamRows
                  });
                  expandTeamRows && onToggleTeam(r.id);
                }}
                accessibilityRole={expandTeamRows ? "button" : undefined}
              >
                <View style={styles.colTeamsRow}>
                  <View style={styles.teamFlagWrap}>
                    <TeamFlagImage
                      flagUri={r.flagImage}
                      fallbackCode={r.code}
                      style={styles.teamFlag}
                      resizeMode="contain"
                    />
                  </View>
                  <Text style={styles.teamCode} numberOfLines={1}>
                    {r.code}
                  </Text>
                </View>
                <Text style={[styles.td, styles.colNum]} numberOfLines={1}>
                  {r.m}
                </Text>
                <Text style={[styles.td, styles.colNum]} numberOfLines={1}>
                  {r.w}
                </Text>
                <Text style={[styles.td, styles.colNum]} numberOfLines={1}>
                  {r.l}
                </Text>
                <Text style={[styles.td, styles.colNum]} numberOfLines={1}>
                  {r.t}
                </Text>
                <Text style={[styles.td, styles.colNum]} numberOfLines={1}>
                  {r.nr}
                </Text>
                <Text style={[styles.tdPts, styles.colNum]} numberOfLines={1}>
                  {r.pts}
                </Text>
                <View style={styles.colNrrWrap}>
                  <NrrCell nrrNum={r.nrrNum} />
                </View>
                {expandTeamRows ? (
                  <View style={styles.colChevron}>
                    <MaterialCommunityIcons
                      name={expanded ? "chevron-up" : "chevron-down"}
                      size={18}
                      color={Colors.textMuted}
                    />
                  </View>
                ) : null}
              </Pressable>
              {showPanel ? (
                <View style={styles.expandedPanel}>
                  <View style={styles.subTableHeaderRow}>
                    <View style={styles.subHeadCellOpp}>
                      <Text style={styles.subTh} numberOfLines={1}>
                        Opponent
                      </Text>
                    </View>
                    <View style={styles.subHeadCellDesc}>
                      <Text style={styles.subTh} numberOfLines={1}>
                        Description
                      </Text>
                    </View>
                    <View style={styles.subHeadCellDate}>
                      <Text style={styles.subTh} numberOfLines={1}>
                        Date
                      </Text>
                    </View>
                    <View style={styles.subHeadCellRes}>
                      <Text style={styles.subTh} numberOfLines={1}>
                        Results
                      </Text>
                    </View>
                  </View>
                  {expandedLoading ? (
                    <View style={styles.expandedLoading}>
                      <ActivityIndicator color={Colors.primary} />
                    </View>
                  ) : expandedMatchRows.length === 0 ? (
                    <Text style={styles.expandedEmpty}>No matches for this team.</Text>
                  ) : (
                    <>
                      {console.log(`[PointsTableCard] Rendering expanded panel for team ${r.code}:`, {
                        matchCount: expandedMatchRows.length,
                        matches: expandedMatchRows.map(match => ({
                          opponent: match.opponentLabel,
                          desc: match.desc,
                          date: match.date,
                          result: match.result,
                          upcoming: match.upcoming
                        }))
                      })}
                      {expandedMatchRows.map((mr, mi) => {
                        console.log(`[PointsTableCard] Rendering match ${mi + 1}/${expandedMatchRows.length}:`, {
                          key: mr.key,
                          opponent: mr.opponentLabel,
                          description: mr.desc,
                          date: mr.date,
                          result: mr.result,
                          isUpcoming: mr.upcoming
                        });
                        
                        return (
                          <View
                            key={`${mr.key}-${mi}`}
                            style={[
                              styles.subRow,
                              mi < expandedMatchRows.length - 1 && styles.subRowBorder,
                            ]}
                          >
                            <View style={styles.subCellOpp}>
                              <Text
                                style={styles.subTeamCode}
                                numberOfLines={1}
                                ellipsizeMode="tail"
                              >
                                {mr.opponentLabel}
                              </Text>
                            </View>
                            <View style={styles.subCellDesc}>
                              <Text
                                style={styles.subTdMuted}
                                numberOfLines={1}
                                ellipsizeMode="tail"
                              >
                                {mr.desc}
                              </Text>
                            </View>
                            <View style={styles.subCellDate}>
                              <Text style={styles.subTdDateText} numberOfLines={2}>
                                {mr.date}
                              </Text>
                            </View>
                            <View style={styles.subCellRes}>
                              <Text
                                style={[
                                  styles.subTdResult,
                                  mr.upcoming && styles.subTdResultUpcoming,
                                ]}
                              >
                                {mr.result}
                              </Text>
                            </View>
                          </View>
                        );
                      })}
                    </>
                  )}
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

export default function TournamentPointsTable({
  payload,
  isLoading,
  isError,
  emptyIllustrationSource,
  emptyMessage = "No standings yet.",
  unavailableMessage = "Standings unavailable.",
  onRetry,
  tournamentKey,
  expandTeamRows = true,
}: Props) {
  const sections = useMemo(
    () => dedupeAndMergePointsSections(parsePointsTablePayload(payload)),
    [payload],
  );

  const [expandedTeamKey, setExpandedTeamKey] = useState<string | null>(null);

  const enableExpand = expandTeamRows;

  const { data: teamMatchesData, isFetching: expandedLoading } =
    useGetAllMatchByTeamKeyQuery(expandedTeamKey ?? "", {
      skip: !enableExpand || !expandedTeamKey,
    });

  const expandedMatchRows = useMemo(
    () =>
      expandedTeamKey
        ? buildMatchRowsForTeam(teamMatchesData, expandedTeamKey, tournamentKey)
        : [],
    [teamMatchesData, expandedTeamKey, tournamentKey],
  );

  const toggleTeam = useCallback((key: string) => {
    setExpandedTeamKey((prev) => (prev === key ? null : key));
  }, []);

  if (isLoading && !payload) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>{unavailableMessage}</Text>
        {onRetry ? (
          <Pressable style={styles.retryBtn} onPress={() => onRetry()}>
            <Text style={styles.retryTxt}>Retry</Text>
          </Pressable>
        ) : null}
      </View>
    );
  }

  const hasRows = sections.some((s) => s.rows.length > 0);
  if (!hasRows) {
    return (
      <View style={styles.center}>
        {emptyIllustrationSource ? (
          <Image
            source={emptyIllustrationSource}
            style={styles.emptyIllustration}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
        ) : null}
        <Text style={styles.muted}>{emptyMessage}</Text>
      </View>
    );
  }

 

  return (
    <View style={styles.wrap}>
      {sections.map((sec, si) =>
        sec.rows.length === 0 ? null : (
          <View key={`${sec.title}-${si}`} style={styles.sectionBlock}>
            {sec.title ? (
              <Text style={styles.sectionTitle}>{sec?.title}</Text>
            ) : null}
            <PointsTableCard
              rows={sec.rows}
              expandTeamRows={enableExpand}
              expandedTeamKey={expandedTeamKey}
              onToggleTeam={toggleTeam}
              expandedMatchRows={expandedMatchRows}
              expandedLoading={expandedLoading}
            />
            <Text style={styles.disclaimer}>
              Standings are provided for informational use only. Team labels are
              shown as city/location references; this app is independent and is
              not affiliated with any league, franchise, or governing body.
            </Text>
          </View>
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  sectionBlock: { gap: 10 },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: Colors.text,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  tableBlock: {
    width: "100%",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: HEADER_BG,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: HEADER_BORDER,
  },
  th: {
    fontSize: 11,
    fontWeight: "700",
    color: HEADER_TEXT,
  },
  colTeams: {
    flex: TEAM_COL_FLEX,
    minWidth: 0,
    textAlign: "left",
    paddingLeft: 4,
  },
  colNum: {
    flex: NUM_COL_FLEX,
    textAlign: "center",
  },
  colNrr: {
    flex: NRR_COL_FLEX,
    textAlign: "right",
    paddingRight: 2,
  },
  bodyRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 11,
    paddingHorizontal: 6,
    backgroundColor: Colors.white,
  },
  colTeamsRow: {
    flex: TEAM_COL_FLEX,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingLeft: 4,
  },
  teamFlagWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#F1F5F9",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#CBD5E1",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    overflow: "hidden",
  },
  teamFlag: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  teamCode: {
    flex: 1,
    flexShrink: 1,
    fontSize: 12,
    fontWeight: "600",
    color: Colors.text,
  },
  disclaimer: {
    marginTop: 8,
    paddingHorizontal: 4,
    fontSize: 11,
    lineHeight: 16,
    color: Colors.textMuted,
  },
  td: {
    fontSize: 13,
    color: Colors.text,
    textAlign: "center",
  },
  tdPts: {
    fontSize: 13,
    fontWeight: "800",
    color: Colors.text,
    textAlign: "center",
  },
  tdNrr: {
    fontSize: 12,
    fontWeight: "600",
    textAlign: "right",
  },
  colNrrWrap: {
    flex: NRR_COL_FLEX,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  rowCluster: {
    backgroundColor: Colors.white,
  },
  clusterBorderBottom: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  colChevronHead: {
    width: CHEVRON_COL_W,
  },
  colChevron: {
    width: CHEVRON_COL_W,
    alignItems: "center",
    justifyContent: "center",
  },
  expandedPanel: {
    paddingHorizontal: 0,
    paddingBottom: 8,
    backgroundColor: Colors.white,
  },
  subTableHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 8,
    backgroundColor: SUBTABLE_HEADER_BG,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#e2e8f0",
  },
  subHeadCellOpp: {
    width: 92,
    flexShrink: 0,
    paddingRight: 8,
    justifyContent: "center",
  },
  subHeadCellDesc: {
    width: 72,
    flexShrink: 0,
    paddingRight: 8,
    paddingLeft: 0,
    justifyContent: "center",
  },
  subHeadCellDate: {
    width: 58,
    flexShrink: 0,
    paddingRight: 8,
    justifyContent: "center",
  },
  subHeadCellRes: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
  },
  subTh: {
    fontSize: 11,
    fontWeight: "700",
    color: Colors.text,
  },
  subRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: 11,
    paddingHorizontal: 8,
  },
  subRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#f1f5f9",
  },
  subCellOpp: {
    width: 92,
    flexShrink: 0,
    paddingRight: 8,
  },
  subCellDesc: {
    width: 72,
    flexShrink: 0,
    paddingRight: 8,
    paddingLeft: 0,
  },
  subCellDate: {
    width: 58,
    flexShrink: 0,
    paddingRight: 8,
  },
  subCellRes: {
    flex: 1,
    minWidth: 0,
  },
  subTeamCode: {
    fontSize: 13,
    fontWeight: "800",
    color: Colors.text,
    letterSpacing: 0.2,
  },
  subTdMuted: {
    fontSize: 11,
    color: Colors.textMuted,
    minWidth: 0,
  },
  subTdDateText: {
    fontSize: 12,
    color: Colors.textMuted,
    lineHeight: 16,
    minWidth: 0,
  },
  subTdResult: {
    fontSize: 12,
    fontWeight: "500",
    color: RESULT_ACCENT,
    lineHeight: 18,
    alignSelf: "stretch",
  },
  subTdResultUpcoming: {
    fontWeight: "700",
  },
  expandedLoading: {
    paddingVertical: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  expandedEmpty: {
    paddingVertical: 12,
    paddingHorizontal: 8,
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: "center",
  },
  center: {
    paddingVertical: 40,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  emptyIllustration: {
    width: 132,
    height: 132,
  },
  muted: { fontSize: 15, color: Colors.textMuted, textAlign: "center" },
  retryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Colors.chipInactiveBg,
  },
  retryTxt: { fontSize: 14, fontWeight: "700", color: Colors.primary },
});
