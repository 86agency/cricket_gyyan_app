// mapMixedMatchToLiveMatch.ts

import type { LiveMatch } from "./components/LiveMatchCard";
import {
  formatMatchDateShortIST,
  formatMatchGroupDateLabelIST,
  formatMatchTimeIST,
  toEpochMs,
} from "../../../utils/matchTimeIst";

// ============================================
// UTILITY FUNCTIONS
// ============================================

function getMatchSortMs(match: Record<string, unknown>): number {
  const raw =
    match?.start_at ??
    match?.date ??
    match?.match_date ??
    match?.day_time;
  return toEpochMs(raw) ?? 0;
}

function formatGroupDateLabel(match: Record<string, unknown>): string {
  const raw =
    match?.start_at ??
    match?.date ??
    match?.match_date ??
    match?.day_time;
  const ms = toEpochMs(raw);
  if (ms == null) return "SCHEDULED";
  if (Number.isNaN(new Date(ms).getTime())) return "SCHEDULED";
  try {
    return formatMatchGroupDateLabelIST(ms);
  } catch {
    return "SCHEDULED";
  }
}

function formatShortScheduleDate(match: Record<string, unknown>): string {
  const raw =
    match?.start_at ??
    match?.date ??
    match?.match_date ??
    match?.day_time;
  const ms = toEpochMs(raw);
  if (ms == null) return "";
  if (Number.isNaN(new Date(ms).getTime())) return "";
  try {
    return formatMatchDateShortIST(ms);
  } catch {
    return "";
  }
}

function formatStartTime(match: Record<string, unknown>): string {
  const raw =
    match?.start_at ?? match?.date ?? match?.match_date ?? match?.day_time;
  const ms = toEpochMs(raw);
  if (ms != null && !Number.isNaN(new Date(ms).getTime())) {
    try {
      return formatMatchTimeIST(ms);
    } catch {
      /* fall through to string time */
    }
  }
  const t = match?.time ?? match?.start_time ?? match?.start_time_display;
  if (t != null && String(t).trim()) return String(t).trim();
  return "";
}

function strPrimitive(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") {
    return String(value).trim();
  }
  return "";
}

function teamLabelFromTossValue(
  value: unknown,
  teamAName: string,
  teamBName: string,
  team1Key: string,
  team2Key: string,
): string {
  const fromObject =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  const raw = fromObject
    ? strPrimitive(
        fromObject.name ??
          fromObject.code ??
          fromObject.short_name ??
          fromObject.alternate_code ??
          fromObject.key ??
          fromObject.team_key ??
          fromObject["0"],
      )
    : strPrimitive(value);
  if (!raw) return "";

  const norm = raw.toLowerCase();
  if (norm === "a" || norm === "team_a" || norm === "team1" || norm === "team_1") {
    return teamAName;
  }
  if (norm === "b" || norm === "team_b" || norm === "team2" || norm === "team_2") {
    return teamBName;
  }

  const team1Norm = team1Key.toLowerCase();
  const team2Norm = team2Key.toLowerCase();
  if (team1Norm && norm === team1Norm) return teamAName;
  if (team2Norm && norm === team2Norm) return teamBName;

  return raw;
}

function formatTossDecision(value: unknown): string {
  const decision = strPrimitive(value);
  if (!decision) return "";
  const d = decision.toLowerCase();
  if (d === "bat" || d === "batting") return "bat";
  if (d === "field" || d === "bowl" || d === "bowling") return "field";
  return decision;
}

