import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { Colors } from "../../../Theme/colors";
import { useGetAllMatchSchedulesQuery } from "../../../redux/match/matchApi";
import { mapMixedMatchToLiveMatch } from "../../BottomScreens/Home/mapMixedMatchToLiveMatch";
import type { LiveMatch } from "../../BottomScreens/Home/components/LiveMatchCard";
import MatchTabCard from "../../BottomScreens/Home/components/MatchTabCard";
import { isSameCalendarDayInIST } from "../../../utils/matchTimeIst";

const PAGE_SIZE = 12;

/** Stable row id for deduping — mirrors `mapMixedMatchToLiveMatch` id fields. */
function scheduleRowDedupeKey(
  row: Record<string, unknown>,
  fallbackIndex: number,
): string {
  const raw =
    row.key ?? row.match_key ?? row._id ?? row.id;
  if (raw != null && String(raw).trim() !== "") {
    return String(raw).trim();
  }
  const t1 = row.team_1 ?? row.team1;
  const t2 = row.team_2 ?? row.team2;
  const c1 =
    t1 && typeof t1 === "object"
      ? String((t1 as Record<string, unknown>).key ?? "").trim()
      : "";
  const c2 =
    t2 && typeof t2 === "object"
      ? String((t2 as Record<string, unknown>).key ?? "").trim()
      : "";
  const st = String(row.start_at ?? row.date ?? row.match_date ?? "").trim();
  const composite = `${c1}|${c2}|${st}`;
  if (composite !== "||") return composite;
  return `__row_${fallbackIndex}`;
}

function dedupeScheduleRows(
  rows: Record<string, unknown>[],
): Record<string, unknown>[] {
  const seen = new Set<string>();
  const out: Record<string, unknown>[] = [];
  rows.forEach((row, i) => {
    const k = scheduleRowDedupeKey(row, i);
    if (seen.has(k)) return;
    seen.add(k);
    out.push(row);
  });
  return out;
}

const CATEGORY_CHIPS: { label: string; slug: string }[] = [
  { label: "All", slug: "all" },
  { label: "International", slug: "international" },
  { label: "T20 Leagues", slug: "t20_leagues" },
  { label: "Women", slug: "womens" },
  { label: "Domestic", slug: "domestic" },
];

type Section = {
  title: string;
  sortKey: number;
  data: LiveMatch[];
};

function isTodayIST(sortKeyMs: number): boolean {
  if (!Number.isFinite(sortKeyMs) || sortKeyMs <= 0) return false;
  return isSameCalendarDayInIST(sortKeyMs, Date.now());
}

function buildSections(list: LiveMatch[]): Section[] {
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
    const aToday = isTodayIST(a.sortKey);
    const bToday = isTodayIST(b.sortKey);
    if (aToday && !bToday) return -1;
    if (!aToday && bToday) return 1;
    return a.sortKey - b.sortKey;
  });
  for (const s of out) {
    s.data.sort(
      (a, b) => (a.groupDateSortMs ?? 0) - (b.groupDateSortMs ?? 0),
    );
  }
  return out;
}

