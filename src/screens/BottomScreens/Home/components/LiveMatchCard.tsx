import React, { useEffect, useMemo, useRef } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { Colors } from "../../../../Theme/colors";
import { TeamFlagImage } from "./TeamFlagImage";
import {
  getHomeCardNoteFooter,
  getRightColumnText,
  isShowingScheduleInsteadOfScores,
} from "./matchCardSchedule";

/** Optional score row from API: team key → runs string */
export type LiveMatchScoreEntry = {
  team: string;
  score: string;
};

export type LiveMatch = {
  id: string;
  live: boolean;
  matchInfo: string;
  /** Top line on list cards, e.g. "Match 12 • ICC Men's T20 World Cup" */
  cardSubtitle?: string;
  venue?: string;
  startTimeLabel?: string;
  /** Group matches under section headers (Matches tab). */
  groupDateLabel?: string;
  /** Epoch ms for sorting date sections (Matches tab). */
  groupDateSortMs?: number;
  /** Raw API `status` (e.g. `not_started`) — for Matches tab card logic. */
  apiStatus?: string;
  /** Short schedule date when scores are not available, e.g. "Mar 9, 2026". */
  scheduleDateLabel?: string;
  /** API `note` — shown on home card footer (not venue). */
  note?: string;
  /** Toss result line, shown before the match starts once toss is available. */
  tossLine?: string;
  /** `result.msg` when match is completed / finished — shown in footer first. */
  resultMsg?: string;
  /** Home filter chips — derived from API + heuristics. */
  isInternationalMatch?: boolean;
  isWomenMatch?: boolean;
  /** API e.g. `16.1°C|Partly cloudy` — Info tab + merged with match-by-id payload */
  weather?: string;
  /** API nested umpires (`match_umpires`, `match_referee`, etc.) */
  umpires?: Record<string, unknown>;
  teamA: {
    name: string;
    short: string;
    score: string;
    code: string;
    /** API `team1.flag_image` */
    flagImage?: string;
  };
  teamB: {
    name: string;
    short: string;
    score: string;
    code: string;
    flagImage?: string;
  };
  status: string;
  /** `team_1` / `team_2` keys from API — used to map innings to columns */
  team1Key?: string;
  team2Key?: string;
  /** Copy of `match.score[]` for lookup by team key */
  scoreEntries?: LiveMatchScoreEntry[];
  /** Match ended (completed / result) — Matches tab filters. */
  matchFinished?: boolean;
  /** e.g. `t20`, `odi`, `test` — shown uppercase before match title on list cards. */
  matchFormat?: string;
  play?: Record<string, unknown>;
  play_status: string;
  playStatus: string;
};

type Props = {
  item: LiveMatch;
  /** Dark card on home carousel; default keeps light card. */
  visualVariant?: "default" | "homeDark";
};

