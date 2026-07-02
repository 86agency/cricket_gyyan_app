import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  ListRenderItem,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "../../../Theme/colors";
import RankingColumnHeader from "./components/RankingColumnHeader";
import RankingListHeader from "./components/RankingListHeader";
import RankingPlayerRow, {
  RankListItem,
} from "./components/RankingPlayerRow";
import FilterBottomSheet, {
  RankingFormatChip,
  RankingTab,
} from "./components/FilterBottomSheet";
import { useGetRankingQuery } from "../../../redux/match/matchApi";

const RANKING_GENDER_TABS = [
  { id: "male", label: "Men's Team" },
  { id: "female", label: "Women's Team" },
];

function extractRowsArray(data: unknown): unknown[] | null {
  if (data == null) return null;
  if (Array.isArray(data)) return data;
  if (typeof data === "object") {
    const o = data as Record<string, unknown>;
    if (Array.isArray(o.ranks)) return o.ranks;
    if (Array.isArray(o.data)) return o.data;
    if (Array.isArray(o.rankings)) return o.rankings;
    if (Array.isArray(o.items)) return o.items;
  }
  return null;
}

function parseMatchesFromRow(row: Record<string, unknown>): number | null {
  const candidates = [
    row.matches,
    row.match,
    row.match_count,
    row.games,
    row.matches_played,
    (row.team as Record<string, unknown> | undefined)?.matches,
  ];
  for (const v of candidates) {
    if (v == null || v === "") continue;
    const n = Number(v);
    if (Number.isFinite(n)) return Math.round(n);
  }
  return null;
}

function mapPayloadToRows(data: unknown): RankListItem[] {
  const raw = extractRowsArray(data);
  if (raw === null) return [];
  return raw.map((row: any, i: number) => {
    const rank = Number(row.rank ?? row.position ?? i + 1);
    const id = String(
      row.player?.key ?? row.team?.key ?? `${rank}-${i}`,
    );
    const rating = Math.round(Number(row.rating ?? row.points ?? 0));
    const matches = parseMatchesFromRow(row as Record<string, unknown>);
    if (row.player && typeof row.player === "object") {
      return {
        id,
        rank,
        name: String(row.player.name ?? "—"),
        imageUrl: row.player.image_url
          ? String(row.player.image_url).trim()
          : undefined,
        subtitle: String(row.team?.name ?? row.team?.code ?? ""),
        rating,
        matches,
      };
    }
    return {
      id,
      rank,
      name: String(
        row.team?.name ?? row.team_name ?? row.name ?? "—",
      ),
      imageUrl: row.team?.image_url
        ? String(row.team.image_url).trim()
        : row.logo_url
          ? String(row.logo_url).trim()
          : undefined,
      subtitle: String(row.team?.code ?? row.team_country ?? ""),
      rating,
      matches,
    };
  });
}


const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  listContent: {
    paddingBottom: 24,
  },
  listEmptyContent: {
    flexGrow: 1,
    paddingBottom: 24,
  },
  emptyWrap: {
    paddingVertical: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    textAlign: "center",
    paddingVertical: 32,
    paddingHorizontal: 24,
    fontSize: 15,
    color: Colors.textMuted,
  },
});
const Ranking = () => {
  const [filterOpen, setFilterOpen] = useState(false);
  const [gender, setGender] = useState<"male" | "female">("male");
  const [activeTab, setActiveTab] = useState<RankingTab>("Teams");
  const [activeFormat, setActiveFormat] =
    useState<RankingFormatChip>("T20");

  const queryParams = useMemo(
    () => ({
      tab: activeTab,
      format: activeFormat,
      gender,
    }),
    [activeTab, activeFormat, gender],
  );

  const { data: rankingData, isFetching, isError } = useGetRankingQuery(
    queryParams,
    { refetchOnMountOrArgChange: true },
  );

  /** Women's rankings API has no Test format — avoid invalid requests. */
  useEffect(() => {
    if (gender === "female" && activeFormat === "TEST") {
      setActiveFormat("T20");
    }
  }, [gender, activeFormat]);

  const rows = useMemo(
    () => mapPayloadToRows(rankingData),
    [rankingData],
  );

  const loading = isFetching && rankingData == null;

  const pageTitle = useMemo(() => {
    const g = gender === "male" ? "Men's" : "Women's";
    if (activeTab === "Teams") return `${g} Team Rankings`;
    if (activeTab === "Batting") return `${g} Batting Rankings`;
    if (activeTab === "Bowling") return `${g} Bowling Rankings`;
    return `${g} All-Rounder Rankings`;
  }, [gender, activeTab]);

  const columnMiddle = activeTab === "Teams" ? "Team" : "Player";

  const renderItem: ListRenderItem<RankListItem> = useCallback(
    ({ item, index }) => (
      <RankingPlayerRow item={item} index={index} />
    ),
    [],
  );

  const listHeader = useMemo(
    () => (
      <View>
        <RankingListHeader
          pageTitle={pageTitle}
          genderTabs={RANKING_GENDER_TABS}
          gender={gender}
          onGenderChange={(id) => setGender(id as "male" | "female")}
          onOpenFilter={() => setFilterOpen(true)}
        />
        <RankingColumnHeader middleLabel={columnMiddle} />
      </View>
    ),
    [pageTitle, gender, columnMiddle],
  );

  const listEmpty = useMemo(() => {
    if (loading) {
      return (
        <View style={styles.emptyWrap}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      );
    }
    if (isError) {
      return (
        <Text style={styles.emptyText}>Could not load rankings.</Text>
      );
    }
    if (rows.length === 0) {
      return (
        <Text style={styles.emptyText}>No rankings available.</Text>
      );
    }
    return null;
  }, [loading, isError, rows.length]);

  return (
    <SafeAreaView style={styles.safe} edges={["bottom", "left", "right"]}>
      <FlatList
        data={rows}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={listEmpty}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={
          rows.length === 0 ? styles.listEmptyContent : styles.listContent
        }
        key={`${gender}-${activeFormat}-${activeTab}`}
      />
      <FilterBottomSheet
        visible={filterOpen}
        onClose={() => setFilterOpen(false)}
        gender={gender}
        activeFormat={activeFormat}
        activeTab={activeTab}
        onChangeFormat={setActiveFormat}
        onChangeTab={setActiveTab}
      />
    </SafeAreaView>
  );
};

export default Ranking;
