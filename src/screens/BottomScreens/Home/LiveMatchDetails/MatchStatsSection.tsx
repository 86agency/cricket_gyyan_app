import React from "react";
import { ScrollView } from "react-native";
import { GraphTabs, type MatchStatsGraphProps } from "./GraphTabs";
import { styles } from "./GraphTabs/styles";

export type { MatchStatsGraphProps };

export default function MatchStatsSection(props: MatchStatsGraphProps) {
  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <GraphTabs {...props} />
    </ScrollView>
  );
}
