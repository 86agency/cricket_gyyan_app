import React from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { Colors } from "../../../../Theme/colors";
import {
  RANKING_AVATAR_MARGIN_RIGHT,
  RANKING_AVATAR_SIZE,
} from "./RankingPlayerRow";

type Props = {
  middleLabel?: string;
};

/** Same horizontal offset as team names in `RankingPlayerRow` (past flag + gap). */
const TEAM_LABEL_INSET = RANKING_AVATAR_SIZE + RANKING_AVATAR_MARGIN_RIGHT;

const RankingColumnHeader = ({ middleLabel = "Player" }: Props) => (
  <View style={styles.row}>
    <Text style={styles.rank} numberOfLines={1}>
      Rank
    </Text>
    <View style={styles.teamHeader}>
      <Text
        style={styles.player}
        numberOfLines={1}
        {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
      >
        {middleLabel}
      </Text>
    </View>
    <Text
      style={styles.rating}
      numberOfLines={1}
      {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
    >
      Ratings
    </Text>
    <Text
      style={styles.matches}
      numberOfLines={1}
      {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
    >
      Matches
    </Text>
  </View>
);

export default RankingColumnHeader;

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: Colors.primary,
  },
  rank: {
    width: 40,
    flexShrink: 0,
    fontSize: 13,
    fontWeight: "700",
    color: Colors.white,
  },
  teamHeader: {
    flex: 1,
    minWidth: 0,
    paddingLeft: TEAM_LABEL_INSET,
    justifyContent: "center",
  },
  player: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.white,
  },
  rating: {
    width: 68,
    flexShrink: 0,
    fontSize: 13,
    fontWeight: "700",
    color: Colors.white,
    textAlign: "right",
  },
  matches: {
    width: 68,
    flexShrink: 0,
    fontSize: 13,
    fontWeight: "700",
    color: Colors.white,
    textAlign: "right",
  },
});
