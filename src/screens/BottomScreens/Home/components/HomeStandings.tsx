import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Colors } from "../../../../Theme/colors";
import type { NewsDetailParams } from "../../../DrawerScreens/News/components/Newsdetail";
import TournamentPointsTable from "../../../../Commoncomponent/TournamentPointsTable";
import {
  useGetAllSeriesQuery,
  useGetTournamentsPointsTableDataQuery,
  useGetTournamentsStatsDataQuery,
} from "../../../../redux/match/matchApi";
import {
  hasPointsTable,
  normalizeSeries,
  standingsChipLabel,
} from "../../../../utils/browseSeriesList";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";

/** Static tournament keys for home standings chips (update ICC key if API returns 404). */
export const HOME_STANDING_IPL_KEY =
  "a-rz--cricket--bcci--iplt20--2026-ZGwl";
/** ICC WCL / CWC style key — align with your streaming CMS when available. */
export const HOME_STANDING_ICC_KEY =
  "a-rz--cricket--icc--cwclt--2025-ZGwl";

type StandingsChip = { key: string; label: string };

const FALLBACK_STANDINGS_CHIPS: StandingsChip[] = [
  { key: HOME_STANDING_IPL_KEY, label: "IPLT20" },
  { key: HOME_STANDING_ICC_KEY, label: "ICCWCLT" },
];

type StatsTab = "batting" | "bowling";

type TrendingRow = {
  id: string;
  /** API player id / key — used for `BrowsePlayerDetail` fetch when non-empty. */
  playerNavKey: string;
  name: string;
  imageUrl?: string;
  valueLabel: string;
  avgLabel: string;
  country: string;
  raw: Record<string, unknown>;
};

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
    color: Colors.homeSectionHeading,
    marginBottom: 12,
  },
  tournamentSegmentWrap: {
    alignSelf: "stretch",
    backgroundColor: "#EEF2F7",
    borderRadius: 999,
    paddingVertical: 4,
    paddingHorizontal: 4,
    marginBottom: 12,
  },
  tournamentSegmentScroll: {
    maxHeight: 48,
  },
  /**
   * `flexGrow: 1` lets the contentContainer fill the entire rail width
   * when there are only a few chips, so the buttons spread evenly instead
   * of clumping at the left edge. When chips overflow they still scroll
   * horizontally as before.
   */
  tournamentSegmentScrollContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-evenly",
    gap: 6,
    paddingHorizontal: 2,
    minHeight: 40,
    flexGrow: 1,
  },
  /**
   * `flex: 1` makes chips share the rail width equally (proper segmented
   * control feel), while `minWidth: 76` ensures each chip stays readable
   * and triggers horizontal scrolling when there are many tournaments.
   */
  tournamentSegmentBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 40,
    minWidth: 76,
  },
  tournamentSegmentLabel: {
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  pointsWrap: {
    width: "100%",
  },
  statsWrap: {
    marginTop: 18,
  },
  statsTitle: {
    fontSize: 22,
    fontWeight: "900",
    color: Colors.homeSectionHeading,
    marginBottom: 12,
    letterSpacing: 0.4,
  },
  segmentWrap: {
    alignSelf: "flex-end",
    flexDirection: "row",
    backgroundColor: "#EEF2F7",
    borderRadius: 999,
    padding: 4,
    marginBottom: 14,
  },
  segmentBtn: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 999,
  },
  segmentBtnActive: {
    backgroundColor: Colors.primary,
  },
  segmentText: {
    color: "#596274",
    fontSize: 16,
    fontWeight: "700",
  },
  segmentTextActive: {
    color: Colors.white,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: Colors.black,
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#E2E8F0",
  },
  avatarFallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  avatarFallbackText: {
    fontSize: 17,
    fontWeight: "800",
    color: Colors.primary,
  },
  content: {
    flex: 1,
    marginLeft: 14,
  },
  name: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.primary,
  },
  value: {
    marginTop: 4,
    fontSize: 16,
    color: Colors.textMuted,
    fontWeight: "600",
  },
  avg: {
    marginTop: 2,
    fontSize: 16,
    color: "#00B63A",
    fontWeight: "800",
  },
  rightIcon: {
    alignItems: "center",
    justifyContent: "center",
  },
  battingIcon: {
    color: "#2196F3",
  },
  bowlingBallImage: {
    width: 26,
    height: 26,
    resizeMode: "contain",
  },
  namePress: {
    alignSelf: "flex-start",
  },
  namePressPressed: {
    opacity: 0.72,
  },
  centerInfo: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 18,
    gap: 12,
  },
  centerText: {
    marginTop: 0,
    color: Colors.textMuted,
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
  },
  emptyTrendIllustration: {
    width: 132,
    height: 132,
  },
});

const toRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

const toArray = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : [];

const pickRowsByTab = (payload: unknown, tab: StatsTab): unknown[] => {
  const root = toRecord(payload);
  const data = toRecord(root.data);
  const stats = toRecord(root.stats);
  const dataStats = toRecord(data.stats);
  const rootBattingStats = toArray(root.battingStats);
  const rootBowlingStats = toArray(root.bowlingStats);
  const dataBattingStats = toArray(data.battingStats);
  const dataBowlingStats = toArray(data.bowlingStats);

  const firstRootBatting = toRecord(rootBattingStats[0]);
  const firstRootBowling = toRecord(rootBowlingStats[0]);
  const firstDataBatting = toRecord(dataBattingStats[0]);
  const firstDataBowling = toRecord(dataBowlingStats[0]);

  const candidate = [
    // Shape from your API screenshot:
    tab === "batting" ? firstRootBatting.most_runs : firstRootBowling.most_wickets,
    tab === "batting" ? firstDataBatting.most_runs : firstDataBowling.most_wickets,
    // Other possible aliases
    tab === "batting" ? firstRootBatting.best_batting : firstRootBowling.best_bowling,
    tab === "batting" ? firstDataBatting.best_batting : firstDataBowling.best_bowling,
    root[tab],
    data[tab],
    stats[tab],
    dataStats[tab],
    toRecord(root.player_stats)[tab],
  ];

  for (const raw of candidate) {
    const direct = toArray(raw);
    if (direct.length > 0) return direct;
    const nested = toRecord(raw);
    const rows = toArray(
      nested.items ?? nested.list ?? nested.rows ?? nested.records ?? nested.data,
    );
    if (rows.length > 0) return rows;
  }

  return [];
};

const pickString = (obj: Record<string, unknown>, keys: string[]): string => {
  for (const key of keys) {
    const value = obj[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number") return String(value);
  }
  return "";
};

const pickNumber = (obj: Record<string, unknown>, key: string): number | undefined => {
  const value = obj[key];
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const num = Number(value);
    if (Number.isFinite(num)) return num;
  }
  return undefined;
};

const pickCountryLabel = (player: Record<string, unknown>): string => {
  const n = player.nationality;
  if (typeof player.country === "string" && player.country.trim()) {
    return player.country.trim();
  }
  if (typeof n === "string" && n.trim()) return n.trim();
  if (n && typeof n === "object" && !Array.isArray(n)) {
    const o = n as Record<string, unknown>;
    return pickString(o, ["short_name", "official_name", "name", "code"]);
  }
  return pickString(player, ["team_name", "country"]);
};

/**
 * Home standings: ongoing tournaments from `getAllSeries` (same API as Browse Series),
 * with static IPL/ICC fallback when the list is empty or unavailable.
 */
