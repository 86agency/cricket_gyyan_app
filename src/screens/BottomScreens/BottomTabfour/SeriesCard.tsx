import React, { useMemo } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { Colors } from "../../../Theme/colors";
import { flagUrlForCode } from "../Home/HomeDummy";
import type { SeriesRow } from "./seriesScreenData";

type Props = { row: SeriesRow };

const linkBlue = "#2563EB";


const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    marginBottom: 10,
  },
  top: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: "#FFFBEB",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  flag: {
    width: 44,
    height: 44,
    borderRadius: 8,
    marginRight: 12,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
    color: Colors.text,
    marginBottom: 4,
  },
  dates: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: "500",
  },
  footer: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  link: {
    fontSize: 13,
    fontWeight: "700",
    color: linkBlue,
  },
  linkSep: {
    fontSize: 13,
    color: Colors.textMuted,
  },
});
const SeriesCard = ({ row }: Props) => {
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        {row.visual === "trophy" ? (
          <View style={styles.iconBox}>
            <MaterialCommunityIcons name="trophy" size={28} color="#CA8A04" />
          </View>
        ) : (
          <Image
            source={{ uri: flagUrlForCode(row.flagCode ?? "IN") }}
            style={styles.flag}
          />
        )}
        <View style={styles.textCol}>
          <Text style={styles.title} numberOfLines={2}>
            {row.title}
          </Text>
          <Text style={styles.dates} numberOfLines={2}>
            {row.dateRange}
          </Text>
        </View>
      </View>
      {row.showFooterLinks ? (
        <View style={styles.footer}>
          <Pressable onPress={() => {}}>
            <Text style={styles.link}>Fixtures & Results</Text>
          </Pressable>
          <Text style={styles.linkSep}> </Text>
          <Pressable onPress={() => {}}>
            <Text style={styles.link}>Points Table</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
};

export default SeriesCard;
