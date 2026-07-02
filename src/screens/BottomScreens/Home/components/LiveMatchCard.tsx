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
    borderRadius: 12,
    padding: 16,
    marginRight: 12,
    borderWidth: 1,
    borderColor: Colors.border,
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
    shadowOpacity: 0,
    shadowRadius: 0,
    shadowOffset: { width: 0, height: 0 },
    elevation: 0,
  },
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
    paddingHorizontal: 6,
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
  matchInfo: {
    flex: 1,
    marginLeft: 8,
    fontSize: 11,
    color: Colors.textMuted,
    textAlign: "right",
  },
  matchInfoHome: {
    color: Colors.textLight,
  },
  completedLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: Colors.homeLiveAccent,
    letterSpacing: 0.3,
  },
  scoreBlock: {
    marginBottom: 10,
  },
  teamRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  miniFlag: {
    width: 22,
    height: 22,
    marginRight: 8,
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
  statusWrap: {
    marginBottom: 12,
    minHeight: 32,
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
  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerHome: {
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  venueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
    marginBottom: 6,
    minHeight: 18,
  },
  venueText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
    color: Colors.textMuted,
    lineHeight: 16,
  },
  venueTextHome: {
    color: Colors.textLight,
  },
  btnRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 1,
  },
  scheduleBtnLeft: {
    marginRight: 8,
  },
  scheduleBtn: {
    flex: 1,
    paddingVertical:5,
    alignItems: "center",
  },
  scheduleText: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.primary,
  },
  scheduleTextHome: {
    color: Colors.homeLiveAccent,
    fontWeight: "800",
    letterSpacing: 0.6,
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
console.log('LiveMatchCard - item:', item);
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
  )}`;

  return (
    <Pressable
      style={[styles.card, dark && styles.cardHomeDark]}
      onPress={() =>
        navigation.navigate("LiveMatchDetails", {
          match: item,
        })
      }
    >
      <View style={styles.topRow}>
        <View style={styles.liveHeaderLeft}>
          {item.live ? (
            <LiveMatchLivePill />
          ) : item.matchFinished ? (
            <Text style={styles.completedLabel} numberOfLines={1}>
              Completed
            </Text>
          ) : null}
        </View>
        <Text style={[styles.matchInfo, dark && styles.matchInfoHome]} numberOfLines={1}>
          {matchLabel}
        </Text>
      </View>

      <View style={styles.scoreBlock}>
        {/* If Team B is batting first, show B first, then A */}
        {isTeamBBattingFirst ? (
          <>
            {/* Team B (Batting First) */}
            <View style={styles.teamRow}>
              <TeamFlagImage
                flagUri={item.teamB?.flagImage}
                fallbackCode={item.teamB?.code}
                style={styles.miniFlag}
              />
              <Text style={[styles.teamName, dark && styles.teamNameHome]} numberOfLines={1}>
                {item.teamB?.name}
              </Text>
              {rightB ? (
                <Text
                  style={[
                    styles.score,
                    dark && styles.scoreHome,
                    scheduleMode && (dark ? styles.scoreScheduleHome : styles.scoreSchedule),
                  ]}
                  numberOfLines={2}
                >
                  {rightB}
                </Text>
              ) : (
                <View style={styles.scoreSpacer} />
              )}
            </View>

            {/* Team A (Bowling) */}
            <View style={styles.teamRow}>
              <TeamFlagImage
                flagUri={item.teamA?.flagImage}
                fallbackCode={item.teamA?.code}
                style={styles.miniFlag}
              />
              <Text style={[styles.teamName, dark && styles.teamNameHome]} numberOfLines={1}>
                {item.teamA?.name}
              </Text>
              {rightA ? (
                <Text
                  style={[
                    styles.score,
                    dark && styles.scoreHome,
                    scheduleMode && (dark ? styles.scoreScheduleHome : styles.scoreSchedule),
                  ]}
                  numberOfLines={2}
                >
                  {rightA}
                </Text>
              ) : (
                <View style={styles.scoreSpacer} />
              )}
            </View>
          </>
        ) : (
          <>
            {/* Team A (Batting First - Default) */}
            <View style={styles.teamRow}>
              <TeamFlagImage
                flagUri={item.teamA?.flagImage}
                fallbackCode={item.teamA?.code}
                style={styles.miniFlag}
              />
              <Text style={[styles.teamName, dark && styles.teamNameHome]} numberOfLines={1}>
                {item.teamA?.name}
              </Text>
              {rightA ? (
                <Text
                  style={[
                    styles.score,
                    dark && styles.scoreHome,
                    scheduleMode && (dark ? styles.scoreScheduleHome : styles.scoreSchedule),
                  ]}
                  numberOfLines={2}
                >
                  {rightA}
                </Text>
              ) : (
                <View style={styles.scoreSpacer} />
              )}
            </View>

            {/* Team B (Bowling) */}
            <View style={styles.teamRow}>
              <TeamFlagImage
                flagUri={item.teamB?.flagImage}
                fallbackCode={item.teamB?.code}
                style={styles.miniFlag}
              />
              <Text style={[styles.teamName, dark && styles.teamNameHome]} numberOfLines={1}>
                {item.teamB?.name}
              </Text>
              {rightB ? (
                <Text
                  style={[
                    styles.score,
                    dark && styles.scoreHome,
                    scheduleMode && (dark ? styles.scoreScheduleHome : styles.scoreSchedule),
                  ]}
                  numberOfLines={2}
                >
                  {rightB}
                </Text>
              ) : (
                <View style={styles.scoreSpacer} />
              )}
            </View>
          </>
        )}
      </View>

      {/* Footer note */}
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

      {venueLine ? (
        <View style={styles.venueRow}>
          <MaterialCommunityIcons
            name="map-marker-outline"
            size={14}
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
      ) : null}

      <View style={styles.btnRow}>
        <TouchableOpacity
          style={[styles.scheduleBtn, styles.scheduleBtnLeft]}
          onPress={() => navigation.navigate("MatchSchedule")}
          activeOpacity={0.7}
        >
          <Text style={[styles.scheduleText, dark && styles.scheduleTextHome]}>Schedule</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.scheduleBtn}
          onPress={() =>
            navigation.navigate("LiveMatchDetails", {
              match: item,
              initialTab: "pointsTable",
            })
          }
          activeOpacity={0.7}
        >
          <Text style={[styles.scheduleText, dark && styles.scheduleTextHome]}>Table</Text>
        </TouchableOpacity>
      </View>
    </Pressable>
  );
};

export default LiveMatchCard;