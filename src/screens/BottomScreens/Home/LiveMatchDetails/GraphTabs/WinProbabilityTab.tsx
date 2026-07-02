import React from "react";
import { Text, View } from "react-native";
import type { LiveMatch } from "../../components/LiveMatchCard";
import { NAVY, TEAM_B_GREEN } from "./constants";
import { styles } from "./styles";

export function WinProbabilityTab({ match }: { match: LiveMatch }) {
  const a = match.teamA.name;
  const b = match.teamB.name;
  const pctA = 52;
  const pctB = 48;

  return (
    <View style={styles.card}>
      <Text style={styles.graphHelpTitle}>Win probability</Text>
      <Text style={styles.graphHelp}>
        Illustrative split until a live win model is wired to your feed. Values update with match
        state in a future release.
      </Text>
      <View style={styles.winBarTrack}>
        <View style={[styles.winBarA, { flex: pctA }]} />
        <View style={[styles.winBarB, { flex: pctB }]} />
      </View>
      <View style={styles.winLegend}>
        <Text style={[styles.winLegendTxt, { color: NAVY }]} numberOfLines={1}>
          {a} {pctA}%
        </Text>
        <Text style={[styles.winLegendTxt, { color: TEAM_B_GREEN }]} numberOfLines={1}>
          {b} {pctB}%
        </Text>
      </View>
    </View>
  );
}
