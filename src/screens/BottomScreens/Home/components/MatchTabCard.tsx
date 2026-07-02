import React, { useEffect, useRef } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { Colors } from "../../../../Theme/colors";
import type { LiveMatch } from "./LiveMatchCard";
import { TeamFlagImage } from "./TeamFlagImage";
import {
  getRightColumnText,
  isShowingScheduleInsteadOfScores,
} from "./matchCardSchedule";

type Props = {
  item: LiveMatch;
  /** Browse team detail: date left, format / match label right. */
  headerLayout?: "default" | "dateVsFormat";
  /** Show `resultMsg` above venue row (recent results / Matches future tab). */
  showResultSummary?: boolean;
  /** `success` = green (Future Matches tab). */
  resultSummaryTone?: "default" | "success";
  containerStyle?: StyleProp<ViewStyle>;
};

const subtitle = (item: LiveMatch) =>
  item.cardSubtitle?.trim() || item.matchInfo;

/**
 * Friendly format labels (API often sends `oneday`, `ONEDAY`, `odi` — not full shout-case).
 */
function formatMatchFormatLabel(raw: string): string {
  const t = raw.trim();
  if (!t) return "";
  const n = t.toLowerCase().replace(/[\s_-]+/g, "");
  if (n === "t20" || n === "t20i" || n === "twenty20" || n === "it20") return "T20";
  if (n === "t10") return "T10";
  if (
    n === "odi" ||
    n === "oneday" ||
    n === "one_day" ||
    n === "50over" ||
    n === "50overs"
  ) {
    return "Oneday";
  }
  if (n === "test" || n === "tests") return "TEST";
  if (n === "firstclass" || n === "fc") return "First Class";
  /** Title-like fallback instead of `toUpperCase()` on the whole string. */
  return t
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

/** Gray tournament line vs bold match title (avoid duplicating matchInfo). */
function headerSeriesAndTitle(item: LiveMatch): {
  seriesLine: string;
  titleBold: string;
} {
  const mi = item.matchInfo?.trim() ?? "";
  const cs = item.cardSubtitle?.trim() ?? "";
  const seriesLine = cs && cs !== mi ? cs : "";
  const fmt = item.matchFormat?.trim()
    ? formatMatchFormatLabel(item.matchFormat.trim())
    : "";
  const titleBold =
    fmt && mi ? `${fmt}, ${mi}` : mi ? mi : fmt ? fmt : "";
  return { seriesLine, titleBold };
}

/** Red LIVE badge — white label; overlay flickers on solid red (same as home carousel). */
function LivePillWithPulse() {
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
    <View style={styles.livePill}>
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
        <Text style={styles.livePillText}>LIVE</Text>
      </View>
    </View>
  );
}

function renderHeaderTrailing(
  item: LiveMatch,
  headerLayout: "default" | "dateVsFormat",
): React.ReactNode {
  if (item.live) {
    return <LivePillWithPulse />;
  }
  if (item.matchFinished) {
    return (
      <Text style={styles.completedHeaderLabel} numberOfLines={1}>
        Completed
      </Text>
    );
  }
  if (headerLayout === "dateVsFormat") {
    const fmt =
      item.matchInfo?.trim() ||
      item.cardSubtitle?.trim() ||
      "";
    if (fmt) {
      return (
        <Text style={styles.matchFormatRight} numberOfLines={2}>
          {fmt}
        </Text>
      );
    }
    return null;
  }
  const api = (item.apiStatus ?? "").toLowerCase();
  if (api === "not_started") {
    return null;
  }
  if (item.startTimeLabel?.trim()) {
    return (
      <View style={styles.timePill}>
        <MaterialCommunityIcons
          name="clock-outline"
          size={14}
          color="#475569"
        />
        <Text style={styles.timePillText}>{item.startTimeLabel.trim()}</Text>
      </View>
    );
  }
  return null;
}


