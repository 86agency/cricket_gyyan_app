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
} from "react-native";
import { Colors } from "../../../Theme/colors";
import {
  useBrowsePlayersQuery,
  useGetTrendingPlayersQuery,
} from "../../../redux/match/matchApi";
import { useNavigation } from "@react-navigation/native";

const OBJECT_ILLUSTRATION = require("../../../assets/Images/OBJECT.webp");

type PlayerItem = {
  id: string;
  name: string;
  country: string;
  imageUrl?: string;
  raw: any;
};

const toCountryLabel = (player: any): string => {
  const n = player?.nationality;
  if (typeof player?.country === "string" && player.country.trim()) {
    return player.country;
  }
  if (typeof n === "string" && n.trim()) {
    return n;
  }
  if (n && typeof n === "object") {
    return (
      n?.short_name ||
      n?.official_name ||
      n?.name ||
      n?.code ||
      "Unknown"
    );
  }
  return player?.team_name || "Unknown";
};

const normalizePlayers = (input: any): PlayerItem[] => {
  const rows = Array.isArray(input)
    ? input
    : Array.isArray(input?.players)
      ? input.players
      : Array.isArray(input?.data)
        ? input.data
        : [];

  return rows.map((p: any, index: number) => ({
    id: String(
      p?._id || p?.key || p?.player_key || p?.id || `${p?.name || "player"}-${index}`,
    ),
    name:
      p?.name ||
      p?.full_name ||
      p?.player_name ||
      p?.short_name ||
      "Unknown Player",
    country: toCountryLabel(p),
    imageUrl:
      p?.profile_pic ||
      p?.profile_image ||
      p?.image_url ||
      p?.image ||
      p?.avatar,
    raw: p,
  }));
};

function EmptyPlayersMessage({ message }: { message: string }) {
  return (
    <View style={styles.emptyIllustration}>
      <Image
        source={OBJECT_ILLUSTRATION}
        style={styles.emptyImage}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
      />
      <Text style={styles.emptyText}>{message}</Text>
    </View>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },

  title: {
    fontSize: 18,
    fontWeight: "700",
    margin: 16,
  },

  searchBox: {
    marginHorizontal: 16,
    marginBottom: 10,
  },

  input: {
    backgroundColor: "#F3F4F6",
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    color: "#000",
  },

  sectionHeader: {
    backgroundColor: Colors.primary,
    marginHorizontal: 16,
    padding: 10,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },

  sectionText: {
    fontWeight: "600",
    color: Colors.white,
  },

  contentBox: {
    flex: 1,
    marginBottom: 40, // 👈 bottom spacing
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
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  emptyIllustration: {
    alignItems: "center",
    justifyContent: "center",
    maxWidth: 280,
  },
  emptyImage: {
    width: 160,
    height: 160,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 15,
    lineHeight: 22,
    color: Colors.textMuted,
    textAlign: "center",
  },
  flatListContent: {
    paddingBottom: 10,
  },
  flatListContentEmpty: {
    flexGrow: 1,
  },
  emptyListWrap: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 32,
    paddingHorizontal: 24,
    minHeight: 280,
  },

  card: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 12,
    borderBottomWidth: 1,
    borderColor: "#eee",
  },

  left: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#ddd",
  },

  name: {
    fontWeight: "600",
    fontSize: 14,
    color: "#000",
  },

  country: {
    fontSize: 12,
    color: "#777",
  },

  arrow: {
    fontSize: 22,
    color: "#999",
  },
});
const BrowsePlayer = () => {
  const navigation = useNavigation<any>();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => clearTimeout(timer);
  }, [search]);

  const {
    data: searchedPlayers,
    isLoading: isSearchLoading,
    isError: isSearchError,
  } = useBrowsePlayersQuery(debouncedSearch, { skip: !debouncedSearch });

  const {
    data: trendingPlayers,
    isLoading: isTrendingLoading,
    isError: isTrendingError,
  } = useGetTrendingPlayersQuery({});

  const players = useMemo<PlayerItem[]>(() => {
    if (debouncedSearch) {
      return normalizePlayers(searchedPlayers);
    }
    return normalizePlayers(trendingPlayers);
  }, [debouncedSearch, searchedPlayers, trendingPlayers]);

  const isLoading = debouncedSearch ? isSearchLoading : isTrendingLoading;
  const isError = debouncedSearch ? isSearchError : isTrendingError;

  const renderItem = ({ item }: { item: PlayerItem }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() =>
        navigation.navigate("BrowsePlayerDetail", {
          player: item,
        })
      }
    >
      <View style={styles.left}>
        {item.imageUrl ? (
          <Image source={{ uri: item.imageUrl }} style={styles.avatar} />
        ) : (
          <View style={styles.avatar} />
        )}

        <View>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.country}>{item.country}</Text>
        </View>
      </View>

      <Text style={styles.arrow}>›</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Title */}
      <Text style={styles.title}>Browse Players</Text>

      {/* Search */}
      <View style={styles.searchBox}>
        <TextInput
          placeholder="Search Players"
          value={search}
          onChangeText={setSearch}
          style={styles.input}
          placeholderTextColor="#999"
        />
      </View>

      {/* Section Header */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionText}>
          {debouncedSearch ? "Search Results" : "Trending Players"}
        </Text>
      </View>

      {/* Responsive Box */}
      <View style={styles.contentBox}>
        <View style={styles.list}>
          {isLoading ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="large" color={Colors.primary} />
            </View>
          ) : isError ? (
            <View style={styles.centerState}>
              <EmptyPlayersMessage message="Could not load players." />
            </View>
          ) : (
            <FlatList
              data={players}
              keyExtractor={(item) => item.id}
              renderItem={renderItem}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={[
                styles.flatListContent,
                players.length === 0 && styles.flatListContentEmpty,
              ]}
              ListEmptyComponent={
                <View style={styles.emptyListWrap}>
                  <EmptyPlayersMessage message="No players found." />
                </View>
              }
            />
          )}
        </View>
      </View>
    </View>
  );
};

export default BrowsePlayer;
