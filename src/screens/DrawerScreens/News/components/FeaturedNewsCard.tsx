import React, { useMemo } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Colors } from "../../../../Theme/colors";

export type FeaturedNews = {
  id: string;
  title: string;
  excerpt: string;
  imageUri: string;
  /** Shown on the top badge (from CMS feedSlot / tags / category). */
  badgeLabel?: string;
  /** Footer line: time — from publishDate in mapper. */
  dateLabel: string;
};

type Props = {
  item: FeaturedNews;
  onPress?: () => void;
};


const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: 16,
    backgroundColor: Colors.border,
  },
  pressed: {
    opacity: 0.92,
  },
  image: {
    width: "100%",
    aspectRatio: 16 / 10,
  },
  imagePlaceholder: {
    backgroundColor: "#1e293b",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    padding: 12,
  },
  badge: {
    alignSelf: "flex-start",
    maxWidth: "85%",
    backgroundColor: Colors.newsTagMatch,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  badgeText: {
    color: Colors.white,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  flexSpacer: {
    flex: 1,
  },
  bottom: {
    backgroundColor: "rgba(0,0,0,0.58)",
    marginHorizontal: -12,
    marginBottom: -12,
    padding: 14,
  },
  title: {
    color: Colors.white,
    fontSize: 17,
    fontWeight: "800",
    lineHeight: 23,
    marginBottom: 6,
  },
  excerpt: {
    color: "rgba(255,255,255,0.92)",
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 8,
  },
  date: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 12,
    fontWeight: "600",
  },
});
const FeaturedNewsCard = ({ item, onPress }: Props) => {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.card, pressed && onPress && styles.pressed]}
      accessibilityRole={onPress ? "button" : undefined}
    >
      {item.imageUri ? (
        <Image
          source={{ uri: item.imageUri }}
          style={styles.image}
          resizeMode="cover"
        />
      ) : (
        <View style={[styles.image, styles.imagePlaceholder]} />
      )}
      <View style={styles.overlay}>
        <View style={styles.badge}>
          <Text style={styles.badgeText} numberOfLines={1}>
            {item.badgeLabel?.trim() || "MATCH NEWS"}
          </Text>
        </View>
        <View style={styles.flexSpacer} />
        <View style={styles.bottom}>
          <Text style={styles.title} numberOfLines={3}>
            {item.title}
          </Text>
          <Text style={styles.excerpt} numberOfLines={2}>
            {item.excerpt}
          </Text>
          <Text style={styles.date}>{item.dateLabel}</Text>
        </View>
      </View>
    </Pressable>
  );
};

export default FeaturedNewsCard;
