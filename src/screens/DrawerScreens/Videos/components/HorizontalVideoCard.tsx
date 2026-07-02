import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { Colors } from "../../../../Theme/colors";
import { formatDuration } from "../../../../utils/formatVideoDuration";

export type HorizontalItem = {
  id: string;
  title: string;
  duration: string;
  thumbnail: string;
  tournament?: string;
};

type Props = {
  item: HorizontalItem;
  width: number;
};


const styles = StyleSheet.create({
  card: {
    marginRight: 12,
  },
  thumbWrap: {
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: 8,
    backgroundColor: Colors.border,
  },
  thumb: {
    width: "100%",
    aspectRatio: 16 / 9,
  },
  durationBadge: {
    position: "absolute",
    bottom: 8,
    right: 8,
    backgroundColor: "rgba(0,0,0,0.75)",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
  },
  durationText: {
    color: Colors.white,
    fontSize: 11,
    fontWeight: "600",
  },
  title: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.text,
    lineHeight: 18,
  },
  meta: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
});
const HorizontalVideoCard = ({ item, width }: Props) => {
  return (
    <View style={[styles.card, { width }]}>
      <View style={styles.thumbWrap}>
        <Image source={{ uri: item.thumbnail }} style={styles.thumb} resizeMode="cover" />
        <View style={styles.durationBadge}>
          <Text style={styles.durationText}>{formatDuration(item.duration)}</Text>
        </View>
      </View>
      <Text style={styles.title} numberOfLines={2}>
        {item.title}
      </Text>
      {item.tournament ? (
        <Text style={styles.meta} numberOfLines={1}>
          {item.tournament}
        </Text>
      ) : null}
    </View>
  );
};

export default HorizontalVideoCard;
