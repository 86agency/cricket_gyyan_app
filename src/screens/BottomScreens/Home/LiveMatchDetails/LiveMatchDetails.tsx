import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  ListRenderItem,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import LottieView from "lottie-react-native";
import { useSelector } from "react-redux";
import { Colors } from "../../../../Theme/colors";
import type { LiveMatch } from "../components/LiveMatchCard";
import { TeamFlagImage } from "../components/TeamFlagImage";
import {
  useGetMatchDataByIdQuery,
  useGetTeamPlayersQuery,
  useGetTournamentsPointsTableDataQuery,
} from "../../../../redux/match/matchApi";
import TournamentPointsTable, {
  tournamentKeyFromMatchDetail,
} from "../../../../Commoncomponent/TournamentPointsTable";
import type { RootState } from "../../../../redux/store/store";
import type {
  BallByBallData,
  CurrentScoreCardData,
  InningsType,
} from "../../../../utils/types";
import { useSyncMatchData } from "../../../../hooks/useSyncMatchData";
import {
  activeBattingPairForLiveTab,
  activeBowlingPairForLiveTab,
  ballByBallToCommentaryItems,
  buildRecentBallCircles,
  commentaryInningsChips,
  CommentaryItem,
  defaultCommentaryInningsSlotSmart,
  CommentaryType,
  computeCurrentOverSummaryUnified,
  computeTeamDisplayScores,
  filterBallRowsByCommentaryInningsSlot,
  ballRowTouchesCommentaryInningsSlot,
  fallOfWicketsFromInningsBlob,
  inningLetterForInningsBlob,
  applySquadLineupBuckets,
  buildSquadSections,
  enrichSquadFromScorecard,
  extractBallArray,
  extractPlayingXiKeysForTeam,
  extractReplacementKeysForTeam,
  getLatestCommentaryItem,
  inningsTeamKey,
  mergeBallByBallSocketData,
  reassignInningsByOversProgression,
  liveCurrentBattingSummaryLine,
  normalizeSquadPlayers,
  pickInningsForCrr,
  pickInningsScoreStrForDisplayTeam,
  sortCommentaryNewestFirst,
  SquadPlayerItem,
  stripHtmlForCommentary,
  commentaryTypeToShortLabel,
  displayPlayerNameForLive,
} from "./matchMappers";
import { LiveTabAboveCommentary } from "./LiveTabAboveCommentary";
import { LiveTabPanel } from "./LiveTabPanel";
import { formatTossLine, tossWinnerNameFromScoreCard } from "./MatchDetailsInfoTab";
import {
  computeInningsRunRate,
  formatExtrasLine,
} from "./scoreboard/scorecardData";
import RecentBallsStrip from "./RecentBallsStrip";
import { ScoreBoardAllComponents } from "./scoreboard/ScoreBoardAllComponents";
import { useMatchLiveSubscription } from "./useMatchLiveSubscription";
import MatchStatsSection from "./MatchStatsSection";
import { MatchDetailsInfoTab } from "./MatchDetailsInfoTab";
import { isMatchNotYetPlayed } from "../components/matchCardSchedule";
import {
  formatMatchDateShortIST,
  formatMatchTimeIST,
  isSameCalendarDayInIST,
  toEpochMs,
} from "../../../../utils/matchTimeIst";

type DetailsTab =
  | "scorecard"
  | "commentary"
  | "info"
  | "overInfo"
  | "stats"
  | "squads"
  | "pointsTable"
  | "over";

const DETAIL_TABS: { id: DetailsTab; label: string }[] = [
  { id: "over", label: "Live" },
  { id: "commentary", label: "Commentary" },
  { id: "scorecard", label: "Scorecard" },
  { id: "info", label: "Info" },
  { id: "overInfo", label: "Over" },
  { id: "stats", label: "Graphs" },
  { id: "squads", label: "Squads" },
  { id: "pointsTable", label: "Points Table" }
];

