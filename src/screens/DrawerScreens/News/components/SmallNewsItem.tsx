import React, { useMemo } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Colors } from "../../../../Theme/colors";

export type CompactNews = {
  id: string;
  title: string;
  source: string;
  timeAgo: string;
  thumbUri: string;
  /** Single line from CMS `tags` (e.g. "tests · squad"). */
  tagsPreview?: string;
  /** Short section tag (e.g. IPL, TEST) from CMS feedSlot / tags / category. */
  badgeLabel?: string;
};

type Props = {
  item: CompactNews;
  isLast?: boolean;
  onPress?: () => void;
};


const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    paddingVertical: 12,
  },
  pressed: {
    opacity: 0.9,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  thumb: {
    width: 72,
    height: 72,
    borderRadius: 10,
    backgroundColor: Colors.border,
  },
  thumbPlaceholder: {
    backgroundColor: "#1e293b",
  },
  tagsPreview: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.featuredBadge,
    marginBottom: 3,
    letterSpacing: 0.2,
  },
  body: {
    flex: 1,
    marginLeft: 12,
    justifyContent: "center",
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
    color: Colors.text,
    lineHeight: 20,
    marginBottom: 4,
  },
  source: {
    fontSize: 12,
    color: Colors.textMuted,
    marginBottom: 2,
  },
  time: {
    fontSize: 12,
    color: Colors.textLight,
  },
});
const SmallNewsItem = ({ item, isLast, onPress }: Props) => {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.row,
        !isLast && styles.rowBorder,
        pressed && onPress && styles.pressed,
      ]}
      accessibilityRole={onPress ? "button" : undefined}
    >
      {item.thumbUri ? (
        <Image source={{ uri: item.thumbUri }} style={styles.thumb} />
      ) : (
        <View style={[styles.thumb, styles.thumbPlaceholder]} />
      )}
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {item.title}
        </Text>
        {item.tagsPreview ? (
          <Text style={styles.tagsPreview} numberOfLines={1}>
            {item.tagsPreview}
          </Text>
        ) : null}
        {item.source?.trim() ? (
          <Text style={styles.source} numberOfLines={1}>
            {item.source}
          </Text>
        ) : null}
        <Text style={styles.time}>{item.timeAgo}</Text>
      </View>
    </Pressable>
  );
};

export default SmallNewsItem;
