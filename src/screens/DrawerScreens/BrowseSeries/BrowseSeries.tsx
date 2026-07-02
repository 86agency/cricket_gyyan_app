import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { useNavigation } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "../../../Theme/colors";
import { useGetAllSeriesQuery } from "../../../redux/match/matchApi";
import {
  normalizeSeries,
  type BrowseSeriesItem,
} from "../../../utils/browseSeriesList";

export type { BrowseSeriesItem };

export type SeriesStatusTab = "upcoming" | "ongoing" | "completed";

const STATUS_CHIPS: { key: SeriesStatusTab; label: string }[] = [
  { key: "upcoming", label: "Upcoming" },
  { key: "ongoing", label: "Ongoing" },
  { key: "completed", label: "Completed" },
];

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1 },
  pageTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: Colors.text,
    marginHorizontal: 16,
    marginTop: 8,
  },
  pageSubtitle: {
    fontSize: 15,
    color: Colors.textMuted,
    marginHorizontal: 16,
    marginTop: 6,
    marginBottom: 14,
  },
  statusChipsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  statusChip: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 999,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  statusChipPressed: {
    opacity: 0.92,
  },
  statusChipOn: {
    backgroundColor: "#1A2E4C",
    borderColor: "#1A2E4C",
  },
  statusChipTxt: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1A2E4C",
  },
  statusChipTxtOn: {
    color: Colors.white,
  },
  searchWrap: { marginHorizontal: 16, marginTop: 10, marginBottom: 12 },
  searchInner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f1f5f9",
    borderRadius: 14,
    paddingHorizontal: 12,
    minHeight: 48,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: Colors.text,
    paddingVertical: 10,
  },
  sectionHeading: {
    fontSize: 17,
    fontWeight: "700",
    color: Colors.text,
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 8,
  },
  listPad: { paddingBottom: 28 },
  card: {
    marginHorizontal: 16,
    marginBottom: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: Colors.white,
  
    // ✅ Subtle border (keep it light)
    borderWidth: 1,
    borderColor: "#E5E7EB",
  
    // ✅ iOS Shadow
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  
    // ✅ Android Shadow
    elevation: 3,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: Colors.text,
    lineHeight: 22,
  },
  cardSubtitle: {
    marginTop: 6,
    fontSize: 14,
    fontWeight: "400",
    color: "#64748b",
    lineHeight: 20,
  },
  cardDates: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: "400",
    color: "#64748b",
    lineHeight: 18,
  },
  genderBadge: {
    alignSelf: "flex-start",
    marginTop: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "#0f172a",
  },
  genderBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: Colors.white,
    letterSpacing: 0.2,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  muted: { fontSize: 14, color: Colors.textMuted, textAlign: "center" },
});
const BrowseSeries = () => {
  const navigation = useNavigation<any>();
  const [statusTab, setStatusTab] = useState<SeriesStatusTab>("ongoing");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  const { data: seriesPayload, isLoading, isError } = useGetAllSeriesQuery({
    status: statusTab,
  });

  const allItems = useMemo(
    () => normalizeSeries(seriesPayload),
    [seriesPayload],
  );

  const searchFiltered = useMemo(() => {
    if (!debouncedSearch) return allItems;
    const q = debouncedSearch.toLowerCase();
    return allItems.filter(
      (x) =>
        x.title.toLowerCase().includes(q) ||
        x.subtitle.toLowerCase().includes(q) ||
        x.dateLabel.toLowerCase().includes(q) ||
        x.section.toLowerCase().includes(q),
    );
  }, [allItems, debouncedSearch]);

  const sections = useMemo(() => {
    const map = new Map<string, BrowseSeriesItem[]>();
    for (const item of searchFiltered) {
      const key = item.section || "Series";
      const cur = map.get(key) ?? [];
      cur.push(item);
      map.set(key, cur);
    }
    return Array.from(map.entries()).map(([title, data]) => ({
      title,
      data,
    }));
  }, [searchFiltered]);

  return (
    <SafeAreaView style={styles.safe} edges={["left", "right"]}>
      <View style={styles.container}>
        <Text style={styles.pageTitle}>Series</Text>
        <Text style={styles.pageSubtitle}>
          Tournament standings and team statistics
        </Text>

        <View style={styles.searchWrap}>
          <View style={styles.searchInner}>
            <MaterialCommunityIcons
              name="magnify"
              size={22}
              color="#64748b"
            />
            <TextInput
              placeholder="Search series"
              placeholderTextColor="#94a3b8"
              value={search}
              onChangeText={setSearch}
              style={styles.searchInput}
            />
          </View>
        </View>

        <View style={styles.statusChipsRow}>
          {STATUS_CHIPS.map(({ key, label }) => {
            const on = statusTab === key;
            return (
              <Pressable
                key={key}
                onPress={() => setStatusTab(key)}
                style={({ pressed }) => [
                  styles.statusChip,
                  on && styles.statusChipOn,
                  pressed && !on && styles.statusChipPressed,
                ]}
              >
                <Text
                  style={[styles.statusChipTxt, on && styles.statusChipTxtOn]}
                  numberOfLines={1}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : isError ? (
          <View style={styles.center}>
            <Text style={styles.muted}>Could not load series.</Text>
          </View>
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={(item) => item.id}
            renderSectionHeader={({ section: { title } }) => (
              <Text style={styles.sectionHeading}>{title}</Text>
            )}
            renderItem={({ item }) => (
              <Pressable
                style={styles.card}
                onPress={() =>
                  navigation.navigate("BrowseSeriesDetail", {
                    series: item.raw,
                  })
                }
              >
                <Text style={styles.cardTitle} numberOfLines={3}>
                  {item.title}
                </Text>
                {item.subtitle ? (
                  <Text style={styles.cardSubtitle} numberOfLines={2}>
                    {item.subtitle}
                  </Text>
                ) : null}
                <Text style={styles.cardDates} numberOfLines={2}>
                  {item.dateLabel}
                </Text>
                {item.genderBadge ? (
                  <View style={styles.genderBadge}>
                    <Text style={styles.genderBadgeText}>{item.genderBadge}</Text>
                  </View>
                ) : null}
              </Pressable>
            )}
            contentContainerStyle={styles.listPad}
            stickySectionHeadersEnabled={false}
            ListEmptyComponent={
              <Text style={styles.muted}>No series found.</Text>
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
};

export default BrowseSeries;
