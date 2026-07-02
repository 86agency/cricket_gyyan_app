import React, { useCallback, useMemo, useState } from "react";
import {
  FlatList,
  Image,
  Platform,
  Pressable,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ViewStyle,
} from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { Colors } from "../../../../Theme/colors";
import { isSameCalendarDayInIST } from "../../../../utils/matchTimeIst";
import LiveMatchCard, { LiveMatch } from "./LiveMatchCard";
import MatchTabCard from "./MatchTabCard";

const SECTION_OBJECT = require("../../../../assets/Images/OBJECT.webp");
const UPCOMING_IMG = require("../../../../assets/Images/upcoming.png");

type Variant = "home" | "matchesList";

type MatchesListMode = "live" | "future" | "completed";

type Props = {
  matches?: LiveMatch[];
  variant?: Variant;
  /** Matches tab only: controls empty copy + future result line above venue. */
  matchesListMode?: MatchesListMode;
  emptyMessage?: string;
};

type Section = {
  title: string;
  sortKey: number;
  data: LiveMatch[];
};

type HomeMatchFilter = "all" | "international" | "women" | "live";

const EMPTY_MATCHES: LiveMatch[] = [];

const HOME_FILTER_CHIPS: { id: HomeMatchFilter; label: string; dot?: boolean }[] = [
  { id: "all", label: "All" },
  { id: "international", label: "International" },
  { id: "women", label: "Women" },
  { id: "live", label: "Live now", dot: true },
];

function emptyCopyForHomeFilter(filter: HomeMatchFilter): string {
  switch (filter) {
    case "live":
      return "No Live now matches available.";
    case "international":
      return "No international matches available.";
    case "women":
      return "No women's matches available.";
    case "all":
    default:
      return "Loading latest cricket matches...";
  }
}

/** “Today” for sections = same calendar day as now in IST (matches card schedule). */
function isTodayIST(sortKeyMs: number): boolean {
  if (!Number.isFinite(sortKeyMs) || sortKeyMs <= 0) return false;
  return isSameCalendarDayInIST(sortKeyMs, Date.now());
}


