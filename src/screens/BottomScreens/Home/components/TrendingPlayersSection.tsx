import React, { useCallback, useMemo } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Colors } from "../../../../Theme/colors";
import { useGetTrendingPlayershomepageQuery } from "../../../../redux/photosNewsVideos/photosNewsVideosApi";
import type { NewsDetailParams } from "../../../DrawerScreens/News/components/Newsdetail";

type PlayerNav = NativeStackNavigationProp<NewsDetailParams>;

type PlayerChip = {
  id: string;
  name: string;
  country: string;
  imageUrl?: string;
  raw: Record<string, unknown>;
};

const toCountryLabel = (player: Record<string, unknown>): string => {
  const n = player?.nationality as unknown;
  if (typeof player?.country === "string" && player.country.trim()) {
    return player.country;
  }
  if (typeof n === "string" && n.trim()) {
    return n;
  }
  if (n && typeof n === "object" && n !== null) {
    const o = n as Record<string, unknown>;
    return String(
      o.short_name ?? o.official_name ?? o.name ?? o.code ?? "Unknown",
    );
  }
  return String(player?.team_name ?? "Unknown");
};

function normalizeTrendingPlayers(input: unknown): PlayerChip[] {
  const rows = Array.isArray(input)
    ? input
    : Array.isArray((input as { players?: unknown })?.players)
      ? (input as { players: unknown[] }).players
      : Array.isArray((input as { data?: unknown })?.data)
        ? (input as { data: unknown[] }).data
        : [];

  return rows.map((row, index) => {
    const p = (row ?? {}) as Record<string, unknown>;
    const id = String(
      p._id ?? p.key ?? p.player_key ?? p.id ?? `player-${index}`,
    );
    const name = String(
      p.name ?? p.full_name ?? p.player_name ?? p.short_name ?? "Unknown",
    );
    const imageUrl = String(
      p.profile_pic ?? p.profile_image ?? p.image_url ?? p.image ?? p.avatar ?? "",
    );
    return {
      id,
      name,
      country: toCountryLabel(p),
      imageUrl: imageUrl || undefined,
      raw: p,
    };
  });
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 8,
    marginBottom: 18,
    backgroundColor: Colors.white,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 22,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    ...Platform.select({
      ios: {
        shadowColor: Colors.black,
        shadowOpacity: 0.08,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 6 },
      },
      android: { elevation: 3 },
      default: {},
    }),
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.primary,
    marginBottom: 14,
    letterSpacing: 0.2,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 10,
    marginBottom: 2,
  },
  chip: {
    width: "49%",
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 999,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "flex-start",
    ...Platform.select({
      ios: {
        shadowColor: "#64748b",
        shadowOpacity: 0.07,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
      },
      android: { elevation: 1 },
      default: {},
    }),
  },
  chipPressed: {
    opacity: 0.88,
  },
  chipText: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.text,
    width: "100%",
    textAlign: "left",
    lineHeight: 18,
  },
  loading: {
    paddingVertical: 16,
    alignItems: "center",
  },
});

const TrendingPlayersSection = () => {
  const navigation = useNavigation<PlayerNav>();
  const { data, isLoading, isFetching } = useGetTrendingPlayershomepageQuery(undefined);

  const players = useMemo(() => normalizeTrendingPlayers(data), [data]);

  const openPlayer = useCallback(
    (p: PlayerChip) => {
      navigation.navigate("BrowsePlayerDetail", {
        player: {
          id: p.id,
          name: p.name,
          country: p.country,
          imageUrl: p.imageUrl,
          raw: p.raw,
        },
      });
    },
    [navigation],
  );

  if (isLoading && players.length === 0) {
    return (
      <View style={styles.wrap}>
        <Text style={styles.title}>Trending Players</Text>
        <View style={styles.loading}>
          <ActivityIndicator size="small" color={Colors.textMuted} />
        </View>
      </View>
    );
  }

  if (players.length === 0) {
    return null;
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Trending Players</Text>
      <View style={styles.chipRow}>
        {players.map((p, pi) => (
          <Pressable
            key={`${p.id}-${pi}`}
            onPress={() => openPlayer(p)}
            style={({ pressed }) => [styles.chip, pressed && styles.chipPressed]}
            accessibilityRole="button"
            accessibilityLabel={p.name}
          >
            <Text style={styles.chipText}>
              • {p.name}
            </Text>
          </Pressable>
        ))}
      </View>
      {isFetching && !isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="small" color={Colors.textLight} />
        </View>
      ) : null}
    </View>
  );
};

export default TrendingPlayersSection;
