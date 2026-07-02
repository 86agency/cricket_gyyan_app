import React, { useMemo } from "react";
import { ScrollView, Text, View } from "react-native";
import { ballByBallToCommentaryItems, buildRecentBallCircles } from "../matchMappers";
import { NAVY } from "./constants";
import type { MatchStatsGraphProps } from "./types";
import { styles } from "./styles";

function circleColorForBallKind(kind: string): { bg: string; fg: string } {
  switch (kind) {
    case "zero":
      return { bg: "#E5E7EB", fg: "#4B5563" };
    case "one":
    case "two":
    case "three":
      return { bg: "#374151", fg: "#FFFFFF" };
    case "four":
      return { bg: "#2563EB", fg: "#FFFFFF" };
    case "six":
      return { bg: "#7C3AED", fg: "#FFFFFF" };
    case "wicket":
      return { bg: "#EF4444", fg: "#FFFFFF" };
    case "wide":
      return { bg: NAVY, fg: "#FFFFFF" };
    case "noball":
      return { bg: "#C2410C", fg: "#FFFFFF" };
    default:
      return { bg: "#94A3B8", fg: "#FFFFFF" };
  }
}

export function BallMapTab({ match, scoreCard, ballRows }: MatchStatsGraphProps) {
  const commentaryItems = useMemo(
    () => ballByBallToCommentaryItems(ballRows ?? [], { scoreCard, match }),
    [ballRows, scoreCard, match],
  );
  const slots = useMemo(
    () => buildRecentBallCircles(commentaryItems, 24),
    [commentaryItems],
  );



  return (
    <View style={styles.card}>
      <Text style={styles.graphHelpTitle}>Ball map</Text>
      <Text style={styles.graphHelp}>
        Recent deliveries (newest on the right). Colors follow runs, boundaries, wickets, and
        extras.
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.ballStrip}>
        <View style={styles.ballStripInner}>
          {slots.map((slot, i) => {
            if (!slot) {
              return (
                <View
                  key={`e-${i}`}
                  style={[styles.ballCircle, styles.ballCircleEmpty]}
                />
              );
            }
            const { bg, fg } = circleColorForBallKind(slot.kind);
            return (
              <View key={slot.id} style={[styles.ballCircle, { backgroundColor: bg }]}>
                <Text style={[styles.ballCircleTxt, { color: fg }]}>{slot.label}</Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}