const styles = StyleSheet.create({
  card: {
    width: 280,
    backgroundColor: Colors.white,
    borderRadius: 14,
    padding: 14,
    marginRight: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    borderLeftWidth: 3,
    shadowColor: Colors.black,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardHomeDark: {
    backgroundColor: Colors.homeLiveCard,
    borderColor: Colors.homeLiveCardBorder,
    borderRadius: 16,
    borderLeftWidth: 3,
    shadowOpacity: 0,
    shadowRadius: 0,
    shadowOffset: { width: 0, height: 0 },
    elevation: 0,
  },
  // Left accent strip color per status — kept in sync with the badge colors
  // and with the same live / upcoming / completed logic used to filter tabs.
  cardAccentLive: {
    borderLeftColor: Colors.trendingRed,
  },
  cardAccentUpcoming: {
    borderLeftColor: Colors.featuredBadge,
  },
  cardAccentCompleted: {
    borderLeftColor: Colors.homeLiveAccent,
  },

  /* ---------- Top row ---------- */
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    gap: 8,
  },
  liveHeaderLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    minWidth: 0,
    marginRight: 4,
  },
  livePillWrap: {
    position: "relative",
    alignSelf: "flex-start",
    overflow: "hidden",
    borderRadius: 12,
  },
  livePillSolid: {
    backgroundColor: Colors.trendingRed,
    borderRadius: 12,
  },
  livePillFlash: {
    backgroundColor: "rgba(255,255,255,0.45)",
    borderRadius: 12,
  },
  livePillInner: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 0,
    paddingHorizontal: 7,
    paddingVertical: 3,
    gap: 4,
  },
  liveDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Colors.white,
  },
  liveText: {
    fontSize: 9,
    fontWeight: "800",
    color: Colors.white,
    letterSpacing: 0.35,
  },
  completedLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: Colors.homeLiveAccent,
    letterSpacing: 0.3,
  },
  upcomingPillWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  upcomingLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: Colors.featuredBadge,
    letterSpacing: 0.3,
  },
  /** Match format badge, e.g. "2ND TEST" — replaces plain floating text */
  matchLabelBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: Colors.background2 ?? "rgba(0,0,0,0.05)",
    maxWidth: 150,
  },
  matchLabelBadgeHome: {
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  matchInfo: {
    fontSize: 10.5,
    fontWeight: "700",
    color: Colors.textMuted,
    textAlign: "right",
    letterSpacing: 0.2,
  },
  matchInfoHome: {
    color: Colors.textLight,
  },

  /* ---------- Scores ---------- */
  scoreBlock: {
    marginBottom: 8,
  },
  teamRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 5,
  },
  miniFlag: {
    width: 22,
    height: 22,
    marginRight: 8,
    borderRadius: 4,
  },
  teamName: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: Colors.primary,
  },
  teamNameHome: {
    color: Colors.homeLiveText,
  },
  score: {
    fontSize: 15,
    fontWeight: "800",
    color: Colors.text,
    minWidth: 52,
    maxWidth: 112,
    textAlign: "right",
  },
  scoreHome: {
    color: Colors.homeLiveText,
  },
  scoreSchedule: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.textMuted,
  },
  scoreScheduleHome: {
    color: Colors.textLight,
  },
  scoreSpacer: {
    minWidth: 52,
  },

  /* ---------- Status / note footer ---------- */
  statusWrap: {
    marginBottom: 8,
  },
  status: {
    fontSize: 12,
    color: Colors.textMuted,
    lineHeight: 16,
    fontWeight: "500",
  },
  statusHome: {
    color: Colors.textLight,
  },
  statusNotStarted: {
    color: Colors.trendingRed,
    fontWeight: "700",
  },
  statusUpcoming: {
    color: Colors.featuredBadge,
    fontWeight: "700",
  },

  /* ---------- Bottom bar: venue + actions in ONE row ---------- */
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginBottom: 8,
  },
  dividerHome: {
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  venueChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minWidth: 0,
  },
  venueText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: "600",
    color: Colors.textMuted,
  },
  venueTextHome: {
    color: Colors.textLight,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 6,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: Colors.background2 ?? "rgba(31,111,74,0.08)",
  },
  actionBtnHome: {
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  actionText: {
    fontSize: 11,
    fontWeight: "700",
    color: Colors.primary,
  },
  actionTextHome: {
    color: Colors.homeLiveAccent,
  },
});

/** Red LIVE badge — white label; bright overlay flickers on top of solid red. */
function LiveMatchLivePill() {
  const flicker = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(flicker, {
          toValue: 1,
          duration: 480,
          useNativeDriver: true,
        }),
        Animated.timing(flicker, {
          toValue: 0,
          duration: 520,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [flicker]);

  const flashOpacity = flicker.interpolate({
    inputRange: [0, 1],
    outputRange: [0.08, 0.38],
  });

  return (
    <View style={styles.livePillWrap}>
      <View style={[StyleSheet.absoluteFillObject, styles.livePillSolid]} />
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFillObject,
          styles.livePillFlash,
          { opacity: flashOpacity },
        ]}
      />
      <View style={styles.livePillInner}>
        <View style={styles.liveDot} />
        <Text style={styles.liveText}>LIVE</Text>
      </View>
    </View>
  );
}

