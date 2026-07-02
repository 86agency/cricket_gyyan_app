import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useGetAllMatchWormQuery } from "../../../../../redux/match/matchApi";
import type { LiveMatch } from "../../components/LiveMatchCard";
import { NAVY, TEAL } from "./constants";
import { LiveRunRateChart } from "./LiveRunRateChart";
import { RunRateChart } from "./RunRateChart";
import { parseWormChartRaw } from "./runRateTypes";
import { styles } from "./styles";

type SeriesFilter = "both" | 0 | 1;

export function WormTab({ match }: { match: LiveMatch }) {
  const { width } = useWindowDimensions();
  const chartW = width - 32;
  const a = match.teamA;
  const b = match.teamB;
  const matchKey = match?.id ?? "";

  const [seriesFilter, setSeriesFilter] = useState<SeriesFilter>("both");

  const { data: wormRaw, isLoading, isError } = useGetAllMatchWormQuery(matchKey, {
    skip: !matchKey,
  });

  const parsed = useMemo(() => parseWormChartRaw(wormRaw), [wormRaw]);

  const show0 = seriesFilter === "both" || seriesFilter === 0;
  const show1 = seriesFilter === "both" || seriesFilter === 1;

  const hasWickets = useMemo(() => {
    if (!parsed) return false;
    return (
      parsed.w0.some((v) => Number(v) >= 1) || parsed.w1.some((v) => Number(v) >= 1)
    );
  }, [parsed]);

  return (
    <View style={styles.chartsColumn}>
      <View style={[styles.card, styles.chartCardOuter]}>
        {isLoading && !parsed ? (
          <View style={{ paddingVertical: 40, alignItems: "center" }}>
            <ActivityIndicator size="small" />
            <Text style={[styles.emptyBody, { marginTop: 10 }]}>Loading worm…</Text>
          </View>
        ) : isError && !parsed ? (
          <View style={{ paddingVertical: 24, paddingHorizontal: 12 }}>
            <Text style={styles.graphHelpTitle}>Worm chart unavailable</Text>
            <Text style={styles.graphHelp}>Showing a demo chart below.</Text>
            <RunRateChart
              width={chartW}
              teamAName={a.name}
              teamBName={b.name}
              colorA={NAVY}
              colorB={TEAL}
              chartTitle="WORM (CUMULATIVE RUNS)"
            />
          </View>
        ) : parsed ? (
          <>
            <View style={styles.runRateFilterRow}>
              <Pressable
                style={[
                  styles.runRateFilterChip,
                  seriesFilter === "both" && styles.runRateFilterChipOn,
                ]}
                onPress={() => setSeriesFilter("both")}
              >
                <Text
                  style={[
                    styles.runRateFilterChipTxt,
                    seriesFilter === "both" && styles.runRateFilterChipTxtOn,
                  ]}
                >
                  Both
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.runRateFilterChip,
                  seriesFilter === 0 && styles.runRateFilterChipOn,
                ]}
                onPress={() => setSeriesFilter(0)}
              >
                <Text
                  style={[
                    styles.runRateFilterChipTxt,
                    seriesFilter === 0 && styles.runRateFilterChipTxtOn,
                  ]}
                  numberOfLines={1}
                >
                  {parsed.chip0}
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.runRateFilterChip,
                  seriesFilter === 1 && styles.runRateFilterChipOn,
                ]}
                onPress={() => setSeriesFilter(1)}
              >
                <Text
                  style={[
                    styles.runRateFilterChipTxt,
                    seriesFilter === 1 && styles.runRateFilterChipTxtOn,
                  ]}
                  numberOfLines={1}
                >
                  {parsed.chip1}
                </Text>
              </Pressable>
            </View>
            <Text style={styles.runRateChartTitle}>Worm</Text>
            <LiveRunRateChart
              width={chartW}
              parsed={parsed}
              showSeries0={show0}
              showSeries1={show1}
              variant="worm"
            />
            <View style={styles.runRateLegendRow}>
              {show0 ? (
                <View style={styles.runRateLegendItem}>
                  <View style={[styles.runRateLegendDot, { backgroundColor: parsed.c0 }]} />
                  <Text style={styles.runRateLegendTxt}>{parsed.chip0}</Text>
                </View>
              ) : null}
              {show1 ? (
                <View style={styles.runRateLegendItem}>
                  <View style={[styles.runRateLegendDot, { backgroundColor: parsed.c1 }]} />
                  <Text style={styles.runRateLegendTxt}>{parsed.chip1}</Text>
                </View>
              ) : null}
              {(show0 || show1) && hasWickets ? (
                <View style={styles.runRateLegendItem}>
                  <View style={[styles.runRateLegendDot, { backgroundColor: "#111827" }]} />
                  <Text style={styles.runRateLegendTxt}>Wickets</Text>
                </View>
              ) : null}
            </View>
          </>
        ) : (
          <RunRateChart
            width={chartW}
            teamAName={a.name}
            teamBName={b.name}
            colorA={NAVY}
            colorB={TEAL}
            chartTitle="WORM (CUMULATIVE RUNS)"
          />
        )}
      </View>
    </View>
  );
}
