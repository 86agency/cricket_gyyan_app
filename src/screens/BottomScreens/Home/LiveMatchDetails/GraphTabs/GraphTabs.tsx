import React, { useState } from "react";
import { Pressable, ScrollView, Text } from "react-native";
import { BallMapTab } from "./BallMapTab";
import { PartnershipsTab } from "./PartnershipsTab";
import { RunRateTab } from "./RunRateTab";
import { STATS_CHIPS } from "./constants";
import { styles } from "./styles";
import type { MatchStatsGraphProps, StatsSubTab } from "./types";
import { StatsOver } from "./StatsOver";
import { WinProbabilityTab } from "./WinProbabilityTab";
import { WormTab } from "./WormTab";

/** Chips + active stats panel — all graph tab UI lives under this folder. */
export function GraphTabs(props: MatchStatsGraphProps) {
  const { match, scoreCard, ballRows } = props;
  const [subTab, setSubTab] = useState<StatsSubTab>("partnerships");

  let panel: React.ReactNode = null;
  switch (subTab) {
    // case "ball_map":
    //   panel = <BallMapTab match={match} scoreCard={scoreCard} ballRows={ballRows} />;
    //   break;
    // case "win_probability":
    //   panel = <WinProbabilityTab match={match} />;
    //   break;
    case "partnerships":
      panel = <PartnershipsTab match={match} scoreCard={scoreCard} />;
      break;
    case "run_rate":
      panel = <RunRateTab match={match} />;
      break;
    case "manhattan":
      panel = <StatsOver match={match} />;
      break;
    case "worm":
      panel = <WormTab match={match} />;
      break;
    default:
      panel = null;
  }

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipBar}
      >
        {STATS_CHIPS.map((c) => {
          const on = c.id === subTab;
          return (
            <Pressable
              key={c.id}
              style={[styles.chip, on && styles.chipOn]}
              onPress={() => setSubTab(c.id)}
            >
              <Text style={[styles.chipTxt, on && styles.chipTxtOn]}>{c.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {panel}
    </>
  );
}