const styles = StyleSheet.create({
  wrap: {
    marginBottom: 20,
  },
  /** Full-bleed dark band on home (parent `ScrollView` uses horizontal padding). */
  wrapHomeSurface: {
    backgroundColor: Colors.homeLiveCanvas,
    marginHorizontal: -16,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 20,
    marginBottom: 8,
  },
  chipScroll: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 6,
    paddingBottom: 14,
    paddingRight: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#334155",
    backgroundColor: "transparent",
    gap: 6,
  },
  chipOn: {
    backgroundColor: Colors.homeLiveAccent,
    borderColor: Colors.homeLiveAccent,
  },
  chipTxt: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.homeLiveText,
  },
  chipTxtOn: {
    color: "#0a111a",
    fontWeight: "800",
  },
  chipLiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.trendingRed,
  },
  emptyFilter: {
    paddingVertical: 28,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyFilterImg: {
    width: 160,
    height: 160,
    marginBottom: 20,
    tintColor: Colors.homeLiveText,
  },
  emptyFilterTxt: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.homeLiveText,
    textAlign: "center",
    paddingHorizontal: 20,
    lineHeight: 22,
  },
  list: {
    paddingRight: 4,
  },
  listEmptyCentered: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  matchesListWrap: {
    flex: 1,
  },
  sectionList: {
    flex: 1,
  },
  sectionListContent: {
    paddingBottom: 24,
  },
  emptyWrap: {
    flex: 1,
    paddingVertical: 32,
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyObjectImage: {
    width: 140,
    height: 100,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 14,
    color: Colors.textMuted,
    fontWeight: "600",
    textAlign: "center",
  },
  dateHeader: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.white,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
  },
  dateAccent: {
    position: "absolute",
    left: 0,
    top: 8,
    bottom: 8,
    width: 3,
    borderTopLeftRadius: 8,
    borderBottomLeftRadius: 8,
    backgroundColor: "#2563EB",
  },
  dateHeaderText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "800",
    color: Colors.text,
    letterSpacing: 0.3,
  },
});
const LiveMatchesSection = ({
  matches,
  variant = "home",
  matchesListMode = "live",
  emptyMessage,
}: Props) => {
  const list = useMemo(() => matches ?? EMPTY_MATCHES, [matches]);
  const [homeFilter, setHomeFilter] = useState<HomeMatchFilter>("all");
  const { width: winW } = useWindowDimensions();
  const homeDark = variant === "home";
  const emptyCopy =
    emptyMessage?.trim() ||
    (matchesListMode === "future"
      ? "No upcoming matches to show."
      : matchesListMode === "completed"
        ? "No completed matches to show."
        : "No Live matches to show.");
  const showFutureResultAboveVenue =
    matchesListMode === "future" || matchesListMode === "completed";

  const sections = useMemo<Section[]>(() => {
    const byTitle = new Map<string, LiveMatch[]>();
    for (const m of list) {
      const title = m.groupDateLabel?.trim() || "SCHEDULED";
      if (!byTitle.has(title)) byTitle.set(title, []);
      byTitle.get(title)!.push(m);
    }
    const out: Section[] = [];
    for (const [title, data] of byTitle) {
      const sortKey = Math.min(
        ...data.map((d) => d.groupDateSortMs ?? 0),
        Number.MAX_SAFE_INTEGER,
      );
      out.push({ title, data, sortKey });
    }
    out.sort((a, b) => {
      if (matchesListMode === "completed") {
        return b.sortKey - a.sortKey;
      }
      const aToday = isTodayIST(a.sortKey);
      const bToday = isTodayIST(b.sortKey);
      if (aToday && !bToday) return -1;
      if (!aToday && bToday) return 1;
      return a.sortKey - b.sortKey;
    });
    for (const s of out) {
      s.data.sort(
        (a, b) =>
          matchesListMode === "completed"
            ? (b.groupDateSortMs ?? 0) - (a.groupDateSortMs ?? 0)
            : (a.groupDateSortMs ?? 0) - (b.groupDateSortMs ?? 0),
      );
    }
    return out;
  }, [list, matchesListMode]);

  const filteredHomeMatches = useMemo(() => {
    switch (homeFilter) {
      case "live":
        return list.filter((m) => m.live);
      case "international":
        return list.filter((m) => m.isInternationalMatch);
      case "women":
        return list.filter((m) => m.isWomenMatch);
      default:
        return list;
    }
  }, [list, homeFilter]);

  const homeListEmpty = homeDark && filteredHomeMatches.length === 0;
  const homeFlatListContentStyle = useMemo((): ViewStyle[] | ViewStyle => {
    if (!homeListEmpty) return styles.list;
    return [styles.list, styles.listEmptyCentered, { minWidth: Math.max(280, winW - 32) }];
  }, [homeListEmpty, winW]);

  const renderHomeEmpty = useCallback(() => {
    if (!homeListEmpty) return null;
    return (
      <View style={[styles.emptyFilter, { width: Math.max(280, winW - 32) }]}>
        <Image
          source={UPCOMING_IMG}
          style={styles.emptyFilterImg}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
        />
        <Text style={styles.emptyFilterTxt}>{emptyCopyForHomeFilter(homeFilter)}</Text>
      </View>
    );
  }, [homeListEmpty, homeFilter, winW]);

  if (variant === "matchesList") {
    if (list.length === 0) {
      return (
        <View style={styles.emptyWrap}>
          <Image
            source={SECTION_OBJECT}
            style={styles.emptyObjectImage}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
          <Text style={styles.emptyText}>{emptyCopy}</Text>
        </View>
      );
    }
    return (
      <View style={styles.matchesListWrap}>
        <SectionList
          style={styles.sectionList}
          sections={sections}
          keyExtractor={(item) => item.id}
          removeClippedSubviews={Platform.OS === "android"}
          initialNumToRender={8}
          maxToRenderPerBatch={10}
          windowSize={8}
          updateCellsBatchingPeriod={50}
          renderItem={({ item }) => (
            <MatchTabCard
              item={item}
              showResultSummary={showFutureResultAboveVenue}
              resultSummaryTone={
                matchesListMode === "future" ? "success" : "default"
              }
            />
          )}
          renderSectionHeader={({ section }) => (
            <View style={styles.dateHeader}>
              <View style={styles.dateAccent} />
              <MaterialCommunityIcons
                name="calendar-month-outline"
                size={18}
                color={Colors.primary}
              />
              <Text style={styles.dateHeaderText}>
                {isTodayIST(section.sortKey) ? "Today" : section.title}
              </Text>
            </View>
          )}
          stickySectionHeadersEnabled={false}
          contentContainerStyle={styles.sectionListContent}
          SectionSeparatorComponent={() => <View style={{ height: 4 }} />}
        />
      </View>
    );
  }

  return (
    <View style={[styles.wrap, homeDark && styles.wrapHomeSurface]}>
      {homeDark ? (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipScroll}
          >
            {HOME_FILTER_CHIPS.map((chip) => {
              const on = homeFilter === chip.id;
              return (
                <Pressable
                  key={chip.id}
                  onPress={() => setHomeFilter(chip.id)}
                  style={[styles.chip, on && styles.chipOn]}
                >
                  <Text style={[styles.chipTxt, on && styles.chipTxtOn]}>{chip.label}</Text>
                  {chip.dot ? <View style={styles.chipLiveDot} /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </>
      ) : null}
      <FlatList
        horizontal
        data={homeDark ? filteredHomeMatches : list}
        keyExtractor={(item) => item.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={homeDark ? homeFlatListContentStyle : styles.list}
        ListEmptyComponent={homeDark ? renderHomeEmpty : undefined}
        removeClippedSubviews={Platform.OS === "android"}
        initialNumToRender={6}
        maxToRenderPerBatch={8}
        windowSize={7}
        renderItem={({ item }) => (
          <LiveMatchCard item={item} visualVariant={homeDark ? "homeDark" : "default"} />
        )}
      />
    </View>
  );
};

export default LiveMatchesSection;