function formatTossLineForMatch(
  match: Record<string, unknown>,
  teamAName: string,
  teamBName: string,
  team1Key: string,
  team2Key: string,
): string | undefined {
  const toss = match.toss;
  if (typeof toss === "string" && toss.trim()) {
    return toss.trim();
  }

  const tossObj =
    toss && typeof toss === "object" && !Array.isArray(toss)
      ? (toss as Record<string, unknown>)
      : null;
  const directText = strPrimitive(
    tossObj?.text ??
      tossObj?.msg ??
      tossObj?.message ??
      match.toss_text ??
      match.toss_str,
  );
  if (directText) return directText;

  const winnerRaw =
    tossObj?.winner ??
    tossObj?.toss_winner ??
    tossObj?.won_by ??
    tossObj?.winner_team ??
    tossObj?.team ??
    match.toss_winner ??
    match.toss_won_by ??
    match.toss_winner_name ??
    match.toss_winner_team ??
    match.toss_winner_team_key ??
    match.toss_won_by_team;

  const winner = teamLabelFromTossValue(
    winnerRaw,
    teamAName,
    teamBName,
    team1Key,
    team2Key,
  );
  if (!winner) return undefined;

  const decision = formatTossDecision(
    tossObj?.elected ??
      tossObj?.decision ??
      tossObj?.toss_decision ??
      match.toss_decision ??
      match.toss_elected ??
      match.elected,
  );

  if (!decision) return `${winner} won the toss`;
  return `${winner} won the toss and elected to ${decision}`;
}

const EMPTY_SCORE = "-";

function normTeamId(s: string): string {
  return String(s).trim().toLowerCase();
}

function buildScoreLookup(scoreList: unknown[]): Map<string, string> {
  const m = new Map<string, string>();
  for (const item of scoreList) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const id = normTeamId(String(row.team ?? row.team_key ?? ""));
    if (!id) continue;
    m.set(id, String(row.score ?? row.score_str ?? EMPTY_SCORE));
  }
  return m;
}

function scoreForSide(
  lookup: Map<string, string>,
  keyRaw: string,
  codeRaw: string,
): string {
  const k = normTeamId(keyRaw);
  const c = normTeamId(codeRaw);
  if (k && lookup.has(k)) return lookup.get(k)!;
  if (c && lookup.has(c)) return lookup.get(c)!;
  return EMPTY_SCORE;
}

function fixRunsGrammarInResult(msg: string): string {
  return msg.replace(/\b1\s+runs\b/gi, "1 run");
}

export function extractTeamFlagUri(t: unknown): string | undefined {
  if (!t || typeof t !== "object") return undefined;
  const o = t as Record<string, unknown>;
  const candidates = [
    o.flag_image,
    o.flagImage,
    o.flag_img,
    o.flag_url,
    o.team_flag,
    o.team_flag_image,
    o.logo_url,
    o.logo,
    o.team_logo,
    o.image_url,
    o.thumbnail,
    o.flag,
    o.jersey_logo,
  ];
  for (const v of candidates) {
    const s = v != null ? String(v).trim() : "";
    if (s) return s;
  }
  const country = o.country;
  if (country && typeof country === "object" && !Array.isArray(country)) {
    const co = country as Record<string, unknown>;
    const cf = co.flag_image ?? co.flag ?? co.logo;
    const cs = cf != null ? String(cf).trim() : "";
    if (cs) return cs;
  }
  return undefined;
}

