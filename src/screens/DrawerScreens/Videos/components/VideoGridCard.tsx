import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { Colors } from "../../../../Theme/colors";
import { formatDuration } from "../../../../utils/formatVideoDuration";


export type GridVideo = {
  id: string;
  title: string;
  duration: string;
  thumbnail: string;
  tournament?: string;
  timeAgo?: string;
  trending?: boolean;
  /** Short excerpt for list overlays (e.g. home carousel) — from CMS description/content. */
  subtitleHint?: string;
};

type Props = {
  item: GridVideo;
  selected?: boolean;
  onPress?: () => void;
};


const styles = StyleSheet.create({
  cardShell: {
    flex: 1,
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 10,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  cardShellSelected: {
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  thumbWrap: {
    borderRadius: 10,
    overflow: "hidden",
    marginBottom: 8,
    backgroundColor: Colors.border,
  },
  thumb: {
    width: "100%",
    aspectRatio: 16 / 10,
  },
  trendingBadge: {
    position: "absolute",
    top: 8,
    left: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.trendingRed,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  trendingText: {
    color: Colors.white,
    fontSize: 10,
    fontWeight: "700",
  },
  durationBadge: {
    position: "absolute",
    bottom: 8,
    right: 8,
    backgroundColor: "rgba(0,0,0,0.7)",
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
    fontSize: 14,
    fontWeight: "700",
    color: Colors.text,
    lineHeight: 19,
  },
  meta: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  metaLight: {
    fontSize: 12,
    color: Colors.textLight,
    marginTop: 2,
  },
});
const VideoGridCard = ({ item, selected, onPress }: Props) => {



  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.cardShell,
        selected && styles.cardShellSelected,
        pressed && onPress ? { opacity: 0.94 } : null,
      ]}
    >
      <View style={styles.thumbWrap}>
        <Image source={{ uri: item.thumbnail }} style={styles.thumb} resizeMode="cover" />
        {item.trending ? (
          <View style={styles.trendingBadge}>
            <MaterialCommunityIcons name="trending-up" size={12} color={Colors.white} />
            <Text style={styles.trendingText}>Trending</Text>
          </View>
        ) : null}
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
      {item.timeAgo ? (
        <Text style={styles.metaLight} numberOfLines={1}>
          {item.timeAgo}
        </Text>
      ) : null}
    </Pressable>
  );
};

export default VideoGridCard;
