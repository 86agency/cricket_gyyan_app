import React, { useMemo } from "react";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Colors } from "../../../../Theme/colors";
import type { CompactNews } from "../../../DrawerScreens/News/components/SmallNewsItem";

type Props = {
  items: CompactNews[];
  /** When false, only the card list is shown (e.g. section title already on featured block). */
  showTitle?: boolean;
  onItemPress?: (articleId: string) => void;
};


const styles = StyleSheet.create({
  wrap: {
    marginBottom: 24,
  },
  wrapBelowFeatured: {
    marginTop: 4,
    backgroundColor: "#EEF4FB",
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.primary,
    marginBottom: 12,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 4,
  },
  cardBelowFeatured: {
    backgroundColor: "transparent",
    borderWidth: 0,
    borderRadius: 0,
    paddingHorizontal: 0,
    paddingTop: 0,
    paddingBottom: 0,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
  },
  rowPressed: {
    opacity: 0.88,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: 8,
    backgroundColor: Colors.border,
    marginRight: 12,
  },
  thumbPh: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.text,
    lineHeight: 19,
  },
  subline: {
    marginTop: 4,
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: "500",
  },
});
const TrendingNewsListSection = ({
  items,
  showTitle = true,
  onItemPress,
}: Props) => {
  if (!items.length) {
    return null;
  }

  return (
    <View style={[styles.wrap, !showTitle && styles.wrapBelowFeatured]}>
      {showTitle ? <Text style={styles.title}>Trending News</Text> : null}
      <View style={[styles.card, !showTitle && styles.cardBelowFeatured]}>
        {items.map((item, index) => (
          <Pressable
            key={item.id}
            onPress={() => onItemPress?.(item.id)}
            disabled={!onItemPress}
            style={({ pressed }) => [
              styles.row,
              index < items.length - 1 && styles.rowBorder,
              pressed && onItemPress && styles.rowPressed,
            ]}
            accessibilityRole={onItemPress ? "button" : undefined}
          >
            {item.thumbUri ? (
              <Image source={{ uri: item.thumbUri }} style={styles.thumb} />
            ) : (
              <View style={[styles.thumb, styles.thumbPh]} />
            )}
            <View style={styles.textCol}>
              <Text style={styles.rowTitle} numberOfLines={3}>
                {item.title}
              </Text>
              {(item.source || item.timeAgo) ? (
                <Text style={styles.subline} numberOfLines={1}>
                  {[item.source, item.timeAgo].filter(Boolean).join(" · ")}
                </Text>
              ) : null}
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
};

export default TrendingNewsListSection;