function flagFromMatchRoot(
  match: Record<string, unknown>,
  side: 1 | 2,
): string | undefined {
  const n = String(side);
  const homeAway =
    side === 1
      ? [
          "home_team_flag_image",
          "home_team_flag",
          "home_flag_image",
          "home_logo",
          "home_team_logo",
        ]
      : [
          "away_team_flag_image",
          "away_team_flag",
          "away_flag_image",
          "away_logo",
          "away_team_logo",
        ];
  const keys = [
    `team_${n}_flag_image`,
    `team_${n}_flag`,
    `team_${n}_logo`,
    `team${n}_flag_image`,
    `team${n}_flag`,
    `team${n}_logo`,
    ...homeAway,
  ];
  for (const k of keys) {
    const v = match[k];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return undefined;
}

function flagFromTeamsList(
  match: Record<string, unknown>,
  team1KeyNorm: string,
  team2KeyNorm: string,
  side: "a" | "b",
): string | undefined {
  const raw = Array.isArray(match.teams)
    ? match.teams
    : Array.isArray(match.team_list)
      ? match.team_list
      : Array.isArray(match.participants)
        ? match.participants
        : null;
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  const wantKey = side === "a" ? team1KeyNorm : team2KeyNorm;
  if (wantKey) {
    for (const row of raw) {
      if (!row || typeof row !== "object") continue;
      const o = row as Record<string, unknown>;
      const k = normTeamId(String(o.key ?? o.team_key ?? o._id ?? o.id ?? ""));
      if (k === wantKey) {
        const uri = extractTeamFlagUri(o);
        if (uri) return uri;
      }
    }
  }
  const idx = side === "a" ? 0 : 1;
  if (raw[idx]) return extractTeamFlagUri(raw[idx]);
  return undefined;
}

// ============================================
// HELPER: EXTRACT PLAY DATA
// ============================================

function extractPlayData(playData: Record<string, unknown> | undefined) {
  if (!playData) return undefined;

  return {
    innings: playData.innings as Record<string, unknown> | undefined,
    innings_order: playData.innings_order as string[] | undefined,
    first_batting: playData.first_batting as string | undefined,
    day_number: playData.day_number as number | undefined,
    overs_per_innings: playData.overs_per_innings as number | null | undefined,
    target: playData.target as unknown,
    reduced_overs: playData.reduced_overs as unknown,
    live: playData.live as Record<string, unknown> | undefined,
    result: playData.result as Record<string, unknown> | undefined,
    current_innings: (playData.innings as Record<string, unknown>)?.[
      (playData.innings_order as string[])?.[0] ?? ""
    ] as Record<string, unknown> | undefined,
    is_match_live: playData?.live !== undefined && Object.keys(playData.live || {}).length > 0,
  };
}

// ============================================
// MAIN MAPPING FUNCTION
// ============================================

export function mapMixedMatchToLiveMatch(
  match: Record<string, unknown>,
  index: number,
): LiveMatch {
  const scoreList = Array.isArray(match?.score) ? match.score : [];
  const playData = match?.play as Record<string, unknown> | undefined;

  const normalizedId =
    String(
      match?.key ??
        match?._id ??
        match?.id ??
        `${(match?.team_1 as Record<string, unknown>)?.code ?? "team1"}-${(match?.team_2 as Record<string, unknown>)?.code ?? "team2"}-${index}`,
    ) || String(index);

  const matchInfo =
    (match?.sub_title as string) ||
    (match?.short_name as string) ||
    (match?.title as string) ||
    "Match";

  const teamAName =
    (match?.team1 as Record<string, unknown>)?.code ??
    (match?.team_1 as Record<string, unknown>)?.code ??
    (match?.team_1 as Record<string, unknown>)?.alternate_code ??
    (match?.team_1 as Record<string, unknown>)?.short_name ??
    (match?.team_1 as Record<string, unknown>)?.name ??
    "Team A";
  const teamBName =
    (match?.team2 as Record<string, unknown>)?.code ??
    (match?.team_2 as Record<string, unknown>)?.code ??
    (match?.team_2 as Record<string, unknown>)?.alternate_code ??
    (match?.team_2 as Record<string, unknown>)?.short_name ??
    (match?.team_2 as Record<string, unknown>)?.name ??
    "Team B";

  const team1Key = String(
    (match?.team_1 as Record<string, unknown>)?.key ??
      (match?.team1 as Record<string, unknown>)?.key ??
      match?.team_1_key ??
      "",
  );
  const team2Key = String(
    (match?.team_2 as Record<string, unknown>)?.key ??
      (match?.team2 as Record<string, unknown>)?.key ??
      match?.team_2_key ??
      "",
  );
  const tossLine = formatTossLineForMatch(
    match,
    String(teamAName),
    String(teamBName),
    team1Key,
    team2Key,
  );

  const scoreLookup = buildScoreLookup(scoreList);
  const hasKeyedScores = scoreLookup.size > 0;
  let teamOneScoreRaw: string;
  let teamTwoScoreRaw: string;
  if (hasKeyedScores) {
    teamOneScoreRaw = scoreForSide(scoreLookup, team1Key, String(teamAName));
    teamTwoScoreRaw = scoreForSide(scoreLookup, team2Key, String(teamBName));
  } else if (scoreList.length >= 2) {
    teamOneScoreRaw = String(
      (scoreList[0] as Record<string, unknown>)?.score ?? EMPTY_SCORE,
    );
    teamTwoScoreRaw = String(
      (scoreList[1] as Record<string, unknown>)?.score ?? EMPTY_SCORE,
    );
  } else {
    teamOneScoreRaw = EMPTY_SCORE;
    teamTwoScoreRaw = EMPTY_SCORE;
  }

  const scoreEntries = scoreList.map((s: unknown) => {
    const e = s as Record<string, unknown>;
    return {
      team: String(e?.team ?? e?.team_key ?? ""),
      score: String(e?.score ?? e?.score_str ?? "—"),
    };
  });

  const venue =
    String(
      (match?.venue as Record<string, unknown>)?.name ??
        match?.venue_name ??
        match?.venue ??
        "",
    ).trim() || undefined;

  const cardSubtitle =
    String(
      match?.card_subtitle ??
        match?.match_subtitle ??
        match?.sub_title ??
        matchInfo,
    ).trim() || matchInfo;

  const isLive =
    match?.status === "started" ||
    match?.play_status === "in_play" ||
    match?.status === "live";

  const apiStatus =
    match?.status != null && match?.status !== ""
      ? String(match.status)
      : undefined;

      const playStatus =
  match?.play_status != null && match?.play_status !== ""
    ? String(match.play_status)
    : undefined;

  const noteRaw = match?.note;
  const note =
    noteRaw != null && String(noteRaw).trim() !== ""
      ? String(noteRaw).trim()
      : undefined;

  const statusLower = String(match?.status ?? "").toLowerCase();
  const playStatusLower = String(match?.play_status ?? "").toLowerCase();
  const isFinished =
    statusLower === "completed" ||
    statusLower === "complete" ||
    playStatusLower === "result" ||
    playStatusLower === "completed";

  const formatRaw =
    match?.format ??
    match?.match_format ??
    match?.game_format ??
    match?.type ??
    (match?.series as Record<string, unknown> | undefined)?.format ??
    (match?.tournament as Record<string, unknown> | undefined)?.format;
  const matchFormat =
    formatRaw != null && String(formatRaw).trim() !== ""
      ? String(formatRaw).trim()
      : undefined;
  const resultBlock = match?.result as Record<string, unknown> | undefined;
  const resultMsgRaw = resultBlock?.msg;
  const resultMsg =
    isFinished &&
    resultMsgRaw != null &&
    String(resultMsgRaw).trim() !== ""
      ? fixRunsGrammarInResult(String(resultMsgRaw).trim())
      : undefined;

  const seriesName = String(
    (match?.series as Record<string, unknown>)?.name ??
      match?.series_name ??
      match?.tournament_name ??
      "",
  );
  const tournamentObj =
    match?.tournament != null && typeof match.tournament === "object"
      ? (match.tournament as Record<string, unknown>)
      : null;
  const associationKeyNorm = String(
    tournamentObj?.association_key ?? "",
  ).toLowerCase();
  const isInternationalMatch =
    associationKeyNorm.includes("__icc__") ||
    (associationKeyNorm.includes("icc") && !associationKeyNorm.includes("bcci"));

  const tournamentNameStr = String(tournamentObj?.name ?? "");
  const labelBlob =
    `${matchInfo} ${cardSubtitle} ${seriesName} ${tournamentNameStr}`.toLowerCase();
  const tournamentGender = String(tournamentObj?.gender ?? "").toLowerCase();
  const genderRaw = String(
    match?.gender ?? match?.match_gender ?? match?.category ?? "",
  ).toLowerCase();
  const isWomenMatch =
    tournamentGender === "female" ||
    tournamentGender.includes("women") ||
    genderRaw === "female" ||
    genderRaw.includes("women") ||
    /\bwomen|wbb|ww\b|women'?s|\b-?w\b\s*vs|w vs/i.test(labelBlob) ||
    /-w$/i.test(String(teamAName)) ||
    /-w$/i.test(String(teamBName));

  const team1Blob = match?.team1 ?? match?.team_1;
  const team2Blob = match?.team2 ?? match?.team_2;
  const k1n = normTeamId(team1Key);
  const k2n = normTeamId(team2Key);
  const row = match as Record<string, unknown>;
  const teamAFlag =
    extractTeamFlagUri(team1Blob) ??
    flagFromMatchRoot(row, 1) ??
    flagFromTeamsList(row, k1n, k2n, "a");
  const teamBFlag =
    extractTeamFlagUri(team2Blob) ??
    flagFromMatchRoot(row, 2) ??
    flagFromTeamsList(row, k1n, k2n, "b");

  const teamCodeFromBlob = (blob: unknown, nameLabel: string): string => {
    if (blob && typeof blob === "object") {
      const o = blob as Record<string, unknown>;
      const countryRaw = o.country;
      let countryStr = "";
      if (typeof countryRaw === "string") {
        countryStr = countryRaw.trim();
      } else if (
        countryRaw &&
        typeof countryRaw === "object" &&
        !Array.isArray(countryRaw)
      ) {
        const co = countryRaw as Record<string, unknown>;
        countryStr = String(co.code ?? co.name ?? co.short_name ?? "").trim();
      }
      const c = String(
        o.code ?? o.alternate_code ?? o.short_name ?? countryStr ?? "",
      ).trim();
      if (c) return c;
    }
    return String(nameLabel).trim();
  };
  const teamACodeStr = teamCodeFromBlob(team1Blob, String(teamAName));
  const teamBCodeStr = teamCodeFromBlob(team2Blob, String(teamBName));

  const weatherRaw = match?.weather;
  const weather =
    weatherRaw != null && String(weatherRaw).trim() !== ""
      ? String(weatherRaw).trim()
      : undefined;

  const umpiresRaw = match?.umpires;
  const umpires =
    umpiresRaw != null &&
    typeof umpiresRaw === "object" &&
    !Array.isArray(umpiresRaw)
      ? (umpiresRaw as Record<string, unknown>)
      : undefined;

  // Extract play data with additional computed properties
  const enrichedPlayData = extractPlayData(playData);
  

  return {
    id: normalizedId,
    live: Boolean(isLive),
    matchInfo,
    cardSubtitle,
    venue,
    startTimeLabel: formatStartTime(match) || undefined,
    groupDateLabel: formatGroupDateLabel(match),
    groupDateSortMs: getMatchSortMs(match),
    apiStatus,
    playStatus,
    scheduleDateLabel: formatShortScheduleDate(match) || undefined,
    note,
    ...(tossLine ? { tossLine } : {}),
    resultMsg,
    isWomenMatch,
    isInternationalMatch,
    teamA: {
      name: String(teamAName),
      short: String(teamAName),
      score: String(teamOneScoreRaw),
      code: teamACodeStr || "IN",
      ...(teamAFlag ? { flagImage: teamAFlag } : {}),
    },
    teamB: {
      name: String(teamBName),
      short: String(teamBName),
      score: String(teamTwoScoreRaw),
      code: teamBCodeStr || "PK",
      ...(teamBFlag ? { flagImage: teamBFlag } : {}),
    },
    status: String(match?.note ?? match?.status ?? "—"),
    team1Key: team1Key || undefined,
    team2Key: team2Key || undefined,
    scoreEntries: scoreEntries.length ? scoreEntries : undefined,
    ...(weather ? { weather } : {}),
    ...(umpires ? { umpires } : {}),
    matchFinished: Boolean(isFinished),
    ...(matchFormat ? { matchFormat } : {}),
    play: enrichedPlayData,
  };
}