const styles = StyleSheet.create({
  card: {
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
    backgroundColor: Colors.white,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  pressed: {
    opacity: 0.92,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  metaLeft: {
    flex: 1,
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: "600",
  },
  matchTitleBold: {
    marginTop: 4,
    fontSize: 16,
    fontWeight: "800",
    color: Colors.text,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.border,
    marginVertical: 10,
  },
  livePill: {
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
  livePillText: {
    fontSize: 9,
    fontWeight: "800",
    color: Colors.white,
    letterSpacing: 0.35,
  },
  timePill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 4,
  },
  timePillText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#475569",
  },
  scoreBlock: {
    marginBottom: 0,
  },
  teamRowVert: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  flag: {
    width: 24,
    height: 24,
    marginRight: 10,
  },
  teamNameVert: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
    fontSize: 15,
    fontWeight: "700",
    color: Colors.text,
  },
  scoreVert: {
    flexShrink: 0,
    fontSize: 16,
    fontWeight: "800",
    color: Colors.text,
    minWidth: 56,
    maxWidth: "42%",
    textAlign: "right",
  },
  scoreVertMuted: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.textMuted,
  },
  scoreVertSpacer: {
    minWidth: 56,
  },
  venueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  venue: {
    flex: 1,
    fontSize: 11,
    color: Colors.textMuted,
    lineHeight: 16,
  },
  matchFormatRight: {
    fontSize: 11,
    fontWeight: "700",
    color: Colors.textMuted,
    textAlign: "right",
    maxWidth: 130,
  },
  completedHeaderLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: Colors.homeLiveAccent,
    letterSpacing: 0.3,
    alignSelf: "flex-start",
  },
  resultSummary: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.primary,
    lineHeight: 17,
  },
  resultSummarySuccess: {
    color: Colors.rankUp,
    fontWeight: "700",
  },
});
const MatchTabCard = ({
  item,
  headerLayout = "default",
  showResultSummary = false,
  resultSummaryTone = "default",
  containerStyle,
}: Props) => {
  const navigation = useNavigation<any>();
  const onPress = () =>
    navigation.navigate("LiveMatchDetails", { match: item });

  const rightA = getRightColumnText(item, "a");
  const rightB = getRightColumnText(item, "b");
  const metaRight = renderHeaderTrailing(item, headerLayout);
  const { seriesLine, titleBold } = headerSeriesAndTitle(item);

  const headerLeft =
    headerLayout === "dateVsFormat"
      ? (
          item.groupDateLabel?.trim() ||
          item.scheduleDateLabel?.trim() ||
          subtitle(item)
        ).trim()
      : null;

  const renderHeaderMain = () => {
    if (headerLayout === "dateVsFormat") {
      return (
        <Text style={styles.metaLeft} numberOfLines={2}>
          {headerLeft}
        </Text>
      );
    }
    if (seriesLine || titleBold) {
      return (
        <View style={{ flex: 1, minWidth: 0 }}>
          {seriesLine ? (
            <Text style={styles.metaLeft} numberOfLines={2}>
              {seriesLine}
            </Text>
          ) : null}
          {titleBold ? (
            <Text
              style={[
                styles.matchTitleBold,
                !seriesLine && { marginTop: 0 },
              ]}
              numberOfLines={2}
            >
              {titleBold}
            </Text>
          ) : null}
        </View>
      );
    }
    return (
      <Text style={styles.metaLeft} numberOfLines={2}>
        {subtitle(item)}
      </Text>
    );
  };

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        containerStyle,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.headerRow}>
        {renderHeaderMain()}
        {metaRight}
      </View>

      <View style={styles.divider} />

      <View style={styles.scoreBlock}>
        <View style={styles.teamRowVert}>
          <TeamFlagImage
            flagUri={item.teamA.flagImage}
            fallbackCode={item.teamA.code}
            style={styles.flag}
          />
          <Text style={styles.teamNameVert} numberOfLines={1}>
            {item.teamA.name}
          </Text>
          {rightA ? (
            <Text
              style={[
                styles.scoreVert,
                isShowingScheduleInsteadOfScores(item)
                  ? styles.scoreVertMuted
                  : null,
              ]}
              numberOfLines={2}
            >
              {rightA}
            </Text>
          ) : (
            <View style={styles.scoreVertSpacer} />
          )}
        </View>
        <View style={styles.teamRowVert}>
          <TeamFlagImage
            flagUri={item.teamB.flagImage}
            fallbackCode={item.teamB.code}
            style={styles.flag}
          />
          <Text style={styles.teamNameVert} numberOfLines={1}>
            {item.teamB.name}
          </Text>
          {rightB ? (
            <Text
              style={[
                styles.scoreVert,
                isShowingScheduleInsteadOfScores(item)
                  ? styles.scoreVertMuted
                  : null,
              ]}
              numberOfLines={2}
            >
              {rightB}
            </Text>
          ) : (
            <View style={styles.scoreVertSpacer} />
          )}
        </View>
      </View>

      {showResultSummary && item.resultMsg?.trim() ? (
        <>
          <View style={styles.divider} />
          <Text
            style={[
              styles.resultSummary,
              resultSummaryTone === "success" && styles.resultSummarySuccess,
            ]}
            numberOfLines={3}
          >
            {item.resultMsg.trim()}
          </Text>
        </>
      ) : null}

      {item.venue ? (
        <>
          <View style={styles.divider} />
          <View style={styles.venueRow}>
            <MaterialCommunityIcons
              name="map-marker-outline"
              size={14}
              color={Colors.textMuted}
            />
            <Text style={styles.venue} numberOfLines={2}>
              {item.venue}
            </Text>
          </View>
        </>
      ) : null}
    </Pressable>
  );
};

export default MatchTabCard;
