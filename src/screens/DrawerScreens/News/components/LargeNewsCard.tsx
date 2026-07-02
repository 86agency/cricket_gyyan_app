import React, { useMemo } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Colors } from "../../../../Theme/colors";

export type NewsTagKind = "match" | "social" | "offField";

export type LargeNews = {
  id: string;
  title: string;
  excerpt: string;
  imageUri: string;
  timeAgo: string;
  tag: NewsTagKind;
  /** Overrides badge text from CMS (feedSlot / tags / category). */
  badgeLabel?: string;
};

const TAG_META: Record<
  NewsTagKind,
  { label: string; bg: string }
> = {
  match: { label: "MATCH NEWS", bg: Colors.newsTagMatch },
  social: { label: "SOCIAL NEWS", bg: Colors.newsTagSocial },
  offField: { label: "OFF-FIELD", bg: Colors.newsTagOffField },
};

type Props = {
  item: LargeNews;
  onPress?: () => void;
  /** Inside a parent bordered card — removes outer margin. */
  embed?: boolean;
};


const styles = StyleSheet.create({
  card: {
    marginBottom: 20,
  },
  cardEmbed: {
    marginBottom: 0,
  },
  pressed: {
    opacity: 0.92,
  },
  imageWrap: {
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: 10,
    backgroundColor: Colors.border,
  },
  image: {
    width: "100%",
    aspectRatio: 16 / 10,
  },
  tag: {
    position: "absolute",
    top: 10,
    left: 10,
    maxWidth: "78%",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  imagePlaceholder: {
    backgroundColor: "#1e293b",
  },
  tagText: {
    color: Colors.white,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 17,
    fontWeight: "800",
    color: Colors.text,
    lineHeight: 23,
    marginBottom: 6,
  },
  excerpt: {
    fontSize: 14,
    lineHeight: 20,
    color: Colors.textMuted,
    marginBottom: 8,
  },
  time: {
    fontSize: 12,
    color: Colors.textLight,
    fontWeight: "500",
  },
});
const LargeNewsCard = ({ item, onPress, embed }: Props) => {
  const meta = TAG_META[item.tag];
  const badgeText = (item.badgeLabel?.trim() || meta.label).toUpperCase();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.card,
        embed && styles.cardEmbed,
        pressed && onPress && styles.pressed,
      ]}
      accessibilityRole={onPress ? "button" : undefined}
    >
      <View style={styles.imageWrap}>
        {item.imageUri ? (
          <Image
            source={{ uri: item.imageUri }}
            style={styles.image}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]} />
        )}
        <View style={[styles.tag, { backgroundColor: meta.bg }]}>
          <Text style={styles.tagText} numberOfLines={1}>
            {badgeText}
          </Text>
        </View>
      </View>
      <Text style={styles.title} numberOfLines={3}>
        {item.title}
      </Text>
      <Text style={styles.excerpt} numberOfLines={2}>
        {item.excerpt}
      </Text>
      <Text style={styles.time}>{item.timeAgo}</Text>
    </Pressable>
  );
};

export default LargeNewsCard;