function formatHMSFromMs(remMs: number): string {
  const total = Math.max(0, Math.floor(remMs / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

/** e.g. `165/2 in 16.1` → core + overs for live header rows. */
function splitInningsHeaderScore(line: string): { core: string; overs: string } {
  const s = line.trim();
  const m = s.match(/^(.+?)\s+in\s+([\d.]+)\s*$/i);
  if (m) return { core: m[1].trim(), overs: m[2].trim() };
  return { core: s, overs: "" };
}

function numberFromInningsField(inn: InningsType | undefined, ...keys: string[]): number {
  if (!inn || typeof inn !== "object") return Number.NaN;
  const root = inn as Record<string, unknown>;
  const nested =
    root.score && typeof root.score === "object" && !Array.isArray(root.score)
      ? (root.score as Record<string, unknown>)
      : null;
  for (const key of keys) {
    const raw = root[key] ?? nested?.[key];
    if (raw == null || raw === "") continue;
    const n = Number(raw);
    if (Number.isFinite(n)) return n;
  }
  return Number.NaN;
}

function inningsLegalBalls(inn: InningsType | undefined): number {
  const direct = numberFromInningsField(inn, "balls", "legal_balls");
  if (Number.isFinite(direct) && direct >= 0) return Math.floor(direct);
  if (!inn || typeof inn !== "object") return 0;
  const o = inn as Record<string, unknown>;
  const oversRaw = String(o.overs ?? o.overs_str ?? o.over ?? "").trim();
  const m = oversRaw.match(/^(\d+)(?:\.(\d+))?/);
  if (!m) return 0;
  const overs = Number(m[1] ?? 0);
  const balls = Number(m[2] ?? 0);
  if (!Number.isFinite(overs) || !Number.isFinite(balls)) return 0;
  return Math.max(0, Math.floor(overs) * 6 + Math.min(5, Math.floor(balls)));
}

function requiredRunRateLine(
  scoreCard: CurrentScoreCardData | undefined,
  currentInnings: InningsType | undefined,
): string | null {
  if (!scoreCard || !currentInnings) return null;
  const currentLetter = inningLetterForInningsBlob(scoreCard, currentInnings);
  if (!currentLetter || currentLetter === scoreCard.first_batting) return null;

  const firstInnings =
    scoreCard.first_batting === "a" ? scoreCard.a : scoreCard.b;
  const currentRuns = numberFromInningsField(
    currentInnings,
    "runs",
    "total_runs",
    "score_runs",
  );
  if (!Number.isFinite(currentRuns)) return null;

  const targetRunsRaw = Number(scoreCard.target?.runs ?? 0);
  const targetRuns = targetRunsRaw > 0
    ? targetRunsRaw
    : numberFromInningsField(firstInnings, "runs", "total_runs", "score_runs") + 1;
  if (!Number.isFinite(targetRuns) || targetRuns <= 0) return null;

  const totalBallsRaw = Number(scoreCard.target?.balls ?? 0);
  const totalBalls = totalBallsRaw > 0
    ? totalBallsRaw
    : Math.max(inningsLegalBalls(firstInnings), 0);
  const usedBalls = inningsLegalBalls(currentInnings);
  const remainingBalls = totalBalls - usedBalls;
  const runsNeeded = targetRuns - currentRuns;
  if (remainingBalls <= 0 || runsNeeded <= 0) return null;
  return `RRR: ${((runsNeeded / remainingBalls) * 6).toFixed(2)}`;
}

const BAT_ANIM = require("../../../../assets/Animation/batball.json");
const EMPTY_STATE_OBJECT = require("../../../../assets/Images/OBJECT.webp");
const PITCH_IMAGE = require("../../../../assets/Images/pitch.webp");
const UPCOMING_ILLUSTRATION = require("../../../../assets/Images/upcoming.png");

function EmptyStateIllustration({
  children,
  compact,
}: {
  children: React.ReactNode;
  /** Tighter layout for commentary empty state */
  compact?: boolean;
}) {
  return (
    <View
      style={[
        styles.emptyIllustrationWrap,
        compact && styles.emptyIllustrationWrapCompact,
      ]}
    >
      <Image
        source={EMPTY_STATE_OBJECT}
        style={[
          styles.emptyObjectImage,
          compact && styles.emptyObjectImageCompact,
        ]}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
      />
      {children}
    </View>
  );
}

const ANIMATION_BY_TYPE: Record<CommentaryType, any> = {
  wicket: require("../../../../assets/Animation/Wicket.json"),
  four: require("../../../../assets/Animation/Scored4.json"),
  six: require("../../../../assets/Animation/Score6.json"),
  bat: BAT_ANIM,
  zero: require("../../../../assets/Animation/Score0.json"),
  one: require("../../../../assets/Animation/Score1.json"),
  two: require("../../../../assets/Animation/Score2.json"),
  three: require("../../../../assets/Animation/Score3.json"),
  wide: BAT_ANIM,
  noball: BAT_ANIM,
};

const FALLBACK_COMMENTARY: CommentaryItem[] = [
  {
    id: "c1",
    over: "14.6",
    bowler: "—",
    text: "Loading live commentary…",
    type: "bat",
    runSummary: "",
  },
];

export type LiveMatchDetailsInitialTab =
  | "over"
  | "scorecard"
  | "commentary"
  | "info"
  | "overInfo"
  | "stats"
  | "squads"
  | "pointsTable";

export type LiveMatchDetailsParams = {
  match: LiveMatch;
  /** When set (e.g. from home card "Table"), opens this tab instead of default commentary. */
  initialTab?: LiveMatchDetailsInitialTab;
};

function fixResultRunsGrammar(msg: string): string {
  return msg.replace(/\b1\s+runs\b/gi, "1 run");
}

function matchStartEpochMsForHeader(
  m: LiveMatch,
  detail: Record<string, unknown> | null,
): number | null {
  const g = m.groupDateSortMs;
  if (typeof g === "number" && g > 0) return g;
  const raw =
    detail?.start_at ??
    detail?.date ??
    detail?.match_date ??
    detail?.day_time;
  return toEpochMs(raw);
}

function outcomeBadgeColors(t: CommentaryType): { bg: string; fg: string } {
  switch (t) {
    case "zero":
      return { bg: "#E5E7EB", fg: "#4B5563" };
    case "one":
    case "two":
    case "three":
      return { bg: "#374151", fg: "#FFFFFF" };
    case "four":
      return { bg: "#2563EB", fg: "#FFFFFF" };
    case "six":
      return { bg: "#7C3AED", fg: "#FFFFFF" };
    case "wicket":
      return { bg: "#EF4444", fg: "#FFFFFF" };
    case "wide":
      return { bg: "#0b1b4b", fg: "#FFFFFF" };
    case "noball":
      return { bg: "#C2410C", fg: "#FFFFFF" };
    default:
      return { bg: "#94A3B8", fg: "#FFFFFF" };
  }
}

function splitCommentaryHeadBody(item: CommentaryItem): {
  headline: string;
  body: string;
} {
  const full = stripHtmlForCommentary(item.text);
  const lines = full
    .split(/\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const headFromBowler = stripHtmlForCommentary(item.bowler);
  if (headFromBowler) {
    return {
      headline: headFromBowler,
      body: lines.slice(1).join("\n\n"),
    };
  }
  return {
    headline: lines[0] ?? "",
    body: lines.slice(1).join("\n\n"),
  };
}

type OverTimelineBall = {
  id: string;
  label: string;
  type: CommentaryType;
  ballNo: number;
};

type OverTimelineRow = {
  id: string;
  overNo: number;
  overLabel: string;
  summary: string;
  runs: number;
  balls: OverTimelineBall[];
};

function runsFromCommentaryTypeForOver(t: CommentaryType): number {
  switch (t) {
    case "one":
    case "wide":
    case "noball":
      return 1;
    case "two":
      return 2;
    case "three":
      return 3;
    case "four":
      return 4;
    case "six":
      return 6;
    case "zero":
    case "wicket":
    case "bat":
    default:
      return 0;
  }
}

function overBallChipColors(t: CommentaryType): { bg: string; fg: string } {
  switch (t) {
    case "four":
    case "six":
      return { bg: "#2f80ed", fg: "#FFFFFF" };
    case "wicket":
      return { bg: "#ef4444", fg: "#FFFFFF" };
    case "wide":
      return { bg: "#1e3a8a", fg: "#FFFFFF" };
    case "noball":
      return { bg: "#f59e0b", fg: "#111827" };
    default:
      return { bg: "#e5e7eb", fg: "#111827" };
  }
}

/** API often repeats run outcome after the first line (light “body”) — drop when it matches the headline tail. */
function normalizeCommentaryOutcomePhrase(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[.!?…,;:]+$/g, "")
    .replace(/\s+/g, " ")
    .replace(/\bno runs\b/g, "no run")
    .replace(/\bruns\b/g, "run")
    .trim();
}

function commentaryPhraseAtHeadlineEnd(
  headline: string,
  phrase: string,
): boolean {
  const p = normalizeCommentaryOutcomePhrase(phrase);
  if (!p || p.length < 2) return false;

  let h = normalizeCommentaryOutcomePhrase(headline);
  while (/[.!?…,;:]+$/.test(h)) {
    h = h.replace(/[.!?…,;:]+$/g, "").trim();
  }
  if (h.endsWith(p)) return true;

  const idx = headline.lastIndexOf(".");
  if (idx >= 0) {
    const tail = normalizeCommentaryOutcomePhrase(headline.slice(idx + 1));
    if (tail === p) return true;
  }
  return false;
}

function shouldDropCommentaryBody(headline: string, body: string): boolean {
  const b = body.trim();
  if (!b) return true;
  if (b.length >= 4 && commentaryPhraseAtHeadlineEnd(headline, b)) {
    return true;
  }
  const h = headline.trim();
  if (/^runs?$/i.test(b) && /\d+\s*runs?\s*\.\s*\d+\s*$/i.test(h)) {
    return true;
  }
  if (/^run$/i.test(b) && /\bno\s*runs?\s*\.\s*no\s*$/i.test(h)) {
    return true;
  }
  return false;
}

function getCommentaryDisplayParts(item: CommentaryItem): {
  headline: string;
  body: string;
  showRunSummary: boolean;
} {
  const { headline, body: rawBody } = splitCommentaryHeadBody(item);
  const body = shouldDropCommentaryBody(headline, rawBody) ? "" : rawBody;
  const rs = (item.runSummary ?? "").trim();
  const showRunSummary = Boolean(
    rs && !commentaryPhraseAtHeadlineEnd(headline, rs),
  );
  return { headline, body, showRunSummary };
}

function overTimelineSummaryBeforeColon(value: string): string {
  const text = stripHtmlForCommentary(value).trim();
  if (!text) return "";
  return text.split(":")[0]?.trim() ?? "";
}

function chunkPairs<T>(items: T[]): [T, T | undefined][] {
  const out: [T, T | undefined][] = [];
  for (let i = 0; i < items.length; i += 2) {
    out.push([items[i], items[i + 1]]);
  }
  return out;
}

function squadNameInitial(name: string): string {
  const t = name.trim();
  if (!t) return "?";
  return t.charAt(0).toUpperCase();
}

function SquadPlayerCard({
  item,
  onPress,
  isCaptain,
  isKeeper,
}: {
  item: SquadPlayerItem;
  onPress?: (item: SquadPlayerItem) => void;
  isCaptain?: boolean;
  isKeeper?: boolean;
}) {
  const uri = item.imageUrl?.trim();
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [uri]);

  const showRemote = Boolean(uri) && !imageFailed;
  const playerKey = (item.playerKey ?? item.id ?? "").toString().trim();
  const canOpen = Boolean(onPress && playerKey);

  return (
    <Pressable
      style={({ pressed }) => [
        styles.squadCard,
        canOpen && pressed && styles.squadCardPressed,
      ]}
      onPress={canOpen ? () => onPress!(item) : undefined}
      disabled={!canOpen}
      android_ripple={canOpen ? { color: "rgba(0,0,0,0.06)" } : undefined}
    >
      {(isCaptain || isKeeper) ? (
        <View style={styles.squadCornerBadges} pointerEvents="none">
          {isCaptain ? (
            <View style={styles.squadCornerBadge}>
              <Text style={styles.squadCornerBadgeTxt}>CP</Text>
            </View>
          ) : null}
          {isKeeper ? (
            <View style={styles.squadCornerBadge}>
              <Text style={styles.squadCornerBadgeTxt}>WK</Text>
            </View>
          ) : null}
        </View>
      ) : null}
      <View style={styles.squadCardAvatarWrap}>
        <View style={styles.squadCardAvatarClip}>
          {showRemote ? (
            <Image
              source={{ uri: uri! }}
              style={styles.squadCardImage}
              resizeMode="cover"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <View style={styles.squadCardImagePlaceholder}>
              <Text style={styles.squadCardInitial}>
                {squadNameInitial(item.name)}
              </Text>
            </View>
          )}
        </View>
      </View>
      <Text style={styles.squadCardName} numberOfLines={2}>
        {item.name}
      </Text>
      {item.roleLabel ? (
        <Text style={styles.squadCardRole} numberOfLines={2}>
          {item.roleLabel}
        </Text>
      ) : null}
    </Pressable>
  );
}

function extractPlayerNames(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((p: Record<string, unknown>) =>
      String(
        p?.name ??
          p?.full_name ??
          p?.title ??
          p?.player_name ??
          p?.short_name ??
          "",
      ).trim(),
    )
    .filter(Boolean);
}

function strOrEmpty(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function stripWrappingQuotes(value: string): string {
  const s = value.trim();
  if (s.length >= 2) {
    const first = s.charAt(0);
    const last = s.charAt(s.length - 1);
    if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
      return s.slice(1, -1).trim();
    }
  }
  return s;
}

function looksLikePlayerKey(value: string): boolean {
  const s = stripWrappingQuotes(value);
  return (
    s.includes("__") ||
    /^[a-z0-9]+(?:_[a-z0-9]+)+$/i.test(s)
  );
}

function readablePlayerKeyFallback(value: string): string {
  const s = stripWrappingQuotes(value);
  if (!looksLikePlayerKey(s)) return s;
  const parts = s.includes("__")
    ? s.split("__").filter(Boolean).slice(2, -1)
    : s.split("_").filter(Boolean);
  const words = parts.length ? parts : [s];
  return words
    .map((word) =>
      word.length === 1
        ? word.toUpperCase()
        : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
    )
    .join(" ");
}

function formatLivePitchStatusMessage(playStatus: unknown): string {
  const raw = String(playStatus ?? "").trim();
  if (!raw) return "";
  const normalized = raw.toLowerCase();
  if (
    normalized === "in_play" ||
    normalized === "started" ||
    normalized === "live" ||
    normalized === "completed" ||
    normalized === "result" ||
    normalized === "not_started"
  ) {
    return "";
  }
  if (normalized === "innings_break") return "Innings Break";
  return raw
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function otherInfoPlayersMapFromSource(src: unknown): Record<string, unknown> | null {
  if (src == null || typeof src !== "object" || Array.isArray(src)) return null;
  const oi = (src as Record<string, unknown>).otherInfo as
    | Record<string, unknown>
    | undefined;
  const pm = oi?.players;
  if (pm && typeof pm === "object" && !Array.isArray(pm)) {
    return pm as Record<string, unknown>;
  }
  return null;
}

function mergeOtherInfoPlayersMaps(
  ...sources: unknown[]
): Record<string, unknown> | null {
  const out: Record<string, unknown> = {};
  for (const src of sources) {
    const pm = otherInfoPlayersMapFromSource(src);
    if (!pm) continue;
    Object.assign(out, pm);
  }
  return Object.keys(out).length ? out : null;
}

function resolveLivePlayerLabel(
  scoreCard: CurrentScoreCardData | undefined,
  playersMap: Record<string, unknown> | null,
  rawKey: string,
  scoreboardRaw: unknown,
): string {
  const key = stripWrappingQuotes(rawKey);
  if (!key) return "";
  const resolved = displayPlayerNameForLive(
    scoreCard,
    playersMap,
    key,
    "",
    scoreboardRaw,
  ).trim();
  if (resolved && resolved !== key) return resolved;
  return readablePlayerKeyFallback(key);
}

function readLastWicketPlayerKey(raw: unknown): string {
  if (typeof raw === "string") {
    const s = stripWrappingQuotes(raw);
    return looksLikePlayerKey(s) ? s : "";
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return "";
  const o = raw as Record<string, unknown>;
  const player = o.player as Record<string, unknown> | undefined;
  return stripWrappingQuotes(
    strOrEmpty(o.player_key) ||
      strOrEmpty(o.playerKey) ||
      strOrEmpty(o.batsman_key) ||
      strOrEmpty(o.batter_key) ||
      strOrEmpty(o.batsman) ||
      strOrEmpty(o.batter) ||
      strOrEmpty(player?.key) ||
      strOrEmpty(player?.player_key),
  );
}

function formatLastWicketDisplay(
  raw: unknown,
  scoreCard: CurrentScoreCardData | undefined,
  playersMap: Record<string, unknown> | null,
  scoreboardRaw: unknown,
): string {
  const key = readLastWicketPlayerKey(raw);
  const label = key
    ? resolveLivePlayerLabel(scoreCard, playersMap, key, scoreboardRaw)
    : "";

  if (typeof raw === "string") {
    const text = stripWrappingQuotes(raw);
    if (!text) return "";
    return looksLikePlayerKey(text)
      ? label || readablePlayerKeyFallback(text)
      : text;
  }

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return "";
  const o = raw as Record<string, unknown>;
  const text = strOrEmpty(o.text) || strOrEmpty(o.msg);
  if (!text) return label;
  if (key && text.includes(key) && label) {
    return text.replace(key, label);
  }
  return looksLikePlayerKey(text) ? label || readablePlayerKeyFallback(text) : text;
}

function isValidInitialTab(t: unknown): t is DetailsTab {
  return (
    t === "over" ||
    t === "scorecard" ||
    t === "commentary" ||
    t === "info" ||
    t === "overInfo" ||
    t === "stats" ||
    t === "squads" ||
    t === "pointsTable"
  );
}


const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  loaderWrap: {
    paddingVertical: 12,
    alignItems: "center",
  },
  matchInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    width: "100%",
  },
  matchInfoText: {
    flex: 1,
    minWidth: 0,
    fontSize: 16,
    fontWeight: "700",
    color: Colors.text,
  },
  matchHeaderRight: {
    alignItems: "flex-end",
    justifyContent: "center",
    flexShrink: 0,
    gap: 2,
    minWidth: 96,
    maxWidth: "56%",
    alignSelf: "center",
  },
  matchHeaderDate: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.textMuted,
    textAlign: "right",
    lineHeight: 14,
  },
  matchHeaderDateCorner: {
    position: "absolute",
    top: 0,
    right: 0,
    textAlign: "right",
  },
  matchHeaderTime: {
    fontSize: 11,
    fontWeight: "700",
    color: Colors.trendingRed,
    textAlign: "right",
    lineHeight: 14,
  },
  matchHeaderLive: {
    fontSize: 13,
    fontWeight: "800",
    color: Colors.trendingRed,
    letterSpacing: 0.6,
    textAlign: "right",
    lineHeight: 18,
  },
  scoreStrip: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#edf2f7",
  },
  scoreTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  teamsColumn: {
    flex: 1,
    minWidth: 0,
  },
  teamsWrap: {
    gap: 6,
    marginTop: 4,
  },
  teamRow: {
    fontSize: 16,
    color: Colors.text,
  },
  teamName: {
    fontWeight: "700",
    color: "#0b1b4b",
  },
  teamScore: {
    fontWeight: "800",
    color: "#111827",
  },
  status: {
    marginTop: 4,
    fontSize: 13,
    color: Colors.primary,
    fontWeight: "700",
  },
  pitchAnimationWrap: {
    width: 176,
    height: 84,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  pitchImage: {
    position: "absolute",
    bottom: -4,
    width: 172,
    height: 58,
  },
  pitchAnimation: {
    position: "absolute",
    bottom: 18,
    width: 120,
    height: 50,
  },
  scoreStripLive: {
    backgroundColor: Colors.homeLiveCard,
    borderBottomColor: Colors.homeLiveCardBorder,
    paddingTop: 16,
    paddingBottom: 10,
  },
  matchInfoRowLive: {
    marginBottom: 14,
  },
  matchInfoTextLive: {
    color: Colors.homeLiveText,
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 18,
  },
  matchHeaderDateLive: {
    color: "#a7bce3",
  },
  matchHeaderTimeLive: {
    color: "#f59e0b",
  },
  liveTeamsAndPitch: {
    width: "100%",
    alignItems: "stretch",
  },
  /** Team | pitch | team — uses horizontal gap for a wide center pitch */
  liveMainRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    width: "100%",
    paddingTop: 8,
    gap: 4,
  },
  liveTeamSide: {
    flex: 1,
    minWidth: 0,
    maxWidth: "31%",
  },
  livePitchCenterColumn: {
    flexGrow: 0,
    flexShrink: 0,
    width: "42%",
    minWidth: 148,
    maxWidth: 216,
    alignItems: "center",
    justifyContent: "flex-start",
    alignSelf: "stretch",
    minHeight: 86,
    marginTop: 10,
  },
  liveTeamSideLeft: {
    alignItems: "flex-start",
  },
  liveTeamSideRight: {
    alignItems: "flex-end",
  },
  liveTeamFlag: {
    width: 34,
    height: 22,
    borderRadius: 3,
  },
  liveTeamTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 2,
  },
  liveTeamTopRowRight: {
    justifyContent: "flex-end",
  },
  liveTeamShort: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.homeLiveText,
  },
  liveTeamShortRight: {
    textAlign: "right",
  },
  liveScoreRow: {
    flexDirection: "row",
    alignItems: "baseline",
    flexWrap: "wrap",
  },
  liveScoreRowRight: {
    alignSelf: "flex-end",
    justifyContent: "flex-end",
  },
  liveScoreMain: {
    fontSize: 19,
    fontWeight: "800",
    color: "#fbbf24",
  },
  liveScoreOvers: {
    fontSize: 12,
    fontWeight: "600",
    color: "#94a3b8",
    marginLeft: 4,
  },
  pitchAnimationWrapLive: {
    width: "100%",
    height: 86,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    overflow: "hidden",
  },
  pitchImageLive: {
    position: "absolute",
    bottom: 0,
    left: "-4%",
    width: "108%",
    height: 82,
  },
  pitchLottieCenter: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    /** Keeps the Lottie above the lower edge of the pitch art */
    paddingBottom: 14,
    pointerEvents: "none",
  },
  /** Small offset from pitch surface + gap under the animation */
  pitchLottieInner: {
    marginTop: 2,
    marginBottom: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  /** Sized to sit on the green strip (not taller than the pitch graphic) */
  pitchAnimationLive: {
    width: 112,
    height: 48,
  },
  livePitchStatusWrap: {
    width: "100%",
    minHeight: 86,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  livePitchStatusText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#fbbf24",
    textAlign: "center",
    letterSpacing: 0.2,
  },
  upcomingCenterWrap: {
    width: "100%",
    minHeight: 72,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 10,
  },
  upcomingCenterStatus: {
    fontSize: 14,
    fontWeight: "800",
    color: "#cbd5e1",
    textAlign: "center",
    letterSpacing: 0.2,
  },
  tabsScroll: {
    maxHeight: 52,
    flexGrow: 0,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  tabsScrollContent: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 8,
    paddingBottom: 8,
    gap: 4,
  },
  tabButton: {
    alignItems: "center",
    justifyContent: "flex-end",
    paddingTop: 12,
    paddingHorizontal: 14,
    minWidth: 72,
  },
  tabText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#667085",
  },
  tabTextSelected: {
    color: "#0b1b4b",
  },
  tabUnderline: {
    marginTop: 8,
    width: 58,
    height: 2,
    borderRadius: 1,
    backgroundColor: Colors.primary,
  },
  notPlayedWrap: {
    flex: 1,
    paddingHorizontal: 24,
    paddingVertical: 32,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyIllustrationWrap: {
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  emptyIllustrationWrapCompact: {
    paddingVertical: 0,
    paddingHorizontal: 8,
  },
  emptyObjectImage: {
    width: 140,
    height: 100,
    marginBottom: 16,
  },
  emptyObjectImageCompact: {
    width: 96,
    height: 68,
    marginBottom: 8,
  },
  emptyTextUnderIllustration: {
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: "center",
    paddingHorizontal: 8,
    lineHeight: 19,
  },
  placeholderTextCentered: {
    fontSize: 14,
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: 21,
    paddingHorizontal: 8,
    alignSelf: "stretch",
  },
  missingMatchSafe: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  notPlayedTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.text,
    textAlign: "center",
    marginBottom: 10,
  },
  notPlayedText: {
    fontSize: 14,
    lineHeight: 21,
    color: Colors.textMuted,
    textAlign: "center",
  },
  upcomingWrap: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 24,
  },
  upcomingHeroRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  upcomingCount: {
    fontSize: 42,
    fontWeight: "900",
    color: "#1e293b",
    letterSpacing: 0.6,
  },
  upcomingHeroLabel: {
    fontSize: 20,
    fontWeight: "700",
    color: "#667085",
    marginBottom: 6,
  },
  /** Horizontal strip of IST / GMT / Local kickoff times. */
  upcomingTimeStrip: {
    marginTop: 4,
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 16,
    flexWrap: "wrap",
  },
  upcomingTimeCol: {
    flex: 1,
    flexDirection: "column",
    alignItems: "flex-start",
    minWidth: 80,
  },
  upcomingTimeValue: {
    fontSize: 24,
    fontWeight: "800",
    color: "#1e293b",
    lineHeight: 28,
  },
  upcomingTimeZoneLabel: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: "700",
    color: "#94a3b8",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  /**
   * Centered illustration + caption under the time strip.
   *
   * NOTE: we deliberately avoid `flex: 1` here. A few of the parent
   * containers (SafeAreaView -> column) don't always propagate a measured
   * height in time on the first render pass, which would collapse the
   * wrap to zero and leave the image invisible (the bug screenshot the
   * user reported). Using explicit margins + a `minHeight` guarantees the
   * art block always reserves room for the illustration.
   */
  upcomingArtWrap: {
    alignItems: "center",
    justifyContent: "flex-start",
    marginTop: 48,
    paddingHorizontal: 24,
    minHeight: 320,
  },
  upcomingArt: {
    width: 220,
    height: 220,
    marginBottom: 18,
    tintColor: "#0b1b4b",
  },
  upcomingArtCaption: {
    fontSize: 14,
    fontWeight: "600",
    color: "#475569",
    textAlign: "center",
    lineHeight: 20,
    paddingHorizontal: 8,
  },
  commentaryWrap: {
    flex: 1,
  },
  liveTabWrap: {
    flex: 1,
    minHeight: 200,
  },
  commentaryList: {
    paddingHorizontal: 12,
  paddingTop: 4,
  paddingBottom: 10,
  },
  
  commentaryListEmpty: {
    flexGrow: 1,
    justifyContent: "flex-start",
    paddingTop: 8,
    minHeight: 120,
  },
  emptyText: {
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: "center",
    marginTop: 16,
    paddingHorizontal: 16,
  },
 commentaryRow: {
  flexDirection: "row",
  alignItems: "flex-start",
  gap: 10,
  marginBottom: 14,
},
  commentaryLeftCol: {
  width: 46,
  alignItems: "center",
  position: "relative",
},
commentaryTimelineLine: {
  position: "absolute",
  top: 0,
  bottom: -14, // reaches into the next row's marginBottom
  left: "50%",
  marginLeft: -1,
  width: 2,
  backgroundColor: "#E5E7EB",
  zIndex: 0,
},
  overLabelSmall: {
   fontSize: 10,
  fontWeight: "800",
  color: "#64748B",
  marginBottom: 6,
  backgroundColor: "#F1F5F9",
  paddingHorizontal: 6,
  paddingVertical: 2,
  borderRadius: 6,
  overflow: "hidden",
  zIndex: 1,
  },
  outcomeBadge: {
    width: 38,
  height: 38,
  borderRadius: 19,
  alignItems: "center",
  justifyContent: "center",
  paddingHorizontal: 2,
  borderWidth: 3,
  borderColor: "#ffffff",
  zIndex: 1,
  shadowColor: "#000",
  shadowOpacity: 0.08,
  shadowRadius: 3,
  shadowOffset: { width: 0, height: 1 },
  elevation: 2,
  },
  outcomeBadgeText: {
     fontSize: 13,
  fontWeight: "900",
  textAlign: "center",
  },
  ballCard: {
    flex: 1,
  borderWidth: 1,
  borderColor: "#EEF1F5",
  borderLeftWidth: 3,
  borderLeftColor: "#E5E7EB",
  borderRadius: 10,
  paddingHorizontal: 12,
  paddingVertical: 10,
  backgroundColor: "#fff",
  },
  ballCardHighlightFour: {
  backgroundColor: "rgba(37,99,235,0.05)",
  borderLeftColor: "#2563EB",
  borderColor: "rgba(37,99,235,0.12)",
},
ballCardHighlightSix: {
  backgroundColor: "rgba(124,58,237,0.06)",
  borderLeftColor: "#7C3AED",
  borderColor: "rgba(124,58,237,0.14)",
},
ballCardHighlightWicket: {
  backgroundColor: "rgba(239,68,68,0.06)",
  borderLeftColor: "#EF4444",
  borderColor: "rgba(239,68,68,0.14)",
},
  commentaryHeadline: {
   fontSize: 14,
  fontWeight: "800",
  color: Colors.text,
  marginBottom: 4,
  lineHeight: 20,
  },
  commentaryRunTag: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.primary,
  },
  commentaryText: {
   fontSize: 13,
  lineHeight: 19,
  color: "#475467",
  marginTop: 2,
  },
  overTimelineWrap: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  overTimelineInningsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingTop: 12,
    paddingBottom: 10,
  },
  overTimelineInningsScroller: {
    flexGrow: 0,
    maxHeight: 58,
  },
  overTimelineInningsChip: {
    borderRadius: 18,
    backgroundColor: "#d1d5db",
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 36,
    minWidth: 132,
    justifyContent: "center",
  },
  overTimelineInningsChipActive: {
    backgroundColor: "#163a63",
  },
  overTimelineInningsTxt: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
    color: "#111827",
    textAlign: "center",
  },
  overTimelineInningsTxtActive: {
    color: "#FFFFFF",
  },
  overTimelineHeader: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#a9bddf",
    borderBottomWidth: 1,
    borderBottomColor: "#9fb4d8",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  overTimelineHeaderOvers: {
    width: 74,
    fontSize: 14,
    fontWeight: "700",
    color: "#223654",
  },
  overTimelineHeaderBalls: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: "#223654",
  },
  overTimelineHeaderRuns: {
    width: 44,
    textAlign: "right",
    fontSize: 14,
    fontWeight: "700",
    color: "#223654",
  },
  overTimelineList: {
    paddingBottom: 16,
  },
  overTimelineListEmpty: {
    flexGrow: 1,
    justifyContent: "flex-start",
    paddingTop: 12,
  },
  overTimelineEmptyWrap: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 8,
  },
  overTimelineEmptyText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#64748b",
    lineHeight: 20,
    textAlign: "center",
  },
  overTimelineRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
    backgroundColor: "#ffffff",
  },
  overTimelineOverCol: {
    width: 74,
    paddingTop: 2,
  },
  overTimelineOverText: {
    fontSize: 20,
    fontWeight: "800",
    color: "#111827",
    lineHeight: 26,
  },
  overTimelineOverSub: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: "600",
    color: "#64748b",
  },
  overTimelineBodyCol: {
    flex: 1,
    minWidth: 0,
    paddingRight: 4,
  },
  overTimelineSummary: {
    fontSize: 13,
    fontWeight: "600",
    color: "#334155",
    lineHeight: 19,
    marginBottom: 6,
  },
  overTimelineBallsWrap: {
    flexDirection: "row",
    flexWrap: "nowrap",
    gap: 6,
    alignItems: "center",
    paddingRight: 4,
  },
  overTimelineBallChip: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  overTimelineBallTxt: {
    fontSize: 13,
    fontWeight: "900",
  },
  overTimelineRunsCol: {
    width: 44,
    alignItems: "flex-end",
    paddingTop: 4,
  },
  overTimelineRunsTxt: {
    fontSize: 28,
    fontWeight: "800",
    color: "#111827",
    lineHeight: 32,
  },
  placeholderWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  resultWrap: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 20,
  },
  resultSummaryText: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "700",
    color: "#2563EB",
  },
  resultDivider: {
    marginTop: 12,
    marginBottom: 16,
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#e5e7eb",
  },
  pomSection: {
    gap: 10,
  },
  pomHeading: {
    fontSize: 14,
    fontWeight: "800",
    color: "#98A2B3",
    letterSpacing: 0.5,
  },
  pomRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  pomAvatar: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: "#e2e8f0",
  },
  pomAvatarFallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  pomAvatarInitial: {
    fontSize: 26,
    fontWeight: "800",
    color: "#475569",
  },
  pomName: {
    flex: 1,
    minWidth: 0,
    fontSize: 22,
    fontWeight: "800",
    color: "#2563EB",
  },
  placeholderTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: Colors.text,
    marginBottom: 8,
    textAlign: "center",
    alignSelf: "stretch",
  },
  statsWrap: {
    flex: 1,
    minHeight: 200,
  },
  pointsTableWrap: {
    flex: 1,
    minHeight: 200,
  },
  pointsTableContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 28,
  },
  pointsTableContentEmpty: {
    flexGrow: 1,
    minHeight: 320,
    justifyContent: "center",
  },
  infoWrap: {
    flex: 1,
    minHeight: 200,
  },
  scorecardWrap: {
    flex: 1,
    paddingTop: 8,
  },
  squadWrap: {
    flex: 1,
    paddingTop: 8,
  },
  squadSectionHeader: {
    paddingHorizontal: 4,
    paddingTop: 8,
    paddingBottom: 10,
    marginTop: 4,
  },
  squadSectionTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: Colors.textMuted,
    letterSpacing: 0.8,
  },
  squadTeamRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  squadChip: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#f1f5f9",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  squadChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  squadChipTxt: {
    fontSize: 12,
    fontWeight: "700",
    color: "#475569",
    textAlign: "center",
  },
  squadChipTxtActive: {
    color: "#ffffff",
  },
  squadLoading: {
    paddingVertical: 24,
    alignItems: "center",
  },
  squadList: {
    flex: 1,
  },
  squadListContent: {
    paddingHorizontal: 12,
    paddingBottom: 24,
  },
  squadListContentEmpty: {
    flexGrow: 1,
    justifyContent: "center",
    minHeight: 320,
  },
  squadGridRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 10,
  },
  squadCardCell: {
    flex: 1,
    minWidth: 0,
    maxWidth: "48%",
  },
  squadCard: {
    width: "100%",
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: "center",
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
    position: "relative",
    overflow: "hidden",
  },
  squadCardPressed: {
    opacity: 0.85,
    backgroundColor: "#f8fafc",
  },
  /** CP + WK stacked top-left; same pill style for both. */
  squadCornerBadges: {
    position: "absolute",
    top: 8,
    left: 8,
    zIndex: 2,
    flexDirection: "column",
    gap: 4,
  },
  squadCornerBadge: {
    backgroundColor: Colors.primary ?? "#0b1b4b",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    minWidth: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  squadCornerBadgeTxt: {
    fontSize: 10,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: 0.4,
  },
  squadCardAvatarWrap: {
    width: 64,
    height: 64,
    marginBottom: 10,
    position: "relative",
  },
  squadCardAvatarClip: {
    width: "100%",
    height: "100%",
    borderRadius: 32,
    overflow: "hidden",
    backgroundColor: "#f1f5f9",
  },
  squadCardImage: {
    width: "100%",
    height: "100%",
  },
  squadCardImagePlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: "#e2e8f0",
    alignItems: "center",
    justifyContent: "center",
  },
  squadCardInitial: {
    fontSize: 22,
    fontWeight: "800",
    color: "#475569",
  },
  squadCardName: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.text,
    textAlign: "center",
    lineHeight: 18,
  },
  squadCardRole: {
    marginTop: 5,
    fontSize: 11,
    fontWeight: "600",
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: 15,
  },
});
const LiveMatchDetails = () => {
  const route =
    useRoute<RouteProp<{ LiveMatchDetails: LiveMatchDetailsParams }, "LiveMatchDetails">>();
  const navigation = useNavigation<any>();
  const match = route.params?.match;
  const matchKey = match?.id ?? "";

  const openPlayerDetail = useCallback(
    (player: SquadPlayerItem) => {
      const id = (player.playerKey ?? player.id ?? "").toString().trim();
      if (!id) return;
      navigation.navigate("BrowsePlayerDetail", {
        player: {
          id,
          key: id,
          player_key: id,
          name: player.name,
          imageUrl: player.imageUrl ?? undefined,
          role: player.roleLabel,
        },
      });
    },
    [navigation],
  );

  const matchNotStarted = match ? isMatchNotYetPlayed(match) : false;
  console.log("======",match)

  const [activeTab, setActiveTab] = useState<DetailsTab>(() =>
    isValidInitialTab(route.params?.initialTab)
      ? route.params!.initialTab!
      : "over",
  );
  /** Which team's squad list is shown in Squads tab */
  const [squadSide, setSquadSide] = useState<"teamA" | "teamB">("teamA");
  /** Bumps when latest commentary ball changes so Lottie remounts + plays */
  const [lottiePlayKey, setLottiePlayKey] = useState(0);
  /** Hide the highlight column until a new live delivery arrives. */
  const [showLottieColumn, setShowLottieColumn] = useState(false);
  const lastCommentaryAnimIdRef = useRef<string | null>(null);
  const hideLottieTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lottieArmedRef = useRef(false);
  const armLottieTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** null = follow live default (chase when 2nd innings started). */
  const [commentaryInningsUserPick, setCommentaryInningsUserPick] = useState<
    0 | 1 | null
  >(null);

  useEffect(() => {
    lastCommentaryAnimIdRef.current = null;
    lottieArmedRef.current = false;
    if (hideLottieTimeoutRef.current) {
      clearTimeout(hideLottieTimeoutRef.current);
      hideLottieTimeoutRef.current = null;
    }
    if (armLottieTimeoutRef.current) {
      clearTimeout(armLottieTimeoutRef.current);
      armLottieTimeoutRef.current = null;
    }
    armLottieTimeoutRef.current = setTimeout(() => {
      lottieArmedRef.current = true;
      armLottieTimeoutRef.current = null;
    }, 1800);
    setShowLottieColumn(false);
    setCommentaryInningsUserPick(null);
  }, [matchKey]);

  useEffect(() => {
    return () => {
      if (hideLottieTimeoutRef.current) {
        clearTimeout(hideLottieTimeoutRef.current);
        hideLottieTimeoutRef.current = null;
      }
      if (armLottieTimeoutRef.current) {
        clearTimeout(armLottieTimeoutRef.current);
        armLottieTimeoutRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const t = route.params?.initialTab;
    setActiveTab(isValidInitialTab(t) ? t : "over");
  }, [matchKey, route.params?.initialTab]);

  /** Same STEM endpoints as cric_arabia_mobile_app: scoreboard + ball-by-ball → Redux */
  const syncStatus = matchNotStarted
    ? "idle"
    : match?.live || (match?.apiStatus ?? "").toLowerCase() === "started"
      ? "started"
      : "scorecard";
  const {
    scoreboardRaw,
    scoreLoading,
    scoreError,
    ballByBallRaw,
  } = useSyncMatchData(matchKey || undefined, syncStatus);

  const apiStatusLower = String(match?.apiStatus ?? "").toLowerCase();
  const shouldSubscribeSocket = Boolean(
    matchKey &&
      !matchNotStarted &&
      (match?.live === true ||
        syncStatus === "started" ||
        apiStatusLower === "started" ||
        apiStatusLower === "live"),
  );
  useMatchLiveSubscription(matchKey || undefined, shouldSubscribeSocket);

  const scoreCard = useSelector(
    (s: RootState) => s.socketScore.currentScoreCardData[matchKey],
  );

  const ballRows = useSelector(
    (s: RootState) => s.socketScore.currentBallByBallData[matchKey],
  );

  const team1Key = match?.team1Key ?? "";
  const team2Key = match?.team2Key ?? "";

  const { data: squadTeamA = [], isFetching: squadALoading } =
    useGetTeamPlayersQuery(team1Key, {
      skip: !team1Key,
    });
  const { data: squadTeamB = [], isFetching: squadBLoading } =
    useGetTeamPlayersQuery(team2Key, {
      skip: !team2Key,
    });

  const { data: matchDetailRaw } = useGetMatchDataByIdQuery(matchKey, {
    skip: !matchKey,
  });

  const matchDetailRecord =
    matchDetailRaw != null && typeof matchDetailRaw === "object"
      ? (matchDetailRaw as Record<string, unknown>)
      : null;

  const tournamentKey = useMemo(
    () => tournamentKeyFromMatchDetail(matchDetailRecord ?? undefined),
    [matchDetailRecord],
  );

  const matchStartMs = useMemo(() => {
    if (!match) return null;
    return matchStartEpochMsForHeader(match, matchDetailRecord);
  }, [match, matchDetailRecord]);

  const matchHeaderDateLabel = useMemo(() => {
    if (matchStartMs == null) return null;
    return formatMatchDateShortIST(matchStartMs);
  }, [matchStartMs]);

  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    if (!matchStartMs || !matchNotStarted) return;
    if (!isSameCalendarDayInIST(matchStartMs, Date.now())) return;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [matchStartMs, matchNotStarted]);

  const {
    data: pointsPayload,
    isLoading: pointsLoading,
    isError: pointsError,
    refetch: refetchPoints,
  } = useGetTournamentsPointsTableDataQuery(tournamentKey, {
    skip: !tournamentKey || activeTab !== "pointsTable",
  });

  const squadNamesA = useMemo(() => {
    const fromApi = extractPlayerNames(squadTeamA);
    if (fromApi.length || !scoreCard?.players?.length) return fromApi;
    return scoreCard.players
      .filter((p) => p.team_key === team1Key)
      .map((p) => String(p?.name ?? "").trim())
      .filter(Boolean);
  }, [squadTeamA, scoreCard?.players, team1Key]);

  const squadNamesB = useMemo(() => {
    const fromApi = extractPlayerNames(squadTeamB);
    if (fromApi.length || !scoreCard?.players?.length) return fromApi;
    return scoreCard.players
      .filter((p) => p.team_key === team2Key)
      .map((p) => String(p?.name ?? "").trim())
      .filter(Boolean);
  }, [squadTeamB, scoreCard?.players, team2Key]);

  const squadLoading = squadSide === "teamA" ? squadALoading : squadBLoading;

  /**
   * Captain / wicket-keeper player keys for the active squad side, sourced from
   * the live scoreboard innings blob (`scoreCard.a` / `scoreCard.b`). We match
   * the blob whose `team_key` corresponds to the side currently shown in the
   * Squads tab so that switching between PAK-W / ZIM-W reveals the correct
   * captain ("CP") and wicket-keeper ("WK") badges.
   */
  const squadCaptainKey = useMemo(() => {
    if (!scoreCard) return "";
    const targetKey = squadSide === "teamA" ? team1Key : team2Key;
    const blob =
      inningsTeamKey(scoreCard.a) === targetKey
        ? scoreCard.a
        : inningsTeamKey(scoreCard.b) === targetKey
          ? scoreCard.b
          : squadSide === "teamA"
            ? scoreCard.a
            : scoreCard.b;
    const o = blob as Record<string, unknown> | undefined;
    return String(o?.captain ?? o?.captain_key ?? "").trim();
  }, [scoreCard, squadSide, team1Key, team2Key]);

  const squadKeeperKey = useMemo(() => {
    if (!scoreCard) return "";
    const targetKey = squadSide === "teamA" ? team1Key : team2Key;
    const blob =
      inningsTeamKey(scoreCard.a) === targetKey
        ? scoreCard.a
        : inningsTeamKey(scoreCard.b) === targetKey
          ? scoreCard.b
          : squadSide === "teamA"
            ? scoreCard.a
            : scoreCard.b;
    const o = blob as Record<string, unknown> | undefined;
    return String(o?.keeper ?? o?.wicket_keeper ?? o?.wk_key ?? "").trim();
  }, [scoreCard, squadSide, team1Key, team2Key]);

  const squadSections = useMemo((): {
    title: string;
    data: SquadPlayerItem[];
  }[] => {
    const raw = squadSide === "teamA" ? squadTeamA : squadTeamB;
    const teamKey = squadSide === "teamA" ? team1Key : team2Key;
    const fromApi = normalizeSquadPlayers(raw);
    const build = (list: SquadPlayerItem[]) => {
      const enriched = enrichSquadFromScorecard(list, scoreCard?.players, teamKey);
      const xiKeys = extractPlayingXiKeysForTeam(teamKey, {
        matchDetail: matchDetailRecord,
        scoreboardRaw,
        scoreCard: scoreCard ?? null,
      });
      const replacementKeys = extractReplacementKeysForTeam(teamKey, {
        matchDetail: matchDetailRecord,
        scoreboardRaw,
        scoreCard: scoreCard ?? null,
      });
      const withLineup = applySquadLineupBuckets(
        enriched,
        xiKeys,
        replacementKeys,
      );
      return buildSquadSections(withLineup);
    };

    if (fromApi.length) {
      return build(fromApi);
    }
    const names = squadSide === "teamA" ? squadNamesA : squadNamesB;
    const fallback = names.map((name, i) => ({
      id: `fb-${squadSide}-${i}`,
      name,
      imageUrl: null,
      group: "bat" as const,
      lineup: "unknown" as const,
    }));
    return build(fallback);
  }, [
    squadSide,
    squadTeamA,
    squadTeamB,
    squadNamesA,
    squadNamesB,
    team1Key,
    team2Key,
    scoreCard,
    scoreboardRaw,
    matchDetailRecord,
  ]);

const { teamAScore, teamBScore } = useMemo(() => {
  console.log("match:", match);
  console.log("matchNotStarted:", matchNotStarted);
  console.log("scoreCard:", scoreCard);
  console.log("scoreboardRaw:", scoreboardRaw);

  if (!match) {
    return { teamAScore: "—", teamBScore: "—" };
  }

  if (matchNotStarted) {
    return { teamAScore: "—", teamBScore: "—" };
  }

  return computeTeamDisplayScores({
    match,
    scoreCard,
    scoreboardRaw,
  });
}, [match, matchNotStarted, scoreCard, scoreboardRaw]);

const headerTeamAScoreLine = useMemo(() => {
  if (!match) return teamAScore;

  // TEST MATCH
  if (match.matchFormat?.toLowerCase().includes("test")) {
    const innings = (match as any)?.play?.innings;

    const getScore = (inning: any) => {
      if (!inning?.score_str) return null;

      const score = inning.score_str.split(" in ")[0].trim();

      // Ignore empty innings
      if (score === "0/0") return null;

      return score;
    };

    const a1 = getScore(innings?.a_1);
    const a2 = getScore(innings?.a_2);

    const result = [a1, a2].filter(Boolean).join(" & ");

    console.log("🏏 TEST MATCH TEAM A");
    console.log("Innings:", innings);
    console.log("a_1:", a1);
    console.log("a_2:", a2);
    console.log("Result:", result);

    if (result) {
      return result;
    }
  }

  return pickInningsScoreStrForDisplayTeam(
    scoreCard,
    {
      teamKey: team1Key,
      teamCode: match.teamA.code ?? "",
      teamName: match.teamA.name ?? "",
    },
    teamAScore,
  );
}, [scoreCard, team1Key, teamAScore, match]);

const headerTeamBScoreLine = useMemo(() => {
  if (!match) return teamBScore;

  if (match.matchFormat?.toLowerCase().includes("test")) {
    const innings = (match as any)?.play?.innings;

    const getScore = (inning: any) => {
      if (!inning?.score_str) return null;

      const score = inning.score_str.split(" in ")[0].trim();

      if (score === "0/0") return null;

      return score;
    };

    const b1 = getScore(innings?.b_1);
    const b2 = getScore(innings?.b_2);

    const result = [b1, b2].filter(Boolean).join(" & ");

    console.log("🏏 TEST MATCH TEAM B");
    console.log("b_1:", b1);
    console.log("b_2:", b2);
    console.log("Result:", result);

    if (result) {
      return result;
    }
  }

  return pickInningsScoreStrForDisplayTeam(
    scoreCard,
    {
      teamKey: team2Key,
      teamCode: match.teamB.code ?? "",
      teamName: match.teamB.name ?? "",
    },
    teamBScore,
  );
}, [scoreCard, team2Key, teamBScore, match]);

  const liveHeaderSplitA = useMemo(
    () => splitInningsHeaderScore(headerTeamAScoreLine),
    [headerTeamAScoreLine],
  );
  const liveHeaderSplitB = useMemo(
    () => splitInningsHeaderScore(headerTeamBScoreLine),
    [headerTeamBScoreLine],
  );

  /** Right side of header when upcoming: date + time from list card fields. */
  const notStartedScheduleLines = useMemo(() => {
    if (!match || !matchNotStarted) return null;
    const datePart = match.scheduleDateLabel?.trim();
    const timePart = match.startTimeLabel?.trim();
    const group = match.groupDateLabel?.trim();
    const dateLine =
      datePart ||
      (group && group !== "SCHEDULED" ? group : "") ||
      "";
    const timeLine = timePart || "";
    if (!dateLine && !timeLine) return null;
    return {
      dateLine: dateLine || undefined,
      timeLine: timeLine || undefined,
    };
  }, [match, matchNotStarted]);

  /**
   * Redux (socket + merged API) + RTK ball-by-ball cache — same pattern as web
   * `getBallByBall` cache patched by `useSocket` so commentary never drops to an
   * older feed when one source updates before the other.
   */
  const mergedBallRows = useMemo((): BallByBallData[] => {
    const fromRedux = ballRows ?? [];
    const fromApi = ballByBallRaw ? extractBallArray(ballByBallRaw) ?? [] : [];
    let merged: BallByBallData[];
    if (!fromRedux.length) merged = fromApi;
    else if (!fromApi.length) merged = fromRedux;
    else merged = mergeBallByBallSocketData(fromRedux, fromApi);
    return reassignInningsByOversProgression(merged);
  }, [ballRows, ballByBallRaw]);

 const liveBattingSummaryLine = useMemo(() => {
 

  if (!match || matchNotStarted) {
    console.log("Returning empty string");
    return "";
  }

  const result = liveCurrentBattingSummaryLine({
    match,
    scoreCard,
    mergedBallRows,
  });

 

  return result;
}, [match, matchNotStarted, scoreCard, mergedBallRows]);

  const liveTabBatters = useMemo(
    () =>
      activeBattingPairForLiveTab({
        scoreCard,
        scoreboardRaw,
        mergedBallRows,
      }),
    [scoreCard, scoreboardRaw, mergedBallRows],
  );

  const liveTabBowlers = useMemo(
    () =>
      activeBowlingPairForLiveTab({
        scoreCard,
        scoreboardRaw,
        mergedBallRows,
      }),
    [scoreCard, scoreboardRaw, mergedBallRows],
  );

  const livePartnershipFromBatters = useMemo(() => {
    let runs = 0;
    let balls = 0;
    for (const row of liveTabBatters) {
      runs += parseInt(String(row.runs).replace(/,/g, ""), 10) || 0;
      balls += parseInt(String(row.balls).replace(/,/g, ""), 10) || 0;
    }
    return { runs, balls };
  }, [liveTabBatters]);

  const liveInningsBlob = useMemo((): InningsType | undefined => {
    if (!scoreCard) return undefined;
    const inn = pickInningsForCrr(scoreCard, mergedBallRows);
    const letter = inningLetterForInningsBlob(scoreCard, inn);
    if (letter === "a") return scoreCard.a;
    if (letter === "b") return scoreCard.b;
    return undefined;
  }, [scoreCard, mergedBallRows]);

  const liveOtherInfoPlayersMap = useMemo(
    () => mergeOtherInfoPlayersMaps(scoreCard, scoreboardRaw, matchDetailRecord),
    [scoreCard, scoreboardRaw, matchDetailRecord],
  );

  const liveTabExtrasLine = useMemo(() => {
    const r = scoreboardRaw as Record<string, unknown> | null | undefined;
    const live = r?.live as Record<string, unknown> | undefined;
    const ex = live?.extras as Record<string, unknown> | undefined;
    if (ex && typeof ex.text === "string" && ex.text.trim()) {
      return String(ex.text).trim();
    }
    const wd = Number(ex?.wides ?? ex?.wd ?? 0);
    const nb = Number(ex?.no_balls ?? ex?.nb ?? 0);
    const bye = Number(ex?.byes ?? ex?.b ?? 0);
    const lb = Number(ex?.leg_byes ?? ex?.lb ?? 0);
    const pen = Number(ex?.penalty ?? ex?.p ?? 0);
    if (ex && wd + nb + bye + lb + pen > 0) {
      return `(${wd} W, ${nb} NB, ${bye} B, ${lb} LB, ${pen} P)`;
    }
    return formatExtrasLine(liveInningsBlob);
  }, [scoreboardRaw, liveInningsBlob]);

  const liveTabLastWicket = useMemo(() => {
    const r = scoreboardRaw as Record<string, unknown> | null | undefined;
    const live = r?.live as Record<string, unknown> | undefined;
    const lw = live?.last_wicket;
    const fromLive = formatLastWicketDisplay(
      lw,
      scoreCard,
      liveOtherInfoPlayersMap,
      scoreboardRaw,
    );
    if (fromLive) return fromLive;
    if (lw && typeof lw === "object" && !Array.isArray(lw)) {
      const o = lw as Record<string, unknown>;
      const player = o.player as Record<string, unknown> | undefined;
      const explicitName =
        strOrEmpty(o.player_name) ||
        strOrEmpty(o.name) ||
        strOrEmpty(player?.name) ||
        strOrEmpty(player?.full_name) ||
        strOrEmpty(player?.short_name);
      if (explicitName) return explicitName;
    }
    const fows = fallOfWicketsFromInningsBlob(liveInningsBlob);
    if (!fows.length) return "N/A";
    const latest = fows[fows.length - 1]!;
    if (latest.batsman) {
      return resolveLivePlayerLabel(
        scoreCard,
        liveOtherInfoPlayersMap,
        latest.batsman,
        scoreboardRaw,
      );
    }
    return formatLastWicketDisplay(
      latest.text,
      scoreCard,
      liveOtherInfoPlayersMap,
      scoreboardRaw,
    ) || latest.text;
  }, [scoreboardRaw, scoreCard, liveOtherInfoPlayersMap, liveInningsBlob]);

  const liveTossStatLine = useMemo(() => {
    const t = scoreCard?.toss;
    const name = tossWinnerNameFromScoreCard(scoreCard);
    if (!name) return formatTossLine(scoreCard, matchDetailRecord) || "—";
    const el = String(t?.elected ?? "").trim().toLowerCase();
    if (el === "bat") return `${name} (bat)`;
    if (el === "field" || el === "bowl") return `${name} (field)`;
    if (!el) return name;
    return `${name} (${t?.elected})`;
  }, [scoreCard, matchDetailRecord]);

  const liveBowlerSideLabels = useMemo(() => {
    const a = liveTabBowlers[0];
    const b = liveTabBowlers[1];
    if (a?.isCurrentBowler) {
      return { current: a.name, previous: b?.name ?? "" };
    }
    if (b?.isCurrentBowler) {
      return { current: b.name, previous: a?.name ?? "" };
    }
    return { current: a?.name ?? "", previous: b?.name ?? "" };
  }, [liveTabBowlers]);

  const commentaryOpts = useMemo(
    () => (match ? { scoreCard: scoreCard ?? null, match } : undefined),
    [scoreCard, match],
  );

  const commentaryItems = useMemo(() => {
    if (matchNotStarted) return [];
    if (mergedBallRows.length) {
      return ballByBallToCommentaryItems(mergedBallRows, commentaryOpts);
    }
    return FALLBACK_COMMENTARY;
  }, [matchNotStarted, mergedBallRows, commentaryOpts]);

  const commentaryInningsChipsList = useMemo(
    () => (match ? commentaryInningsChips(scoreCard, match) : []),
    [scoreCard, match],
  );

  const commentarySlotCounts = useMemo(() => {
    const nFrom0 = commentaryItems.filter((c) => (c.innings ?? 0) === 0).length;
    const nFrom1 = commentaryItems.filter((c) => (c.innings ?? 0) === 1).length;
    if (nFrom1 > 0) return { n0: nFrom0, n1: nFrom1 };
    const first = commentaryItems[0]?.innings ?? 0;
    const allSameInnings =
      commentaryItems.length > 0 &&
      commentaryItems.every((c) => (c.innings ?? 0) === first);
    if (allSameInnings && mergedBallRows.length && commentaryOpts) {
      const n0 = mergedBallRows.filter((r) =>
        ballRowTouchesCommentaryInningsSlot(r, 0, commentaryOpts),
      ).length;
      const n1 = mergedBallRows.filter((r) =>
        ballRowTouchesCommentaryInningsSlot(r, 1, commentaryOpts),
      ).length;
      return { n0, n1 };
    }
    return { n0: nFrom0, n1: nFrom1 };
  }, [commentaryItems, mergedBallRows, commentaryOpts]);

  const defaultCommentarySlot = useMemo(
    () =>
      defaultCommentaryInningsSlotSmart(
        scoreCard,
        mergedBallRows,
        commentarySlotCounts,
      ),
    [scoreCard, mergedBallRows, commentarySlotCounts],
  );

  const commentaryInningsSlot =
    commentaryInningsUserPick ?? defaultCommentarySlot;

  const showingCurrentCommentaryInnings =
    commentaryInningsSlot === defaultCommentarySlot;

  useEffect(() => {
    setCommentaryInningsUserPick(null);
  }, [activeTab, defaultCommentarySlot]);

  const commentaryItemsForList = useMemo(() => {
    if (matchNotStarted || !commentaryItems.length) return commentaryItems;

    const fromRowsForSlot = () =>
      ballByBallToCommentaryItems(
        filterBallRowsByCommentaryInningsSlot(
          mergedBallRows,
          commentaryInningsSlot,
          commentaryOpts,
        ),
        commentaryOpts,
      );

    const allUnknownInnings = commentaryItems.every(
      (c) => c.innings === undefined || c.innings === null,
    );
    if (allUnknownInnings) return fromRowsForSlot();

    const firstInningsVal = commentaryItems[0]?.innings ?? 0;
    const allSameInnings =
      commentaryItems.length > 0 &&
      commentaryItems.every((c) => (c.innings ?? 0) === firstInningsVal);
    if (allSameInnings && mergedBallRows.length > 0) {
      return fromRowsForSlot();
    }

    return commentaryItems.filter(
      (c) => (c.innings ?? 0) === commentaryInningsSlot,
    );
  }, [
    matchNotStarted,
    commentaryItems,
    commentaryInningsSlot,
    mergedBallRows,
    commentaryOpts,
  ]);

  const mergedBallRowsForCommentarySlot = useMemo(
    () =>
      filterBallRowsByCommentaryInningsSlot(
        mergedBallRows,
        commentaryInningsSlot,
        commentaryOpts,
      ),
    [mergedBallRows, commentaryInningsSlot, commentaryOpts],
  );

  /** Latest ball in the selected innings (for Lottie + list). */
  const latestCommentaryBall = useMemo(
    () => getLatestCommentaryItem(commentaryItemsForList),
    [commentaryItemsForList],
  );

  /** Selected innings feed, newest first */
  const commentaryDisplayList = useMemo(() => {
    if (activeTab !== "commentary") return [];
    return sortCommentaryNewestFirst(commentaryItemsForList);
  }, [activeTab, commentaryItemsForList]);

  const commentaryListExtra = useMemo(
    () => ({
      len: commentaryDisplayList.length,
      tip: latestCommentaryBall?.id ?? "",
      inningsSlot: commentaryInningsSlot,
      liveSummary: liveBattingSummaryLine,
      batSig: liveTabBatters.map((b) => `${b.id}:${b.runs}:${b.balls}`).join("|"),
      bowlSig: liveTabBowlers.map((b) => `${b.id}:${b.overs}`).join("|"),
    }),
    [
      commentaryDisplayList.length,
      latestCommentaryBall?.id,
      commentaryInningsSlot,
      liveBattingSummaryLine,
      liveTabBatters,
      liveTabBowlers,
    ],
  );

  useEffect(() => {
    if (!latestCommentaryBall) return;
    if (lastCommentaryAnimIdRef.current == null) {
      lastCommentaryAnimIdRef.current = latestCommentaryBall.id;
      setShowLottieColumn(false);
      return;
    }
    if (!lottieArmedRef.current) {
      lastCommentaryAnimIdRef.current = latestCommentaryBall.id;
      setShowLottieColumn(false);
      return;
    }
    if (!showingCurrentCommentaryInnings) {
      setShowLottieColumn(false);
      return;
    }
    if (formatLivePitchStatusMessage(scoreCard?.play_status)) {
      setShowLottieColumn(false);
      return;
    }
    if (lastCommentaryAnimIdRef.current === latestCommentaryBall.id) return;
    if (hideLottieTimeoutRef.current) {
      clearTimeout(hideLottieTimeoutRef.current);
      hideLottieTimeoutRef.current = null;
    }
    lastCommentaryAnimIdRef.current = latestCommentaryBall.id;
    setLottiePlayKey((k) => k + 1);
    setShowLottieColumn(true);
  }, [latestCommentaryBall, showingCurrentCommentaryInnings, scoreCard?.play_status]);

  const currentHighlightType: CommentaryType =
    latestCommentaryBall?.type ?? "bat";

  /** Last 6 balls for the strip under the score header (chronological, padded). */
  const recentBallCircles = useMemo(
    () => buildRecentBallCircles(commentaryItemsForList, 6),
    [commentaryItemsForList],
  );

  /** Runs in the current (latest) over — updates with `ballRows` / socket. */
  const currentOverSummary = useMemo(
    () =>
      computeCurrentOverSummaryUnified(
        mergedBallRowsForCommentarySlot,
        commentaryItemsForList,
        commentaryOpts,
      ),
    [
      mergedBallRowsForCommentarySlot,
      commentaryItemsForList,
      commentaryOpts,
    ],
  );

  const crrDisplay = useMemo(() => {
    if (matchNotStarted || !scoreCard) return null;
    const st = String(scoreCard.status ?? "").toLowerCase();
    const ps = String(scoreCard.play_status ?? "").toLowerCase();
    if (st === "completed" || ps === "result" || ps === "completed") {
      return null;
    }
    const inn = pickInningsForCrr(scoreCard, mergedBallRows);
    const rr = computeInningsRunRate(inn);
    const rrr = requiredRunRateLine(scoreCard, inn);
    if (rr && rrr) return `CRR: ${rr} | ${rrr}`;
    if (rr) return `CRR: ${rr}`;
    return rrr;
  }, [matchNotStarted, scoreCard, mergedBallRows]);

  const statusLine = useMemo(() => {
    if (matchNotStarted) return "Not started";
    if (!scoreCard) return match.status;
    const st = String(scoreCard.status ?? "").toLowerCase();
    if (st === "completed") {
      const msg = scoreCard.result?.msg?.trim();
      return msg ? fixResultRunsGrammar(msg) : match.status;
    }
    if (crrDisplay) return crrDisplay;
    const raw = String(scoreCard.status ?? "").toLowerCase();
    if (raw === "started" || raw === "live") {
      return "Live";
    }
    return scoreCard.play_status || scoreCard.status || match.status;
  }, [matchNotStarted, scoreCard, match.status, crrDisplay]);

  /** In-play (not completed) — red LIVE in header. Finished matches hide header date while Lottie plays. */
  const isLiveMatch = useMemo(() => {
    if (!match || matchNotStarted) return false;
    if (match.live === true) return true;
    const api = String(match.apiStatus ?? "").toLowerCase();
    if (api === "started" || api === "live") return true;
    if (!scoreCard) return false;
    const st = String(scoreCard.status ?? "").toLowerCase();
    const ps = String(scoreCard.play_status ?? "").toLowerCase();
    if (st === "completed" || ps === "result" || ps === "completed") {
      return false;
    }
    return (
      st === "started" ||
      st === "live" ||
      ps === "in_play" ||
      ps === "started"
    );
  }, [match, matchNotStarted, scoreCard]);

  const isCompletedMatch = useMemo(() => {
    if (!match || matchNotStarted) return false;
    if (match.resultMsg?.trim()) return true;
    const api = String(match.apiStatus ?? "").toLowerCase();
    if (api === "completed" || api === "finished" || api === "result") return true;
    const st = String(scoreCard?.status ?? "").toLowerCase();
    const ps = String(scoreCard?.play_status ?? "").toLowerCase();
    return st === "completed" || ps === "completed" || ps === "result";
  }, [match, matchNotStarted, scoreCard]);

  const livePitchStatusMessage = useMemo(
    () =>
      isLiveMatch
        ? formatLivePitchStatusMessage(scoreCard?.play_status)
        : "",
    [isLiveMatch, scoreCard?.play_status],
  );

  const dynamicFirstTabLabel = useMemo(() => {
    if (isCompletedMatch) return "Result";
    if (matchNotStarted) return "Upcoming";
    if (isLiveMatch) return "Live";
    return "Live";
  }, [isCompletedMatch, matchNotStarted, isLiveMatch]);

  const detailTabs = useMemo(
    () =>
      DETAIL_TABS.map((tab) =>
        tab.id === "over" ? { ...tab, label: dynamicFirstTabLabel } : tab,
      ),
    [dynamicFirstTabLabel],
  );

  const isStartToday = Boolean(
    matchStartMs != null && isSameCalendarDayInIST(matchStartMs, nowMs),
  );
  const countdownText = useMemo(() => {
    if (!matchStartMs || !isStartToday || !matchNotStarted) return null;
    return formatHMSFromMs(matchStartMs - nowMs);
  }, [matchStartMs, isStartToday, matchNotStarted, nowMs]);

  const startTimeIST = useMemo(
    () => (matchStartMs ? formatMatchTimeIST(matchStartMs) : ""),
    [matchStartMs],
  );
  const startTimeGMT = useMemo(() => {
    if (!matchStartMs) return "";
    return new Date(matchStartMs).toLocaleTimeString("en-GB", {
      timeZone: "UTC",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  }, [matchStartMs]);
  const startTimeLocal = useMemo(() => {
    if (!matchStartMs) return "";
    return new Date(matchStartMs).toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  }, [matchStartMs]);

  const resultSummaryLine = useMemo(() => {
    const fromScorecard = String(scoreCard?.result?.msg ?? "").trim();
    if (fromScorecard) return fixResultRunsGrammar(fromScorecard);
    const fromMatch = String(match?.resultMsg ?? "").trim();
    if (fromMatch) return fixResultRunsGrammar(fromMatch);
    const fallback = String(match?.status ?? "").trim();
    return fallback || "Match completed.";
  }, [scoreCard?.result?.msg, match?.resultMsg, match?.status]);

  const playerOfMatch = useMemo(() => {
    const rawResult =
      (scoreboardRaw as Record<string, unknown> | null | undefined)?.result ??
      scoreCard?.result;
    const pomRaw = (rawResult as Record<string, unknown> | undefined)?.pom;
    const pomList = Array.isArray(pomRaw) ? pomRaw : pomRaw ? [pomRaw] : [];
    const pomKey = String(pomList[0] ?? "").trim();
    if (!pomKey) return null;

    const sources: unknown[] = [
      scoreCard,
      scoreboardRaw,
      matchDetailRecord,
    ];
    let playersMap: Record<string, unknown> | null = null;
    for (const src of sources) {
      if (src == null || typeof src !== "object" || Array.isArray(src)) continue;
      const oi = (src as Record<string, unknown>).otherInfo as
        | Record<string, unknown>
        | undefined;
      const pm = oi?.players;
      if (pm && typeof pm === "object" && !Array.isArray(pm)) {
        playersMap = pm as Record<string, unknown>;
        break;
      }
    }

    const entry = playersMap?.[pomKey] as Record<string, unknown> | undefined;
    const nested = (entry?.player ?? entry) as Record<string, unknown> | undefined;
    const nameFromOtherInfo =
      strOrEmpty(nested?.name) ||
      strOrEmpty(nested?.full_name) ||
      strOrEmpty(nested?.player_name) ||
      strOrEmpty(nested?.short_name);

    const allPlayers: Record<string, unknown>[] = [];
    if (Array.isArray(scoreCard?.players)) {
      allPlayers.push(...(scoreCard.players as Record<string, unknown>[]));
    }
    const sbPlayers = (scoreboardRaw as Record<string, unknown> | null)?.players;
    if (Array.isArray(sbPlayers)) {
      allPlayers.push(...(sbPlayers as Record<string, unknown>[]));
    }
    const mdPlayers = (matchDetailRecord as Record<string, unknown> | null)?.players;
    if (Array.isArray(mdPlayers)) {
      allPlayers.push(...(mdPlayers as Record<string, unknown>[]));
    }

    const found = allPlayers.find((p) => {
      const keys = [p.key, p.player_key, p._id, p.id].map((v) =>
        String(v ?? "").trim(),
      );
      return keys.includes(pomKey);
    });

    const nameFromFlat =
      strOrEmpty(found?.name) ||
      strOrEmpty(found?.full_name) ||
      strOrEmpty(found?.player_name) ||
      strOrEmpty(found?.short_name);

    const squadMerged = [
      ...(Array.isArray(squadTeamA) ? squadTeamA : []),
      ...(Array.isArray(squadTeamB) ? squadTeamB : []),
    ] as Record<string, unknown>[];
    const squadHit = squadMerged.find(
      (p) => String(p?.key ?? "").trim() === pomKey,
    );

    const name = nameFromOtherInfo || nameFromFlat || "";
    if (!name.trim()) return null;

    const imageUrl =
      strOrEmpty(squadHit?.profile_pic) ||
      strOrEmpty(squadHit?.profile_image) ||
      strOrEmpty(squadHit?.profile_image_url) ||
      strOrEmpty(found?.profile_pic) ||
      strOrEmpty(found?.profile_image) ||
      strOrEmpty(found?.profile_image_url) ||
      strOrEmpty(found?.player_image) ||
      strOrEmpty(found?.player_image_url) ||
      strOrEmpty(found?.image_url) ||
      strOrEmpty(found?.avatar) ||
      strOrEmpty(nested?.profile_pic) ||
      strOrEmpty(nested?.profile_image);

    return { key: pomKey, name, imageUrl };
  }, [
    scoreCard,
    scoreboardRaw,
    matchDetailRecord,
    squadTeamA,
    squadTeamB,
  ]);

  function commentaryHighlightStyle(t: CommentaryType) {
  switch (t) {
    case "four":
      return styles.ballCardHighlightFour;
    case "six":
      return styles.ballCardHighlightSix;
    case "wicket":
      return styles.ballCardHighlightWicket;
    default:
      return null;
  }
}

 const renderCommentaryItem: ListRenderItem<CommentaryItem> = useCallback(
  ({ item }) => {
    const { headline, body, showRunSummary } = getCommentaryDisplayParts(item);
    const badge = outcomeBadgeColors(item.type);
    const label = commentaryTypeToShortLabel(item.type);
    const fallbackBody =
      !headline && !body ? stripHtmlForCommentary(item.text) : "";
    const highlightStyle = commentaryHighlightStyle(item.type);
    const isBigMoment = Boolean(highlightStyle);
 
    return (
      <View style={styles.commentaryRow}>
        <View style={styles.commentaryLeftCol}>
          {/* Continuous timeline line running behind every badge */}
          <View style={styles.commentaryTimelineLine} pointerEvents="none" />
          <Text style={styles.overLabelSmall}>{item.over}</Text>
          <View style={[styles.outcomeBadge, { backgroundColor: badge.bg }]}>
            <Text style={[styles.outcomeBadgeText, { color: badge.fg }]}>
              {label}
            </Text>
          </View>
        </View>
        <View style={[styles.ballCard, highlightStyle]}>
          {headline ? (
            <Text
              style={[
                styles.commentaryHeadline,
                isBigMoment && styles.commentaryHeadlineHighlight,
              ]}
              numberOfLines={3}
            >
              {headline}
              {showRunSummary ? (
                <Text style={styles.commentaryRunTag}> {item.runSummary}</Text>
              ) : null}
            </Text>
          ) : null}
          {body ? (
            <Text style={styles.commentaryText}>{body}</Text>
          ) : fallbackBody ? (
            <Text style={styles.commentaryText}>{fallbackBody}</Text>
          ) : null}
        </View>
      </View>
    );
  },
  [],
);
  const overTimelineRows = useMemo((): OverTimelineRow[] => {
    if (!commentaryItemsForList.length) return [];
    const grouped = new Map<
      number,
      { overNo: number; runs: number; entries: Array<{ item: CommentaryItem; ballNo: number }> }
    >();

    for (const item of commentaryItemsForList) {
      const m = String(item.over).match(/^(\d+)\.(\d+)/);
      if (!m) continue;
      const overNo = Number(m[1]);
      const ballNo = Number(m[2]);
      if (!Number.isFinite(overNo) || !Number.isFinite(ballNo)) continue;

      const bucket =
        grouped.get(overNo) ??
        (() => {
          const v = { overNo, runs: 0, entries: [] as Array<{ item: CommentaryItem; ballNo: number }> };
          grouped.set(overNo, v);
          return v;
        })();

      bucket.entries.push({ item, ballNo });
      bucket.runs += runsFromCommentaryTypeForOver(item.type);
    }

    return [...grouped.values()]
      .map((bucket) => {
        bucket.entries.sort((a, b) => {
          if (a.ballNo !== b.ballNo) return a.ballNo - b.ballNo;
          return a.item.id.localeCompare(b.item.id);
        });
        const newest = bucket.entries[bucket.entries.length - 1]?.item;
        const head = newest ? splitCommentaryHeadBody(newest).headline : "";
        const fb = newest ? stripHtmlForCommentary(newest.text).split(/\n/).map((x) => x.trim()).find(Boolean) : "";
        const summary = overTimelineSummaryBeforeColon(head || fb || "");
        return {
          id: `ov-${bucket.overNo}`,
          overNo: bucket.overNo,
          overLabel: `Ov ${bucket.overNo + 1}`,
          summary: summary || "Over details",
          runs: bucket.runs,
          balls: bucket.entries.map((entry, i) => ({
            id: `${bucket.overNo}-${entry.item.id}-${entry.ballNo}-${i}`,
            label: commentaryTypeToShortLabel(entry.item.type),
            type: entry.item.type,
            ballNo: entry.ballNo,
          })),
        };
      })
      .sort((a, b) => b.overNo - a.overNo);
  }, [commentaryItemsForList]);

  const renderOverTimelineRow: ListRenderItem<OverTimelineRow> = useCallback(
    ({ item }) => (
      <View style={styles.overTimelineRow}>
        <View style={styles.overTimelineOverCol}>
          <Text style={styles.overTimelineOverText}>{item.overLabel}</Text>
          <Text style={styles.overTimelineOverSub}>{item.balls.length} balls</Text>
        </View>
        <View style={styles.overTimelineBodyCol}>
          <Text style={styles.overTimelineSummary} numberOfLines={2}>
            {item.summary}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.overTimelineBallsWrap}>
              {item.balls.map((ball) => {
                const c = overBallChipColors(ball.type);
                return (
                  <View
                    key={ball.id}
                    style={[styles.overTimelineBallChip, { backgroundColor: c.bg }]}
                  >
                    <Text style={[styles.overTimelineBallTxt, { color: c.fg }]}>
                      {ball.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        </View>
        <View style={styles.overTimelineRunsCol}>
          <Text style={styles.overTimelineRunsTxt}>{item.runs}</Text>
        </View>
      </View>
    ),
    [],
  );

  const loadingInitial = Boolean(
    !matchNotStarted &&
      matchKey &&
      scoreLoading &&
      scoreboardRaw === undefined &&
      !scoreError,
  );

  const renderTabBody = () => {
    if (activeTab === "over" && match) {
      if (matchNotStarted) {
        const istValue = startTimeIST || match.startTimeLabel || "";
        return (
          <View key="body-upcoming" style={styles.upcomingWrap}>
            {/**
             * Only show the hero countdown when it's actually ticking. When the
             * match is more than a day away we used to render a `--:--:--`
             * placeholder; that's been dropped per the latest design.
             */}
            {countdownText ? (
              <View style={styles.upcomingHeroRow}>
                <Text style={styles.upcomingCount} numberOfLines={1}>
                  {countdownText}
                </Text>
                <Text style={styles.upcomingHeroLabel}>Start Time</Text>
              </View>
            ) : null}

            {/**
             * Horizontal time strip: IST / GMT / Local.
             *
             * - When the live countdown is ticking (today's match), hide the
             *   IST column because the countdown above is already IST-based
             *   and the duplicate looks redundant.
             * - When the countdown is absent (match in the future), show all
             *   three side-by-side so users can read the kickoff time in
             *   their preferred zone.
             */}
            <View style={styles.upcomingTimeStrip}>
              {!countdownText && istValue ? (
                <View style={styles.upcomingTimeCol}>
                  <Text style={styles.upcomingTimeValue} numberOfLines={1}>
                    {istValue}
                  </Text>
                  <Text style={styles.upcomingTimeZoneLabel} numberOfLines={1}>
                    IST
                  </Text>
                </View>
              ) : null}
              <View style={styles.upcomingTimeCol}>
                <Text style={styles.upcomingTimeValue} numberOfLines={1}>
                  {startTimeGMT || "—"}
                </Text>
                <Text style={styles.upcomingTimeZoneLabel} numberOfLines={1}>
                  GMT
                </Text>
              </View>
              <View style={styles.upcomingTimeCol}>
                <Text style={styles.upcomingTimeValue} numberOfLines={1}>
                  {startTimeLocal || "—"}
                </Text>
                <Text style={styles.upcomingTimeZoneLabel} numberOfLines={1}>
                  Local
                </Text>
              </View>
            </View>

            <View style={styles.upcomingArtWrap} pointerEvents="none">
              <Image
                source={UPCOMING_ILLUSTRATION}
                style={styles.upcomingArt}
                resizeMode="contain"
                fadeDuration={0}
                onError={(e) => {
                  if (__DEV__) {
                    console.warn(
                      "[UpcomingArt] image failed to load",
                      e?.nativeEvent,
                    );
                  }
                }}
              />
              <Text style={styles.upcomingArtCaption}>
                Live data will appear once the match starts.
              </Text>
            </View>
          </View>
        );
      }
      if (isCompletedMatch) {
        return (
          <View key="body-result" style={styles.resultWrap}>
            <Text style={styles.resultSummaryText}>{resultSummaryLine}</Text>
            <View style={styles.resultDivider} />
            {playerOfMatch?.name ? (
              <View style={styles.pomSection}>
                <Text style={styles.pomHeading}>PLAYER OF THE MATCH</Text>
                <View style={styles.pomRow}>
                  {playerOfMatch.imageUrl ? (
                    <Image
                      source={{ uri: playerOfMatch.imageUrl }}
                      style={styles.pomAvatar}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={[styles.pomAvatar, styles.pomAvatarFallback]}>
                      <Text style={styles.pomAvatarInitial}>
                        {playerOfMatch.name.charAt(0).toUpperCase() || "P"}
                      </Text>
                    </View>
                  )}
                  <Text style={styles.pomName} numberOfLines={2}>
                    {playerOfMatch.name}
                  </Text>
                </View>
              </View>
            ) : null}
          </View>
        );
      }
      return (
        <View key="body-live-over" style={styles.liveTabWrap}>
          {match ? (
            <LiveTabPanel
              scoreCard={scoreCard ?? undefined}
              matchDetail={matchDetailRecord}
              scoreSummaryLine={liveBattingSummaryLine}
              crrLine={crrDisplay}
              batters={liveTabBatters}
              bowlers={liveTabBowlers}
              partnershipRuns={livePartnershipFromBatters.runs}
              partnershipBalls={livePartnershipFromBatters.balls}
              lastWicket={liveTabLastWicket}
              extrasLine={liveTabExtrasLine}
              tossStatLine={liveTossStatLine}
              currentBowlerName={liveBowlerSideLabels.current}
              previousBowlerName={liveBowlerSideLabels.previous}
              scoreError={Boolean(scoreError)}
            />
          ) : null}
        </View>
      );
    }

    /** Info + Squads stay usable before the match; other tabs show the placeholder. */
    if (
      match &&
      matchNotStarted &&
      activeTab !== "info" &&
      activeTab !== "squads" &&
      activeTab !== "pointsTable" &&
      activeTab !== "over"
    ) {
      return (
        <View key="body-not-started" style={styles.notPlayedWrap}>
          <EmptyStateIllustration>
            <Text style={styles.notPlayedTitle}>Match not started</Text>
            <Text style={styles.notPlayedText}>
              This match has not been played yet. Come back after the toss for live scores and
              commentary.
            </Text>
          </EmptyStateIllustration>
        </View>
      );
    }

    if (activeTab === "info" && match) {
      return (
        <View key="body-info" style={styles.infoWrap}>
          <MatchDetailsInfoTab
            match={match}
            detail={matchDetailRecord}
            scoreCard={scoreCard ?? undefined}
          />
        </View>
      );
    }

    if (activeTab === "overInfo" && match) {
      return (
        <View key="body-overInfo" style={styles.overTimelineWrap}>
          {matchNotStarted ? (
            <View style={styles.notPlayedWrap}>
              <EmptyStateIllustration compact>
                <Text style={styles.placeholderTextCentered}>
                  Over-by-over feed appears after match starts.
                </Text>
              </EmptyStateIllustration>
            </View>
          ) : (
            <>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.overTimelineInningsScroller}
                contentContainerStyle={styles.overTimelineInningsRow}
              >
                {commentaryInningsChipsList.map((chip) => {
                  const active = chip.slot === commentaryInningsSlot;
                  return (
                    <Pressable
                      key={`over-chip-${chip.slot}`}
                      onPress={() => setCommentaryInningsUserPick(chip.slot)}
                      style={[
                        styles.overTimelineInningsChip,
                        active && styles.overTimelineInningsChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.overTimelineInningsTxt,
                          active && styles.overTimelineInningsTxtActive,
                        ]}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                      >
                        {chip.label} ({chip.slot === 0 ? "1st Inn" : "2nd Inn"})
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
              <View style={styles.overTimelineHeader}>
                <Text style={styles.overTimelineHeaderOvers}>Overs</Text>
                <Text style={styles.overTimelineHeaderBalls}>Balls</Text>
                <Text style={styles.overTimelineHeaderRuns}>Runs</Text>
              </View>
              {overTimelineRows.length === 0 ? (
                <View style={styles.overTimelineEmptyWrap}>
                  <Text style={styles.overTimelineEmptyText}>
                    No over timeline available yet.
                  </Text>
                </View>
              ) : (
                <FlatList
                  data={overTimelineRows}
                  keyExtractor={(item) => item.id}
                  renderItem={renderOverTimelineRow}
                  contentContainerStyle={styles.overTimelineList}
                  showsVerticalScrollIndicator={false}
                />
              )}
            </>
          )}
        </View>
      );
    }

    if (activeTab === "scorecard" && match) {
      return (
        <View key={`body-${activeTab}`} style={styles.scorecardWrap}>
          <ScoreBoardAllComponents
            matchKey={matchKey}
            scoreboardData={scoreCard}
            scoreboardRaw={scoreboardRaw}
            ballRows={mergedBallRows}
            match={match}
            matchDetailRecord={matchDetailRecord}
            isLoading={Boolean(
              scoreLoading && scoreboardRaw === undefined && !scoreError,
            )}
            isError={Boolean(scoreError)}
          />
        </View>
      );
    }

    if (activeTab === "stats" && match) {
      return (
        <View key={`body-${activeTab}`} style={styles.statsWrap}>
          <MatchStatsSection
            match={match}
            scoreCard={scoreCard ?? undefined}
            ballRows={mergedBallRows}
          />
        </View>
      );
    }

    if (activeTab === "squads" && match) {
      return (
        <View key={`body-${activeTab}`} style={styles.squadWrap}>
          <View style={styles.squadTeamRow}>
            <Pressable
              style={[
                styles.squadChip,
                squadSide === "teamA" && styles.squadChipActive,
              ]}
              onPress={() => setSquadSide("teamA")}
            >
              <Text
                style={[
                  styles.squadChipTxt,
                  squadSide === "teamA" && styles.squadChipTxtActive,
                ]}
                numberOfLines={1}
              >
                {match.teamA.name}
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.squadChip,
                squadSide === "teamB" && styles.squadChipActive,
              ]}
              onPress={() => setSquadSide("teamB")}
            >
              <Text
                style={[
                  styles.squadChipTxt,
                  squadSide === "teamB" && styles.squadChipTxtActive,
                ]}
                numberOfLines={1}
              >
                {match.teamB.name}
              </Text>
            </Pressable>
          </View>
          {squadLoading ? (
            <View style={styles.squadLoading}>
              <ActivityIndicator color={Colors.primary} />
            </View>
          ) : (
            <ScrollView
              key={`squads-sections-${squadSide}`}
              style={styles.squadList}
              contentContainerStyle={
                squadSections.reduce((n, s) => n + s.data.length, 0) === 0
                  ? [styles.squadListContent, styles.squadListContentEmpty]
                  : styles.squadListContent
              }
              showsVerticalScrollIndicator={false}
            >
              {squadSections.reduce((n, s) => n + s.data.length, 0) === 0 ? (
                <EmptyStateIllustration>
                  <Text style={styles.emptyTextUnderIllustration}>
                    {!team1Key && !team2Key
                      ? "Add team keys on the match to load squads, or wait for scorecard players."
                      : "No players in this squad yet."}
                  </Text>
                </EmptyStateIllustration>
              ) : (
                squadSections.map((sec) => (
                  <View key={`${squadSide}-${sec.title}`}>
                    <View style={styles.squadSectionHeader}>
                      <Text style={styles.squadSectionTitle}>{sec.title}</Text>
                    </View>
                    {chunkPairs(sec.data).map((pair, rowIdx) => (
                      <View
                        key={`${sec.title}-r${rowIdx}`}
                        style={styles.squadGridRow}
                      >
                        {pair.map((item, colIdx) => {
                          if (!item) {
                            return (
                              <View
                                key={`pad-${squadSide}-${sec.title}-${rowIdx}-${colIdx}`}
                                style={styles.squadCardCell}
                              />
                            );
                          }
                          const itemKey = (
                            item.playerKey ?? item.id ?? ""
                          )
                            .toString()
                            .trim();
                          const isCaptain =
                            Boolean(squadCaptainKey) &&
                            itemKey === squadCaptainKey;
                          const isKeeper =
                            Boolean(squadKeeperKey) &&
                            itemKey === squadKeeperKey;
                          return (
                            <View
                              key={`sq-${squadSide}-${sec.title}-r${rowIdx}-c${colIdx}-${item.playerKey ?? item.id}`}
                              style={styles.squadCardCell}
                            >
                              <SquadPlayerCard
                                item={item}
                                onPress={openPlayerDetail}
                                isCaptain={isCaptain}
                                isKeeper={isKeeper}
                              />
                            </View>
                          );
                        })}
                      </View>
                    ))}
                  </View>
                ))
              )}
            </ScrollView>
          )}
        </View>
      );
    }

    if (activeTab === "pointsTable" && match) {
      return (
        <ScrollView
          key="body-pointsTable"
          style={styles.pointsTableWrap}
          contentContainerStyle={[
            styles.pointsTableContent,
            !tournamentKey && styles.pointsTableContentEmpty,
          ]}
          showsVerticalScrollIndicator={false}
        >
          {!tournamentKey ? (
            <EmptyStateIllustration>
              <Text style={styles.placeholderTextCentered}>
                Tournament standings are not linked to this match yet.
              </Text>
            </EmptyStateIllustration>
          ) : (
            <TournamentPointsTable
              payload={pointsPayload}
              isLoading={pointsLoading}
              isError={pointsError}
              onRetry={refetchPoints}
              tournamentKey={tournamentKey}
              emptyMessage="No standings published for this tournament yet."
              unavailableMessage="Could not load the points table."
            />
          )}
        </ScrollView>
      );
    }

    if (activeTab !== "commentary") {
      const title = detailTabs.find((t) => t.id === activeTab)?.label ?? "";
      return (
        <View key={`body-${activeTab}`} style={styles.placeholderWrap}>
          <EmptyStateIllustration>
            <Text style={styles.placeholderTitle}>{title}</Text>
            <Text style={styles.placeholderTextCentered}>
              {scoreError
                ? "Score data unavailable."
                : "This section is ready for API integration."}
            </Text>
          </EmptyStateIllustration>
        </View>
      );
    }

    return (
      <View key={`body-${activeTab}`} style={styles.commentaryWrap}>
        <FlatList
          key="commentary-flatlist"
          data={commentaryDisplayList}
          keyExtractor={(item) => item.id}
          extraData={commentaryListExtra}
          showsVerticalScrollIndicator={false}
          initialNumToRender={12}
          maxToRenderPerBatch={10}
          windowSize={7}
          updateCellsBatchingPeriod={40}
          removeClippedSubviews
          contentContainerStyle={[
            styles.commentaryList,
            commentaryDisplayList.length === 0 && styles.commentaryListEmpty,
          ]}
          ListHeaderComponent={
            matchNotStarted ? null : (
              <LiveTabAboveCommentary
                battingSummaryLine={liveBattingSummaryLine}
                batters={liveTabBatters}
                bowlers={liveTabBowlers}
                inningsChips={commentaryInningsChipsList}
                selectedCommentaryInnings={commentaryInningsSlot}
                onSelectCommentaryInnings={setCommentaryInningsUserPick}
              />
            )
          }
          renderItem={renderCommentaryItem}
          ListEmptyComponent={
            <EmptyStateIllustration compact>
              <Text style={styles.emptyTextUnderIllustration}>
                No commentary yet.
              </Text>
            </EmptyStateIllustration>
          }
        />
      </View>
    );
  };

  if (!match) {
    return (
      <SafeAreaView
        style={[styles.safe, styles.missingMatchSafe]}
        edges={["bottom", "left", "right"]}
      >
        <EmptyStateIllustration>
          <Text style={styles.emptyTextUnderIllustration}>
            Missing match. Go back and open a live match again.
          </Text>
        </EmptyStateIllustration>
      </SafeAreaView>
    );
  }

  const isTestMatch = match?.matchFormat?.toLowerCase().includes("test");

  // console.log("one of the match details", match?.play?.first_batting);

    const isTeamBBattingFirst = match?.play?.first_batting === "b";
    console.log("isTeamBBattingFirst", match?.play);


  return (
    <SafeAreaView style={styles.safe} edges={["bottom", "left", "right"]}>
      {loadingInitial ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : null}

      <View
        style={[
          styles.scoreStrip,
          (isLiveMatch || matchNotStarted || isCompletedMatch) && styles.scoreStripLive,
        ]}
      >
        {isLiveMatch || matchNotStarted || isCompletedMatch ? (
          <>
            <View style={[styles.matchInfoRow, styles.matchInfoRowLive]}>
              <Text
                style={[styles.matchInfoText, styles.matchInfoTextLive]}
                numberOfLines={1}
              >
                {match.matchInfo}
              </Text>
              <View style={styles.matchHeaderRight}>
                {isLiveMatch ? (
                  <Text style={styles.matchHeaderLive} numberOfLines={1}>
                    LIVE
                  </Text>
                ) : (
                  <>
                    {matchHeaderDateLabel ? (
                      <Text
                        style={[styles.matchHeaderDate, styles.matchHeaderDateLive]}
                        numberOfLines={1}
                      >
                        {matchHeaderDateLabel}
                      </Text>
                    ) : null}
                    {notStartedScheduleLines?.timeLine ? (
                      <Text
                        style={[styles.matchHeaderTime, styles.matchHeaderTimeLive]}
                        numberOfLines={1}
                      >
                        {notStartedScheduleLines.timeLine}
                      </Text>
                    ) : null}
                  </>
                )}
              </View>
            </View>
            <View style={styles.liveTeamsAndPitch}>
              <View style={styles.liveMainRow}>
                {isTeamBBattingFirst ? (
                  <>
                    <View style={[styles.liveTeamSide, styles.liveTeamSideLeft]}>
                      <View style={styles.liveTeamTopRow}>
                        <TeamFlagImage
                          flagUri={match.teamB.flagImage}
                          fallbackCode={match.teamB.code}
                          style={styles.liveTeamFlag}
                        />
                        <Text style={styles.liveTeamShort} numberOfLines={1}>
                          {match.teamB.short}
                        </Text>
                      </View>
                      <View style={styles.liveScoreRow}>
                        <Text style={styles.liveScoreMain}  numberOfLines={isTestMatch ? 2 : 1}>
                          {liveHeaderSplitB.core}
                        </Text>
                        {liveHeaderSplitB.overs ? (
                          <Text style={styles.liveScoreOvers} numberOfLines={1}>
                            {liveHeaderSplitB.overs}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                    <View style={styles.livePitchCenterColumn}>
                      {isLiveMatch ? (
                        livePitchStatusMessage ? (
                          <View style={styles.livePitchStatusWrap}>
                            <Text style={styles.livePitchStatusText} numberOfLines={2}>
                              {livePitchStatusMessage}
                            </Text>
                          </View>
                        ) : (
                          <View
                            style={[styles.pitchAnimationWrap, styles.pitchAnimationWrapLive]}
                          >
                            <Image
                              source={PITCH_IMAGE}
                              style={[styles.pitchImage, styles.pitchImageLive]}
                              resizeMode="contain"
                            />
                            {showLottieColumn ? (
                              <View style={styles.pitchLottieCenter} pointerEvents="none">
                                <View style={styles.pitchLottieInner}>
                                  <LottieView
                                    key={`${latestCommentaryBall?.id ?? "none"}-${lottiePlayKey}`}
                                    source={ANIMATION_BY_TYPE[currentHighlightType]}
                                    autoPlay
                                    loop={false}
                                    style={styles.pitchAnimationLive}
                                    resizeMode="contain"
                                    speed={1}
                                    onAnimationFinish={(isCancelled) => {
                                      if (isCancelled) return;
                                      if (hideLottieTimeoutRef.current) {
                                        clearTimeout(hideLottieTimeoutRef.current);
                                      }
                                      hideLottieTimeoutRef.current = setTimeout(() => {
                                        setShowLottieColumn(false);
                                        hideLottieTimeoutRef.current = null;
                                      }, 3000);
                                    }}
                                  />
                                </View>
                              </View>
                            ) : null}
                          </View>
                        )
                      ) : (
                        <View style={styles.upcomingCenterWrap}>
                          <Text style={styles.upcomingCenterStatus}>
                            {isCompletedMatch ? "Completed" : "Not started"}
                          </Text>
                        </View>
                      )}
                    </View>
                    <View style={[styles.liveTeamSide, styles.liveTeamSideRight]}>
                      <View style={[styles.liveTeamTopRow, styles.liveTeamTopRowRight]}>
                        <TeamFlagImage
                          flagUri={match.teamA.flagImage}
                          fallbackCode={match.teamA.code}
                          style={styles.liveTeamFlag}
                        />
                        <Text
                          style={[styles.liveTeamShort, styles.liveTeamShortRight]}
                          numberOfLines={1}
                        >
                          {match.teamA.short}
                        </Text>
                      </View>
                      <View
                        style={[styles.liveScoreRow, styles.liveScoreRowRight]}
                      >
                        <Text style={styles.liveScoreMain}  numberOfLines={isTestMatch ? 2 : 1}>
                          {liveHeaderSplitA.core}
                        </Text>
                        {liveHeaderSplitA.overs ? (
                          <Text style={styles.liveScoreOvers} numberOfLines={1}>
                            {liveHeaderSplitA.overs}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  </>
                ) : (
                  <>
                    <View style={[styles.liveTeamSide, styles.liveTeamSideLeft]}>
                      <View style={styles.liveTeamTopRow}>
                        <TeamFlagImage
                          flagUri={match.teamA.flagImage}
                          fallbackCode={match.teamA.code}
                          style={styles.liveTeamFlag}
                        />
                        <Text style={styles.liveTeamShort} numberOfLines={1}>
                          {match.teamA.short}
                        </Text>
                      </View>
                      <View style={styles.liveScoreRow}>
                        <Text style={styles.liveScoreMain}  numberOfLines={isTestMatch ? 2 : 1}>
                          {liveHeaderSplitA.core}
                        </Text>
                        {liveHeaderSplitA.overs ? (
                          <Text style={styles.liveScoreOvers} numberOfLines={1}>
                            {liveHeaderSplitA.overs}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                    <View style={styles.livePitchCenterColumn}>
                      {isLiveMatch ? (
                        livePitchStatusMessage ? (
                          <View style={styles.livePitchStatusWrap}>
                            <Text style={styles.livePitchStatusText} numberOfLines={2}>
                              {livePitchStatusMessage}
                            </Text>
                          </View>
                        ) : (
                          <View
                            style={[styles.pitchAnimationWrap, styles.pitchAnimationWrapLive]}
                          >
                            <Image
                              source={PITCH_IMAGE}
                              style={[styles.pitchImage, styles.pitchImageLive]}
                              resizeMode="contain"
                            />
                            {showLottieColumn ? (
                              <View style={styles.pitchLottieCenter} pointerEvents="none">
                                <View style={styles.pitchLottieInner}>
                                  <LottieView
                                    key={`${latestCommentaryBall?.id ?? "none"}-${lottiePlayKey}`}
                                    source={ANIMATION_BY_TYPE[currentHighlightType]}
                                    autoPlay
                                    loop={false}
                                    style={styles.pitchAnimationLive}
                                    resizeMode="contain"
                                    speed={1}
                                    onAnimationFinish={(isCancelled) => {
                                      if (isCancelled) return;
                                      if (hideLottieTimeoutRef.current) {
                                        clearTimeout(hideLottieTimeoutRef.current);
                                      }
                                      hideLottieTimeoutRef.current = setTimeout(() => {
                                        setShowLottieColumn(false);
                                        hideLottieTimeoutRef.current = null;
                                      }, 3000);
                                    }}
                                  />
                                </View>
                              </View>
                            ) : null}
                          </View>
                        )
                      ) : (
                        <View style={styles.upcomingCenterWrap}>
                          <Text style={styles.upcomingCenterStatus}>
                            {isCompletedMatch ? "Completed" : "Not started"}
                          </Text>
                        </View>
                      )}
                    </View>
                    <View style={[styles.liveTeamSide, styles.liveTeamSideRight]}>
                      <View style={[styles.liveTeamTopRow, styles.liveTeamTopRowRight]}>
                        <TeamFlagImage
                          flagUri={match.teamB.flagImage}
                          fallbackCode={match.teamB.code}
                          style={styles.liveTeamFlag}
                        />
                        <Text
                          style={[styles.liveTeamShort, styles.liveTeamShortRight]}
                          numberOfLines={1}
                        >
                          {match.teamB.short}
                        </Text>
                      </View>
                      <View
                        style={[styles.liveScoreRow, styles.liveScoreRowRight]}
                      >
                        <Text style={styles.liveScoreMain}  numberOfLines={isTestMatch ? 2 : 1}>
                          {liveHeaderSplitB.core}
                        </Text>
                        {liveHeaderSplitB.overs ? (
                          <Text style={styles.liveScoreOvers} numberOfLines={1}>
                            {liveHeaderSplitB.overs}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  </>
                )}
              </View>
            </View>
          </>
        ) : (
          <View style={styles.scoreTopRow}>
            <View style={styles.teamsColumn}>
              <View style={styles.matchInfoRow}>
                <Text style={styles.matchInfoText} numberOfLines={1}>
                  {match.matchInfo}
                </Text>
                {matchNotStarted &&
                (matchHeaderDateLabel || notStartedScheduleLines?.timeLine) ? (
                  <View style={styles.matchHeaderRight}>
                    {matchHeaderDateLabel ? (
                      <Text style={styles.matchHeaderDate} numberOfLines={1}>
                        {matchHeaderDateLabel}
                      </Text>
                    ) : null}
                    {notStartedScheduleLines?.timeLine ? (
                      <Text
                        style={styles.matchHeaderTime}
                        numberOfLines={1}
                      >
                        {notStartedScheduleLines.timeLine}
                      </Text>
                    ) : null}
                  </View>
                ) : !matchNotStarted && matchHeaderDateLabel ? (
                  <View style={styles.matchHeaderRight}>
                    <Text style={styles.matchHeaderDate} numberOfLines={1}>
                      {matchHeaderDateLabel}
                    </Text>
                  </View>
                ) : null}
              </View>
              <View style={styles.teamsWrap}>
                <Text style={styles.teamRow}>
                  <Text style={styles.teamName}>{match?.teamA?.name}</Text>{" "}
                  <Text style={styles.teamScore}>{headerTeamAScoreLine}</Text>
                </Text>
                <Text style={styles.teamRow}>
                  <Text style={styles.teamName}>{match.teamB.name}</Text>{" "}
                  <Text style={styles.teamScore}>{headerTeamBScoreLine}</Text>
                </Text>
                {!isCompletedMatch ? (
                  <Text style={styles.status}>{statusLine}</Text>
                ) : null}
              </View>
            </View>
          </View>
        )}
        {!matchNotStarted ? (
          <RecentBallsStrip
            circles={recentBallCircles}
            overDisplay={currentOverSummary?.overDisplay}
            overTotalRuns={currentOverSummary?.totalRuns}
            tone={isLiveMatch || isCompletedMatch ? "liveDark" : "default"}
          />
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabsScroll}
        contentContainerStyle={styles.tabsScrollContent}
      >
        {detailTabs.map((tab) => {
          const selected = tab.id === activeTab;
          return (
            <Pressable
              key={tab.id}
              style={styles.tabButton}
              onPress={() => {
                setActiveTab(tab.id);
              }}
            >
              <Text style={[styles.tabText, selected && styles.tabTextSelected]}>
                {tab.label}
              </Text>
              {selected ? <View style={styles.tabUnderline} /> : null}
            </Pressable>
          );
        })}
      </ScrollView>

      {renderTabBody()}
    </SafeAreaView>
  );
};

export default LiveMatchDetails;
