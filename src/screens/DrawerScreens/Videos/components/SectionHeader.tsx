import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { Colors } from "../../../../Theme/colors";

type Props = {
  title: string;
  showTrendingIcon?: boolean;
  onViewAll?: () => void;
};


const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    marginTop: 8,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    paddingRight: 8,
  },
  trendIcon: {
    marginRight: 6,
  },
  title: {
    fontSize: 17,
    fontWeight: "700",
    color: Colors.text,
    flexShrink: 1,
  },
  linkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  viewAll: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.accent,
  },
});
const SectionHeader = ({ title, showTrendingIcon, onViewAll }: Props) => {
  return (
    <View style={styles.row}>
      <View style={styles.titleRow}>
        {showTrendingIcon ? (
          <MaterialCommunityIcons
            name="trending-up"
            size={20}
            color={Colors.trendingRed}
            style={styles.trendIcon}
          />
        ) : null}
        <Text style={styles.title}>{title}</Text>
      </View>
      <Pressable onPress={onViewAll} hitSlop={8}>
        <View style={styles.linkRow}>
          <Text style={styles.viewAll}>View All</Text>
          <MaterialCommunityIcons name="arrow-right" size={18} color={Colors.accent} />
        </View>
      </Pressable>
    </View>
  );
};

export default SectionHeader;
