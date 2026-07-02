import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  ScrollView,
} from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { Colors } from "../../../Theme/colors";
import { useGetAllTeamsQuery } from "../../../redux/match/matchApi";
import { useNavigation } from "@react-navigation/native";

const DUMMY_FLAG = require("../../../assets/Images/dummy-flag.webp");

/** Best-effort gender bucket for browse list filtering. */
const getTeamGenderBucket = (
  t: any,
): "men" | "women" | "unknown" => {
  const genderRaw = String(
    t?.gender ?? t?.team_gender ?? t?.match_gender ?? t?.category ?? "",
  ).toLowerCase();
  if (
    genderRaw === "female" ||
    genderRaw.includes("women") ||
    genderRaw === "w" ||
    genderRaw === "woman"
  ) {
    return "women";
  }
  if (
    genderRaw === "male" ||
    genderRaw.includes("men") ||
    genderRaw === "m" ||
    genderRaw === "man"
  ) {
    return "men";
  }

  const name = String(
    t?.alternate_name ?? t?.name ?? t?.full_name ?? t?.team_name ?? "",
  ).toLowerCase();
  const blob = `${name} ${genderRaw}`.toLowerCase();
  if (
    /\bwomen|women'?s|wbb|ww\b|ladies|girls\b/i.test(blob) ||
    /-w$/i.test(name) ||
    /\b-?w\b\s*vs|w vs/i.test(blob)
  ) {
    return "women";
  }
  if (/\bmen'?s\b/i.test(blob) && !/women/i.test(blob)) {
    return "men";
  }

  return "unknown";
};

const tabs: ("All" | "Domestic" | "International")[] = [
  "All",
  "Domestic",
  "International",
];

export type TeamListItem = {
  flag_image?: string;
  id: string;
  name: string;
  subtitle: string;
  imageUrl?: string;
  raw: any;
};

const extractTeamsArray = (input: any): any[] => {
  if (!input) return [];
  if (Array.isArray(input)) return input;
  if (Array.isArray(input?.teams)) return input.teams;
  if (Array.isArray(input?.data)) return input.data;
  if (Array.isArray(input?.items)) return input.items;
  return [];
};

const toSubtitle = (t: any): string => {
  const bits: string[] = [];
  const code =
    t?.code ||
    t?.short_name ||
    t?.alternate_code ||
    t?.team_code;
  if (typeof code === "string" && code.trim()) bits.push(code.trim());

  const country =
    typeof t?.country === "string"
      ? t.country
      : t?.country?.name || t?.nationality?.name || t?.nationality?.short_name;
  if (typeof country === "string" && country.trim()) bits.push(country.trim());

  return bits.length ? bits.join(" · ") : "Team";
};

/** Best-effort scope from API; unknown teams only appear under "All". */
const getTeamScope = (
  t: any,
): "domestic" | "international" | "unknown" => {
  const candidates = [
    t?.team_scope,
    t?.scope,
    t?.category,
    t?.type,
    t?.team_type,
    t?.level,
    t?.league_type,
  ]
    .filter(Boolean)
    .map((x: any) => String(x).toLowerCase())
    .join(" ");

  if (
    candidates.includes("domestic") ||
    /\bdomestic\b/.test(candidates)
  ) {
    return "domestic";
  }
  if (
    candidates.includes("international") ||
    candidates.includes("intl") ||
    /\binternational\b/.test(candidates)
  ) {
    return "international";
  }

  if (typeof t?.is_international === "boolean") {
    return t.is_international ? "international" : "domestic";
  }
  if (typeof t?.international === "boolean") {
    return t.international ? "international" : "domestic";
  }

  return "unknown";
};

const normalizeTeams = (input: any): TeamListItem[] => {
  const rows = extractTeamsArray(input);
  return rows.map((t: any, index: number) => {
    const flag =
      typeof t?.flag_image === "string" && t.flag_image.trim()
        ? t.flag_image.trim()
        : undefined;
    return {
      id: String(
        t?.key ||
          t?._id ||
          t?.team_key ||
          t?.id ||
          `${t?.name || "team"}-${index}`,
      ),
      name:
        t?.alternate_name ||
        t?.name ||
        t?.full_name ||
        t?.team_name ||
        t?.short_name ||
        "Unknown team",
      subtitle: toSubtitle(t),
      flag_image: flag,
      imageUrl:
        t?.logo_url ||
        t?.logo ||
        t?.image_url ||
        t?.team_logo ||
        t?.thumb_url ||
        t?.image,
      raw: t,
    };
  });
};