const LiveMatchCard = ({ item, visualVariant = "default" }: Props) => {
  const navigation = useNavigation<any>();
  const rightA = getRightColumnText(item, "a");
  const rightB = getRightColumnText(item, "b");
  const noteFooter = getHomeCardNoteFooter(item);
  const scheduleMode = isShowingScheduleInsteadOfScores(item);
  const dark = visualVariant === "homeDark";
  const venueLine = useMemo(() => String(item.venue ?? "").trim(), [item.venue]);

  // Same status logic used to build the Live / Upcoming / Completed tabs,
  // kept here as the single source of truth for this card's accent + badge.
  const matchStatus: "live" | "upcoming" | "completed" = item.live
    ? "live"
    : item.matchFinished
    ? "completed"
    : "upcoming";

  const cardAccentStyle =
    matchStatus === "live"
      ? styles.cardAccentLive
      : matchStatus === "completed"
      ? styles.cardAccentCompleted
      : styles.cardAccentUpcoming;

  // Check if Team B is batting first
  const isTeamBBattingFirst = item?.play?.first_batting === "b";

  // Get match label
  const getMatchFormatLabel = (format?: string) => {
    switch (format?.toLowerCase()) {
      case "oneday":
      case "odi":
        return "ODI";
      case "t20":
        return "T20";
      case "test":
        return "Test";
      case "t10":
        return "T10";
      default:
        return format?.toUpperCase() || "";
    }
  };

  const matchLabel = `${item.cardSubtitle?.replace("Match", "").trim()} ${getMatchFormatLabel(
    item.matchFormat
  )}`.trim();

  const teamRows = isTeamBBattingFirst
    ? [
        { team: item.teamB, right: rightB, key: "b" },
        { team: item.teamA, right: rightA, key: "a" },
      ]
    : [
        { team: item.teamA, right: rightA, key: "a" },
        { team: item.teamB, right: rightB, key: "b" },
      ];

  return (
    <Pressable
      style={[styles.card, cardAccentStyle, dark && styles.cardHomeDark]}
      onPress={() =>
        navigation.navigate("LiveMatchDetails", {
          match: item,
        })
      }
    >
      {/* Top row: live/completed status + format badge */}
      <View style={styles.topRow}>
        <View style={styles.liveHeaderLeft}>
          {matchStatus === "live" ? (
            <LiveMatchLivePill />
          ) : matchStatus === "completed" ? (
            <Text style={styles.completedLabel} numberOfLines={1}>
              Completed
            </Text>
          ) : (
            <View style={styles.upcomingPillWrap}>
              <MaterialCommunityIcons
                name="clock-outline"
                size={12}
                color={Colors.featuredBadge}
              />
              <Text style={styles.upcomingLabel} numberOfLines={1}>
                Upcoming
              </Text>
            </View>
          )}
        </View>
        {matchLabel ? (
          <View style={[styles.matchLabelBadge, dark && styles.matchLabelBadgeHome]}>
            <Text style={[styles.matchInfo, dark && styles.matchInfoHome]} numberOfLines={1}>
              {matchLabel}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Scores */}
      <View style={styles.scoreBlock}>
        {teamRows.map(({ team, right, key }) => (
          <View style={styles.teamRow} key={key}>
            <TeamFlagImage
              flagUri={team?.flagImage}
              fallbackCode={team?.code}
              style={styles.miniFlag}
            />
            <Text style={[styles.teamName, dark && styles.teamNameHome]} numberOfLines={1}>
              {team?.name}
            </Text>
            {right ? (
              <Text
                style={[
                  styles.score,
                  dark && styles.scoreHome,
                  scheduleMode && (dark ? styles.scoreScheduleHome : styles.scoreSchedule),
                ]}
                numberOfLines={2}
              >
                {right}
              </Text>
            ) : (
              <View style={styles.scoreSpacer} />
            )}
          </View>
        ))}
      </View>

      {/* Footer note (e.g. "Day 4: Stumps - SL lead by 142 runs") */}
      {noteFooter.text ? (
        <View style={styles.statusWrap}>
          <Text
            style={[
              styles.status,
              dark && styles.statusHome,
              noteFooter.useBlue && styles.statusUpcoming,
              noteFooter.useRed && styles.statusNotStarted,
            ]}
            numberOfLines={1}
          >
            {noteFooter.text}
          </Text>
        </View>
      ) : null}

      <View style={[styles.divider, dark && styles.dividerHome]} />

      {/* Single compact bottom bar: venue (left, truncates) + action chips (right) */}
      <View style={styles.bottomBar}>
        {venueLine ? (
          <View style={styles.venueChip}>
            <MaterialCommunityIcons
              name="map-marker-outline"
              size={13}
              color={dark ? Colors.textLight : Colors.textMuted}
            />
            <Text
              style={[styles.venueText, dark && styles.venueTextHome]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {venueLine}
            </Text>
          </View>
        ) : (
          <View style={{ flex: 1 }} />
        )}

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.actionBtn, dark && styles.actionBtnHome]}
            onPress={() => navigation.navigate("MatchSchedule")}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons
              name="calendar-blank-outline"
              size={12}
              color={dark ? Colors.homeLiveAccent : Colors.primary}
            />
            <Text style={[styles.actionText, dark && styles.actionTextHome]}>Schedule</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, dark && styles.actionBtnHome]}
            onPress={() =>
              navigation.navigate("LiveMatchDetails", {
                match: item,
                initialTab: "pointsTable",
              })
            }
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons
              name="table-large"
              size={12}
              color={dark ? Colors.homeLiveAccent : Colors.primary}
            />
            <Text style={[styles.actionText, dark && styles.actionTextHome]}>Table</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Pressable>
  );
};

export default LiveMatchCard;