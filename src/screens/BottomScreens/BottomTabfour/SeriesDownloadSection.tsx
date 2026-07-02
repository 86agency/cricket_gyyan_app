import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { Colors } from "../../../Theme/colors";
import type { DownloadItem } from "./seriesScreenData";

const linkBlue = "#2563EB";

type Props = { items: DownloadItem[] };


const styles = StyleSheet.create({
  wrap: {
    marginTop: 8,
    marginBottom: 24,
  },
  heading: {
    fontSize: 11,
    fontWeight: "800",
    color: Colors.textMuted,
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 4,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 10,
  },
  rowPressed: {
    opacity: 0.85,
  },
  icon: {
    marginTop: 2,
  },
  label: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: linkBlue,
    lineHeight: 20,
  },
});
const SeriesDownloadSection = ({ items }: Props) => {
  if (!items.length) return null;

  return (
    <View style={styles.wrap}>
      <Text style={styles.heading}>DOWNLOAD SCHEDULE</Text>
      <View style={styles.card}>
        {items.map((item) => (
          <Pressable
            key={item.id}
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            onPress={() => {}}
          >
            <MaterialCommunityIcons
              name="download"
              size={20}
              color={linkBlue}
              style={styles.icon}
            />
            <Text style={styles.label}>{item.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
};

export default SeriesDownloadSection;