function TeamListAvatar({ uri }: { uri?: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [uri]);
  const remote = uri?.trim();
  if (remote && !failed) {
    return (
      <Image
        source={{ uri: remote }}
        style={styles.avatar}
        resizeMode="cover"
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <Image source={DUMMY_FLAG} style={styles.avatar} resizeMode="cover" />
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  headerBlock: {
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 4,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 8,
  },
  title: {
    flex: 1,
    minWidth: 0,
    fontSize: 20,
    fontWeight: "600",
    color: Colors.text,
  },
  genderChips: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexShrink: 0,
  },
  genderChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: "#f1f5f9",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  genderChipSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  genderChipText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#475569",
  },
  genderChipTextSelected: {
    color: "#fff",
  },
  pageSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: Colors.textMuted,
    marginBottom: 10,
  },
  /** Prevents horizontal ScrollView from stretching and eating vertical space. */
  tabsScroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  tabsRow: {
    paddingHorizontal: 16,
    paddingBottom: 0,
    gap: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  chip: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 22,
    backgroundColor: "#f1f5f9",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  chipSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: 16,
    fontWeight: "500",
    color: "#475569",
  },
  chipTextSelected: {
    color: "#fff",
  },
  searchBox: {
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 12,
  },
  searchInner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
    borderRadius: 14,
    paddingHorizontal: 12,
    minHeight: 52,
  },
  searchIcon: {
    marginRight: 4,
  },
  input: {
    flex: 1,
    paddingVertical: 11,
    paddingRight: 8,
    fontSize: 16,
    color: "#000",
  },
  sectionHeader: {
    backgroundColor: Colors.primary,
    marginHorizontal: 16,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  sectionText: {
    fontWeight: "600",
    color: Colors.white,
  },
  contentBox: {
    flex: 1,
    marginBottom: 10,
  },
  list: {
    flex: 1,
    marginHorizontal: 16,
    borderWidth: 1,
    borderColor: "#E5E5E5",
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    overflow: "hidden",
    backgroundColor: "#fff",
  },
  listContent: {
    paddingBottom: 12,
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  emptyText: {
    fontSize: 14,
    color: Colors.textMuted,
    textAlign: "center",
    paddingVertical: 24,
  },
  card: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderColor: "#eee",
  },
  left: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginRight: 8,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#ddd",
  },
  name: {
    fontWeight: "600",
    fontSize: 17,
    color: "#000",
  },
  subtitle: {
    fontSize: 15,
    color: "#777",
    marginTop: 2,
  },
  arrow: {
    fontSize: 24,
    color: "#999",
  },
});
const BrowseTeam = () => {
  const navigation = useNavigation<any>();
  const [activeTab, setActiveTab] =
    useState<(typeof tabs)[number]>("All");
  const [genderFilter, setGenderFilter] = useState<"Men" | "Women">("Men");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: teamsResponse, isLoading, isError } = useGetAllTeamsQuery({});

  const allTeams = useMemo(
    () => normalizeTeams(teamsResponse),
    [teamsResponse],
  );

  const filteredTeams = useMemo(() => {
    let list = allTeams;

    if (activeTab === "Domestic") {
      list = list.filter((item) => getTeamScope(item.raw) === "domestic");
    } else if (activeTab === "International") {
      list = list.filter(
        (item) => getTeamScope(item.raw) === "international",
      );
    }

    const bucket = (item: TeamListItem) => getTeamGenderBucket(item.raw);
    if (genderFilter === "Men") {
      list = list.filter((item) => bucket(item) !== "women");
    } else {
      list = list.filter((item) => bucket(item) === "women");
    }

    if (!debouncedSearch) return list;
    const q = debouncedSearch.toLowerCase();
    return list.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q),
    );
  }, [allTeams, activeTab, debouncedSearch, genderFilter]);

  const sectionLabel = useMemo(() => {
    if (debouncedSearch) return "Search results";
    if (activeTab === "Domestic") return "Domestic teams";
    if (activeTab === "International") return "International teams";
    return "All teams";
  }, [activeTab, debouncedSearch]);

  const renderItem = ({ item }: { item: TeamListItem }) => {
    const avatarUri = item.flag_image || item.imageUrl;
    return (
    <TouchableOpacity
      style={styles.card}
      onPress={() =>
        navigation.navigate("BrowseTeamDetail", {
          team: item.raw,
        })
      }
    >
      <View style={styles.left}>
        <TeamListAvatar uri={avatarUri} />

        <View style={styles.textCol}>
          <Text style={styles.name} numberOfLines={2}>
            {item.name}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {item.subtitle}
          </Text>
        </View>
      </View>

      <Text style={styles.arrow}>›</Text>
    </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerBlock}>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={2}>
            Browse Teams
          </Text>
          <View style={styles.genderChips}>
            {(["Men", "Women"] as const).map((g) => {
              const selected = genderFilter === g;
              return (
                <TouchableOpacity
                  key={g}
                  style={[
                    styles.genderChip,
                    selected && styles.genderChipSelected,
                  ]}
                  onPress={() => setGenderFilter(g)}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                >
                  <Text
                    style={[
                      styles.genderChipText,
                      selected && styles.genderChipTextSelected,
                    ]}
                  >
                    {g}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
        <Text style={styles.pageSubtitle}>
          Explore international and domestic cricket teams from around the world.
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabsScroll}
        contentContainerStyle={styles.tabsRow}
      >
        {tabs.map((tab) => {
          const selected = tab === activeTab;
          return (
            <TouchableOpacity
              key={tab}
              style={[styles.chip, selected && styles.chipSelected]}
              onPress={() => setActiveTab(tab)}
              activeOpacity={0.85}
            >
              <Text
                style={[styles.chipText, selected && styles.chipTextSelected]}
              >
                {tab}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.searchBox}>
        <View style={styles.searchInner}>
          <MaterialCommunityIcons
            name="magnify"
            size={22}
            color="#64748b"
            style={styles.searchIcon}
          />
          <TextInput
            placeholder="Search teams"
            value={search}
            onChangeText={setSearch}
            style={styles.input}
            placeholderTextColor="#999"
          />
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionText}>{sectionLabel}</Text>
      </View>

      <View style={styles.contentBox}>
        <View style={styles.list}>
          {isLoading ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="large" color={Colors.primary} />
            </View>
          ) : isError ? (
            <View style={styles.centerState}>
              <Text style={styles.emptyText}>Could not load teams.</Text>
            </View>
          ) : (
            <FlatList
              data={filteredTeams}
              keyExtractor={(item) => item.id}
              renderItem={renderItem}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.listContent}
              ListEmptyComponent={
                <Text style={styles.emptyText}>No teams found.</Text>
              }
            />
          )}
        </View>
      </View>
    </View>
  );
};

export default BrowseTeam;