const HomeStandings = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<NewsDetailParams>>();
  const [activeKey, setActiveKey] = useState<string>(HOME_STANDING_IPL_KEY);
  const [statsTab, setStatsTab] = useState<StatsTab>("batting");

  const { data: ongoingSeriesPayload, isError: ongoingSeriesError } =
    useGetAllSeriesQuery({ status: "ongoing" });

  const standingsChips = useMemo((): StandingsChip[] => {
    if (ongoingSeriesError) {
      return FALLBACK_STANDINGS_CHIPS;
    }
    const items = normalizeSeries(ongoingSeriesPayload);
    if (items.length === 0) {
      return FALLBACK_STANDINGS_CHIPS;
    }
    /**
     * Standings only makes sense for league / multi-team tournaments. Drop
     * bilateral matchups (e.g. "BAN vs PAK", "NZ-W vs ENG-W") here so the
     * chip rail shows only series that actually have a points table.
     */
    const tournamentsOnly = items.filter(hasPointsTable);
    const seen = new Set<string>();
    const chips: StandingsChip[] = [];
    for (const item of tournamentsOnly.slice(0, 12)) {
      const key = item.id;
      if (!key || seen.has(key)) continue;
      seen.add(key);
      chips.push({ key, label: standingsChipLabel(item) });
      if (chips.length >= 8) break;
    }
    return chips.length > 0 ? chips : FALLBACK_STANDINGS_CHIPS;
  }, [ongoingSeriesPayload, ongoingSeriesError]);

  useEffect(() => {
    if (!standingsChips.length) return;
    setActiveKey((prev) =>
      standingsChips.some((c) => c.key === prev) ? prev : standingsChips[0].key,
    );
  }, [standingsChips]);

  const tournamentKey = activeKey;

  const {
    data: pointsPayload,
    isLoading: pointsLoading,
    isError: pointsError,
    refetch: refetchPoints,
  } = useGetTournamentsPointsTableDataQuery(tournamentKey, {
    skip: !tournamentKey,
  });

  const onRetry = useCallback(() => {
    void refetchPoints();
  }, [refetchPoints]);

  const openPlayerDetail = useCallback(
    (row: TrendingRow) => {
      if (!row.playerNavKey) return;
      navigation.navigate("BrowsePlayerDetail", {
        player: {
          id: row.playerNavKey,
          name: row.name,
          country: row.country || undefined,
          imageUrl: row.imageUrl,
          raw: row.raw,
        },
      });
    },
    [navigation],
  );

  const statsTabs = useMemo((): StatsTab[] => ["batting", "bowling"], []);

  const {
    data: statsData,
    isLoading: statsLoading,
    isFetching: statsFetching,
    isError: statsError,
  } = useGetTournamentsStatsDataQuery(tournamentKey, {
    skip: !tournamentKey,
  });

  const trendingRows = useMemo<TrendingRow[]>(() => {
    const rows = pickRowsByTab(statsData, statsTab);
    return rows.slice(0, 6).map((row, index) => {
      const item = toRecord(row);
      const player = toRecord(item.player);
      const playerNameRaw = item.player;
      const playerName =
        typeof playerNameRaw === "string" && playerNameRaw.trim()
          ? playerNameRaw.trim()
          : "";
      const name =
        playerName ||
        pickString(player, ["name", "full_name", "short_name", "player_name"]) ||
        pickString(item, ["name", "full_name", "short_name", "player_name"]) ||
        "Unknown Player";

      const imageUrl =
        pickString(player, [
          "profile_image_url",
          "player_image_url",
          "profile_image",
          "image_url",
          "avatar",
        ]) ||
        pickString(item, [
          "profile_pic",
          "profile_image_url",
          "player_image_url",
          "profile_image",
          "image_url",
          "avatar",
        ]) ||
        undefined;

      const valueNumber =
        statsTab === "batting"
          ? pickString(item, ["runs", "run", "total_runs", "value", "points"])
          : pickString(item, ["wickets", "wicket", "wkts", "total_wickets", "value"]);

      const avgNumber = pickString(item, [
        "avg",
        "average",
        "batting_average",
        "bowling_average",
        "economy",
        "econ",
      ]);
      const runsNum = pickNumber(item, "runs");
      const wicketsNum = pickNumber(item, "wickets");
      const computedBowlingAvg =
        wicketsNum && wicketsNum > 0 && runsNum !== undefined
          ? (runsNum / wicketsNum).toFixed(2)
          : "";

      const rawItemKey =
        typeof item.key === "string" ? item.key.trim() : "";
      /** Avoid stat shorthand `key` fields (e.g. "w") repeating across rows. */
      const itemKeySafe = rawItemKey.length > 2 ? rawItemKey : "";

      const baseKey = String(
        item._id ??
          item.player_key ??
          player.player_key ??
          player.key ??
          player._id ??
          item.id ??
          itemKeySafe ??
          "",
      ).trim();
      const country = pickCountryLabel(player) || pickCountryLabel(item);
      const raw: Record<string, unknown> = { ...item, ...player };
      return {
        /** Include index — API `key` can repeat (e.g. short codes like `yor`). */
        id: baseKey
          ? `${statsTab}-${index}-${baseKey}`
          : `trend-${statsTab}-${index}`,
        playerNavKey: baseKey,
        name,
        imageUrl,
        valueLabel:
          statsTab === "batting"
            ? `${valueNumber || "-"} runs`
            : `${valueNumber || "-"} wickets`,
        avgLabel: `Avg ${avgNumber || (statsTab === "bowling" ? computedBowlingAvg : "") || "-"}`,
        country,
        raw,
      };
    });
  }, [statsData, statsTab]);

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>STANDINGS</Text>

      <View style={styles.tournamentSegmentWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.tournamentSegmentScroll}
          contentContainerStyle={styles.tournamentSegmentScrollContent}
        >
          {standingsChips.map((chip, chipIdx) => {
            const selected = chip.key === activeKey;
            return (
              <Pressable
                key={`${chip.key}-${chipIdx}`}
                onPress={() => setActiveKey(chip.key)}
                style={[
                  styles.tournamentSegmentBtn,
                  selected && styles.segmentBtnActive,
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected }}
              >
                <Text
                  style={[
                    styles.segmentText,
                    styles.tournamentSegmentLabel,
                    selected && styles.segmentTextActive,
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.82}
                >
                  {chip.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.pointsWrap}>
        <TournamentPointsTable
          payload={pointsPayload}
          isLoading={pointsLoading}
          isError={pointsError}
          onRetry={onRetry}
          tournamentKey={tournamentKey}
          emptyIllustrationSource={require("../../../../assets/Images/OBJECT.webp")}
          emptyMessage="No standings published for this tournament yet."
          unavailableMessage="Could not load the points table."
        />
      </View>

      <View style={styles.statsWrap}>
        <Text style={styles.statsTitle}>TRENDING NOW</Text>

        <View style={styles.segmentWrap}>
          {statsTabs.map((tab) => {
            const selected = tab === statsTab;
            return (
              <Pressable
                key={tab}
                onPress={() => setStatsTab(tab)}
                style={[styles.segmentBtn, selected && styles.segmentBtnActive]}
              >
                <Text style={[styles.segmentText, selected && styles.segmentTextActive]}>
                  {tab === "batting" ? "Batting" : "Bowling"}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {statsLoading ? (
          <View style={styles.centerInfo}>
            <ActivityIndicator size="small" color={Colors.primary} />
            <Text style={styles.centerText}>Loading stats...</Text>
          </View>
        ) : statsError ? (
          <View style={styles.centerInfo}>
            <Text style={styles.centerText}>Could not load tournament stats.</Text>
          </View>
        ) : trendingRows.length === 0 ? (
          <View style={styles.centerInfo}>
            <Image
              source={require("../../../../assets/Images/OBJECT.webp")}
              style={styles.emptyTrendIllustration}
              resizeMode="contain"
              accessibilityIgnoresInvertColors
            />
            <Text style={styles.centerText}>No stats data available.</Text>
          </View>
        ) : (
          trendingRows.map((item, rowIdx) => (
            <View key={`${item.id}-${rowIdx}`} style={styles.card}>
              {item.imageUrl ? (
                <Image source={{ uri: item.imageUrl }} style={styles.avatar} resizeMode="cover" />
              ) : (
                <View style={[styles.avatar, styles.avatarFallback]}>
                  <Text style={styles.avatarFallbackText}>
                    {item.name.charAt(0).toUpperCase() || "P"}
                  </Text>
                </View>
              )}

              <View style={styles.content}>
                {item.playerNavKey ? (
                  <Pressable
                    onPress={() => openPlayerDetail(item)}
                    style={({ pressed }) => [
                      styles.namePress,
                      pressed && styles.namePressPressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.name}, open player profile`}
                    hitSlop={{ top: 6, bottom: 4, left: 0, right: 12 }}
                  >
                    <Text numberOfLines={1} style={styles.name}>
                      {item.name}
                    </Text>
                  </Pressable>
                ) : (
                  <Text numberOfLines={1} style={styles.name}>
                    {item.name}
                  </Text>
                )}
                <Text style={styles.value}>{item.valueLabel}</Text>
                <Text style={styles.avg}>{item.avgLabel}</Text>
              </View>

              <View style={styles.rightIcon}>
                {statsTab === "batting" ? (
                  <MaterialCommunityIcons name="cricket" size={20} style={styles.battingIcon} />
                ) : (
                  <Image
                    source={require("../../../../assets/Images/boll.webp")}
                    style={styles.bowlingBallImage}
                  />
                )}
              </View>
            </View>
          ))
        )}

        {statsFetching && !statsLoading ? (
          <View style={styles.centerInfo}>
            <ActivityIndicator size="small" color={Colors.textMuted} />
          </View>
        ) : null}
      </View>
    </View>
  );
};

export default HomeStandings;
