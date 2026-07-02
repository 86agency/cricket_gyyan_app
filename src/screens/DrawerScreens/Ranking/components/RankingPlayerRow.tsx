import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { Colors } from "../../../../Theme/colors";

export type RankListItem = {
  id: string;
  rank: number;
  name: string;
  subtitle: string;
  rating: number;
  /** Matches played — null when API omits the field. */
  matches: number | null;
  imageUrl?: string;
};

type Props = {
  item: RankListItem;
  index: number;
};

/** Shared with `RankingColumnHeader` so the “Team” label lines up with names, not the flag. */
export const RANKING_AVATAR_SIZE = 40;
export const RANKING_AVATAR_MARGIN_RIGHT = 12;

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.background,
  },
  rowAlt: {
    backgroundColor: Colors.screenMuted,
  },
  rank: {
    width: 40,
    fontSize: 14,
    fontWeight: "700",
    color: Colors.text,
  },
  playerBlock: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    minWidth: 0,
    paddingRight: 8,
  },
  avatar: {
    width: RANKING_AVATAR_SIZE,
    height: RANKING_AVATAR_SIZE,
    borderRadius: RANKING_AVATAR_SIZE / 2,
    marginRight: RANKING_AVATAR_MARGIN_RIGHT,
  },
  avatarPh: {
    backgroundColor: Colors.border,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: 15,
    fontWeight: "700",
    color: Colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 2,
  },
  rating: {
    width: 68,
    flexShrink: 0,
    fontSize: 14,
    fontWeight: "700",
    color: Colors.text,
    textAlign: "right",
  },
  matches: {
    width: 68,
    flexShrink: 0,
    fontSize: 14,
    fontWeight: "700",
    color: Colors.text,
    textAlign: "right",
  },
});
const RankingPlayerRow = ({ item, index }: Props) => {
  const alt = index % 2 === 1;
  return (
    <View style={[styles.row, alt && styles.rowAlt]}>
      <Text style={styles.rank}>
        {String(item.rank).padStart(2, "0")}
      </Text>
      <View style={styles.playerBlock}>
        {item.imageUrl ? (
          <Image
            source={{ uri: item.imageUrl }}
            style={styles.avatar}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.avatar, styles.avatarPh]} />
        )}
        <View style={styles.textCol}>
          <Text style={styles.name} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {item.subtitle || " "}
          </Text>
        </View>
      </View>
      <Text style={styles.rating}>{item.rating}</Text>
      <Text style={styles.matches}>
        {item.matches == null ? "—" : String(item.matches)}
      </Text>
    </View>
  );
};

export default RankingPlayerRow;