export default function MatchSchedule() {
  const [category, setCategory] = useState("all");
  const [pageNo, setPageNo] = useState(1);
  const [accumulatedRaw, setAccumulatedRaw] = useState<Record<string, unknown>[]>(
    [],
  );

  const {
    data: pageRaw,
    isFetching,
    isLoading,
    isError,
    refetch,
  } = useGetAllMatchSchedulesQuery({
    pageNo,
    limit: PAGE_SIZE,
    category,
  });

  useEffect(() => {
    if (pageRaw == null) return;
    if (pageNo === 1) {
      setAccumulatedRaw(dedupeScheduleRows(pageRaw));
      return;
    }
    /** Functional update + dedupe: avoids duplicate pages when the effect re-runs (e.g. Strict Mode) or the API overlaps pages. */
    setAccumulatedRaw((prev) =>
      dedupeScheduleRows([...prev, ...pageRaw]),
    );
  }, [pageRaw, pageNo]);

  /**
   * Page 1 must read from `pageRaw` on the same render as RTK updates — not only
   * `accumulatedRaw` (useEffect runs after paint), or we flash empty state / miss cards.
   */
  const rawMatchesForList = useMemo(() => {
    const base = pageNo === 1 ? pageRaw ?? [] : accumulatedRaw;
    return dedupeScheduleRows(base);
  }, [pageNo, pageRaw, accumulatedRaw]);

  const liveMatches = useMemo(
    () => rawMatchesForList.map(mapMixedMatchToLiveMatch),
    [rawMatchesForList],
  );

  const sections = useMemo(() => buildSections(liveMatches), [liveMatches]);

  const lastPageLen = pageRaw?.length ?? 0;
  const hasMore = lastPageLen >= PAGE_SIZE;

  const onSelectCategory = useCallback((slug: string) => {
    setCategory(slug);
    setPageNo(1);
    setAccumulatedRaw([]);
  }, []);

  const onRefresh = useCallback(() => {
    setPageNo(1);
    void refetch();
  }, [refetch]);

  const onEndReached = useCallback(() => {
    if (isFetching || isLoading || !hasMore) return;
    setPageNo((p) => p + 1);
  }, [isFetching, isLoading, hasMore]);

  /** First page in flight and nothing to show yet (same-frame safe via `rawMatchesForList`). */
  const loadingFirstPage =
    pageNo === 1 &&
    !isError &&
    rawMatchesForList.length === 0 &&
    (isLoading || isFetching);

  /** Fulfilled first page (or later pages) with zero rows — show list shell, no “no matches” copy. */
  const listEmpty =
    !isError &&
    !isLoading &&
    !isFetching &&
    rawMatchesForList.length === 0;

  /** Pull-to-refresh: list visible, only page-1 refetch (not full-screen loader). */
  const refreshSpinner =
    isFetching &&
    pageNo === 1 &&
    rawMatchesForList.length > 0 &&
    !isLoading;

  return (
    <SafeAreaView style={styles.safe} edges={["left", "right", "bottom"]}>
      <View style={styles.header}>
        <Text style={styles.screenTitle}>Cricket Schedule</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {CATEGORY_CHIPS.map((c) => {
            const selected = category === c.slug;
            return (
              <Pressable
                key={c.slug}
                onPress={() => onSelectCategory(c.slug)}
                style={({ pressed }) => [
                  styles.chip,
                  selected ? styles.chipSelected : styles.chipIdle,
                  pressed && styles.chipPressed,
                ]}
              >
                <Text
                  style={[
                    styles.chipLabel,
                    selected ? styles.chipLabelSelected : styles.chipLabelIdle,
                  ]}
                >
                  {c.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {isError ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>Could not load schedule.</Text>
          <Pressable onPress={onRefresh} style={styles.retryBtn}>
            <Text style={styles.retryLabel}>Try again</Text>
          </Pressable>
        </View>
      ) : loadingFirstPage ? (
        <View style={styles.loaderBody}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loaderHint}>Loading schedule…</Text>
        </View>
      ) : (
        <SectionList
          style={styles.list}
          sections={listEmpty ? [] : sections}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => <MatchTabCard item={item} />}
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
          contentContainerStyle={[
            styles.listContent,
            listEmpty && styles.listContentFlex,
          ]}
          SectionSeparatorComponent={() => <View style={{ height: 4 }} />}
          refreshControl={
            <RefreshControl
              refreshing={refreshSpinner}
              onRefresh={onRefresh}
              tintColor={Colors.primary}
            />
          }
          onEndReached={onEndReached}
          onEndReachedThreshold={0.35}
          ListFooterComponent={
            isFetching && pageNo > 1 ? (
              <ActivityIndicator
                style={styles.footerLoader}
                color={Colors.primary}
              />
            ) : null
          }
        />
      )}
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.screenMuted,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    backgroundColor: Colors.white,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: Colors.text,
    marginBottom: 14,
  },
  chipRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingRight: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipIdle: {
    backgroundColor: Colors.white,
    borderColor: Colors.border,
  },
  chipSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipPressed: {
    opacity: 0.88,
  },
  chipLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
  chipLabelIdle: {
    color: Colors.text,
  },
  chipLabelSelected: {
    color: Colors.white,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 32,
  },
  listContentFlex: {
    flexGrow: 1,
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
    width: 4,
    borderTopLeftRadius: 8,
    borderBottomLeftRadius: 8,
    backgroundColor: Colors.primary,
  },
  dateHeaderText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "800",
    color: Colors.text,
    letterSpacing: 0.3,
  },
  centered: {
    flex: 1,
    padding: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  errorText: {
    fontSize: 15,
    color: Colors.textMuted,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 12,
  },
  retryBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: Colors.primary,
  },
  retryLabel: {
    color: Colors.white,
    fontWeight: "700",
    fontSize: 14,
  },
  footerLoader: {
    paddingVertical: 16,
  },
  loaderBody: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: Colors.screenMuted,
  },
  loaderHint: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.textMuted,
  },
});

