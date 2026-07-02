import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Colors } from "../../../Theme/colors";
import { useGetMixedMatchesQuery } from "../../../redux/match/matchApi";
import type { LiveMatch } from "../Home/components/LiveMatchCard";
import LiveMatchesSection from "../Home/components/LiveMatchesSection";
import { mapMixedMatchToLiveMatch } from "../Home/mapMixedMatchToLiveMatch";

type Filter = "live" | "upcoming" | "completed";

const FILTER_CHIPS: { id: Filter; label: string }[] = [
  { id: "live", label: "Live" },
  { id: "upcoming", label: "Upcoming" },
  { id: "completed", label: "Completed" },
];

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.screenMuted,
  },
  chipRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  chip: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: Colors.white,
    minWidth: 0,
  },
  chipOn: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipTxt: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0f2744",
  },
  chipTxtOn: {
    color: Colors.white,
  },
  listArea: {
    flex: 1,
    paddingHorizontal: 16,
  },
  stack: {
    flex: 1,
  },
  stackLayer: {
    ...StyleSheet.absoluteFillObject,
    flex: 1,
  },
  stackLayerHidden: {
    opacity: 0,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});

const Matches = () => {
  const { data: allMatchData, isLoading } = useGetMixedMatchesQuery(undefined, {
    refetchOnMountOrArgChange: 60,
  });
  const [filter, setFilter] = useState<Filter>("live");
  /** Mount upcoming + completed lists after first open (lighter initial load). */
  const [nonLiveMounted, setNonLiveMounted] = useState(false);

  const liveMatchCards = useMemo<LiveMatch[]>(() => {
    if (!Array.isArray(allMatchData)) return [];
    return allMatchData.map((m: Record<string, unknown>, i: number) =>
      mapMixedMatchToLiveMatch(m, i),
    );
  }, [allMatchData]);

  const liveOnly = useMemo(
    () => liveMatchCards.filter((m) => m.live),
    [liveMatchCards],
  );
  const upcomingOnly = useMemo(
    () =>
      liveMatchCards.filter((m) => !m.live && !m.matchFinished),
    [liveMatchCards],
  );
  const completedOnly = useMemo(
    () => liveMatchCards.filter((m) => Boolean(m.matchFinished)),
    [liveMatchCards],
  );

  const openNonLive = () => setNonLiveMounted(true);

  return (
    <View style={styles.screen}>
      <View style={styles.chipRow}>
        {FILTER_CHIPS.map((c) => {
          const on = filter === c.id;
          return (
            <Pressable
              key={c.id}
              onPress={() => {
                if (c.id !== "live") openNonLive();
                setFilter(c.id);
              }}
              style={[styles.chip, on && styles.chipOn]}
            >
              <Text style={[styles.chipTxt, on && styles.chipTxtOn]}>
                {c.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <View style={styles.listArea}>
          <View style={styles.stack}>
            <View
              style={[
                styles.stackLayer,
                filter !== "live" && styles.stackLayerHidden,
              ]}
              pointerEvents={filter === "live" ? "auto" : "none"}
            >
              <LiveMatchesSection
                matches={liveOnly}
                variant="matchesList"
                matchesListMode="live"
              />
            </View>
            {nonLiveMounted ? (
              <>
                <View
                  style={[
                    styles.stackLayer,
                    filter !== "upcoming" && styles.stackLayerHidden,
                  ]}
                  pointerEvents={filter === "upcoming" ? "auto" : "none"}
                >
                  <LiveMatchesSection
                    matches={upcomingOnly}
                    variant="matchesList"
                    matchesListMode="future"
                  />
                </View>
                <View
                  style={[
                    styles.stackLayer,
                    filter !== "completed" && styles.stackLayerHidden,
                  ]}
                  pointerEvents={filter === "completed" ? "auto" : "none"}
                >
                  <LiveMatchesSection
                    matches={completedOnly}
                    variant="matchesList"
                    matchesListMode="completed"
                  />
                </View>
              </>
            ) : null}
          </View>
        </View>
      )}
    </View>
  );
};

export default Matches;
