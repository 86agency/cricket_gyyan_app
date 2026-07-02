import React, { useId, useState } from "react";
import {
  ActivityIndicator,
  Image,
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { Colors } from "../../../../Theme/colors";
import type { FeaturedNews } from "../../../DrawerScreens/News/components/FeaturedNewsCard";
import type { CompactNews } from "../../../DrawerScreens/News/components/SmallNewsItem";

type Props = {
  item: FeaturedNews | null;
  isLoading?: boolean;
  onPress?: () => void;
  /** Opens full News screen (reference: “All news”). */
  onAllNewsPress?: () => void;
  /** Up to five compact rows under the hero (same feed order as home list). */
  moreItems?: CompactNews[];
  onMoreItemPress?: (articleId: string) => void;
};

function tagAccentColor(label: string): string {
  const u = label.toUpperCase();
  if (u.includes("IPL") || u.includes("T20")) return "#EA580C";
  if (u.includes("TEST")) return "#334155";
  if (u.includes("LATEST") || u.includes("BREAKING")) return Colors.newsTagOffField;
  if (u.includes("WOMEN") || u.includes("ODI")) return Colors.featuredBadge;
  return Colors.textMuted;
}

function splitFeaturedTitle(title: string): { head: string; tail: string } {
  const clean = String(title ?? "").trim();
  if (!clean) return { head: "", tail: "" };
  const lastComma = clean.lastIndexOf(",");
  if (lastComma > -1 && lastComma < clean.length - 1) {
    return {
      head: clean.slice(0, lastComma + 1).trim(),
      tail: clean.slice(lastComma + 1).trim(),
    };
  }
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length <= 3) return { head: clean, tail: "" };
  return {
    head: words.slice(0, -3).join(" "),
    tail: words.slice(-3).join(" "),
  };
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 8,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    gap: 12,
  },
  sectionTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: "800",
    color: Colors.homeSectionHeading,
  },
  allNewsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingVertical: 4,
    paddingLeft: 8,
  },
  allNewsText: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.newsTagMatch,
  },
  allNewsChevron: {
    fontSize: 15,
    fontWeight: "700",
    color: Colors.newsTagMatch,
    marginTop: -1,
  },
  pressable: {
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#0f172a",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(15, 23, 42, 0.18)",
  },
  pressed: {
    opacity: 0.94,
  },
  /** Taller than 5:3 so headline + excerpt + meta fit in the lower half without clipping. */
  media: {
    width: "100%",
    aspectRatio: 4 / 3,
    backgroundColor: "#1e293b",
  },
  imageZoomWrap: {
    ...StyleSheet.absoluteFillObject,
    overflow: "hidden",
  },
  image: {
    ...StyleSheet.absoluteFillObject,
    /** Slight zoom-out so the top “photo” half shows more of the subject. */
    transform: [{ scale: 0.98 }],
  },
  imagePh: {
    backgroundColor: "#1e293b",
  },
  svgLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  /** Upper half: mostly unobstructed image + floating badge. */
  badgeFloating: {
    position: "absolute",
    top: 12,
    left: 16,
    zIndex: 2,
    backgroundColor: "rgba(15,23,42,0.52)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  /** Lower half: gradient-backed copy (headline → excerpt → meta). */
  textBlock: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    top: "50%",
    justifyContent: "flex-start",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 18,
  },
  badgeText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  headline: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "700",
    lineHeight: 26,
    marginBottom: 8,
    ...Platform.select({
      ios: { fontFamily: "Georgia" },
      android: { fontFamily: "serif" },
      default: {},
    }),
  },
  excerpt: {
    color: "rgba(255,255,255,0.94)",
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "400",
    marginBottom: 10,
    ...Platform.select({
      ios: {},
      android: { fontFamily: "sans-serif" },
      default: {},
    }),
  },
  meta: {
    fontSize: 12,
    fontWeight: "400",
    color: "rgba(255,255,255,0.72)",
    ...Platform.select({
      ios: {},
      android: { fontFamily: "sans-serif" },
      default: {},
    }),
  },
  loadingCard: {
    width: "100%",
    aspectRatio: 4 / 3,
    borderRadius: 16,
    backgroundColor: "#1e293b",
    alignItems: "center",
    justifyContent: "center",
  },
  moreList: {
    marginTop: 12,
    gap: 10,
  },
  smallCard: {
    backgroundColor: Colors.white,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "flex-start",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  smallCardPressed: {
    opacity: 0.92,
  },
  thumb: {
    width: 80,
    height: 80,
    borderRadius: 10,
    backgroundColor: Colors.border,
    marginRight: 14,
  },
  thumbPh: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  rightCol: {
    flex: 1,
    minWidth: 0,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    marginBottom: 6,
  },
  tag: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  metaSep: {
    fontSize: 12,
    color: Colors.textLight,
    marginHorizontal: 3,
    fontWeight: "500",
  },
  timeAgo: {
    fontSize: 12,
    color: Colors.textLight,
    fontWeight: "500",
  },
  listTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: Colors.text,
    lineHeight: 20,
  },
  featuredBoxWrap: {
    marginTop: 14,
    marginHorizontal: -16,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#020617",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(148, 163, 184, 0.28)",
  },
  /**
   * Outer media area. Width-only — we deliberately removed the
   * `aspectRatio: 3 / 4` constraint that used to live here. With a fixed
   * aspect ratio, when the headline + related-rows block was tall, the
   * inner content overflowed the bottom of the photo region, which made
   * the inner panel look short while the photo + dark gradient stayed at
   * the original aspect-ratio height (the "inset" / clipped look from the
   * bug screenshot). Letting the height grow with content keeps the photo
   * and dark wash behind everything, so the background fills the entire
   * box.
   */
  featuredBoxMedia: {
    width: "100%",
    backgroundColor: "#0b1220",
    minHeight: 320,
    position: "relative",
  },
  /** Full-bleed hero photo. Sits below the dark gradients + content. */
  featuredBoxBgImage: {
    ...StyleSheet.absoluteFillObject,
  },
  /**
   * Glass-style inner card (same idea as the old inset panel): rounded
   * corners, semi-transparent fill so the hero photo reads through, hairline
   * border, and margin so the full-bleed image peeks around the edges.
   */
  featuredBoxOverlay: {
    marginHorizontal: 12,
    marginVertical: 12,
    borderRadius: 16,
    overflow: "hidden",
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 22,
    backgroundColor: "rgba(3, 10, 24, 0.42)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(148, 163, 184, 0.34)",
  },
  featuredStoryEyebrow: {
    color: "rgba(226,232,240,0.75)",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.6,
    marginBottom: 12,
  },
  heroTextRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  /**
   * Vertical accent rail beside the headline. Color is painted by an
   * inner SVG `LinearGradient` (cyan → green → yellow), so this view
   * only handles sizing + clipping. No solid background color, otherwise
   * it would hide the gradient.
   */
  colorBar: {
    width: 4,
    height: 138,
    borderRadius: 4,
    marginRight: 12,
    overflow: "hidden",
    backgroundColor: "transparent",
  },
  heroTextCol: {
    flex: 1,
    minWidth: 0,
  },
  featuredBoxTitle: {
    fontSize: 18,
    lineHeight: 29,
    color: "#ffffff",
    fontWeight: "900",
    textTransform: "uppercase" 
  },
  featuredBoxTitleTail: {
    color: "#56f7a3",
  },
  featuredBoxDesc: {
    marginTop: 10,
    fontSize: 15,
    lineHeight: 22,
    color: "rgba(241,245,249,0.92)",
    fontWeight: "500",
  },
  allStoriesBtn: {
    marginTop: 10,
    alignSelf: "flex-start",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(226,232,240,0.62)",
    paddingHorizontal: 22,
    paddingVertical: 10,
  },
  allStoriesBtnPressed: {
    opacity: 0.8,
  },
  allStoriesBtnText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "800",
  },
  relatedDivider: {
    marginTop: 10,
    marginBottom: 8,
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(148,163,184,0.5)",
  },
  relatedHeading: {
    color: "#00e571",
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  relatedRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 4,
  },
  relatedRowPressed: {
    opacity: 0.8,
  },
  relatedArrow: {
    color: "#00e571",
    fontSize: 12,
    marginRight: 8,
    marginTop: 3,
    fontWeight: "900",
  },
  relatedTitle: {
    flex: 1,
    color: "#f8fafc",
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "600",
  },
});

const TrendingNewsFeatured = ({
  item,
  isLoading,
  onPress,
  onAllNewsPress,
  moreItems,
  onMoreItemPress,
}: Props) => {
  const gradId = `featGrad${useId().replace(/[^a-zA-Z0-9_]/g, "")}`;
  const boxGradId = `featLongGrad${useId().replace(/[^a-zA-Z0-9_]/g, "")}`;
  const panelGradId = `featPanelGrad${useId().replace(/[^a-zA-Z0-9_]/g, "")}`;
  const barGradId = `featBarGrad${useId().replace(/[^a-zA-Z0-9_]/g, "")}`;
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [boxSize, setBoxSize] = useState({ w: 0, h: 0 });

  const rows = (moreItems ?? []).slice(0, 5);
  const relatedRows = rows.slice(0, 3);

  if (isLoading && !item) {
    return (
      <View style={styles.wrap}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Today's Narrative</Text>
          {onAllNewsPress ? (
            <Pressable
              onPress={onAllNewsPress}
              style={({ pressed }) => [styles.allNewsRow, pressed && { opacity: 0.75 }]}
              accessibilityRole="button"
              accessibilityLabel="All news"
            >
              <Text style={styles.allNewsText}>All news</Text>
              <Text style={styles.allNewsChevron}>›</Text>
            </Pressable>
          ) : null}
        </View>
        <View style={styles.loadingCard}>
          <ActivityIndicator size="small" color="#94a3b8" />
        </View>
      </View>
    );
  }

  if (!item) {
    return null;
  }

  const badge = (item.badgeLabel ?? "").trim().toUpperCase() || "NEWS";
  const excerpt = (item.excerpt ?? "").trim();
  const featuredTitle = splitFeaturedTitle(item.title ?? "");

  const onMediaLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0 && (width !== size.w || height !== size.h)) {
      setSize({ w: width, h: height });
    }
  };
  const onBoxMediaLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0 && (width !== boxSize.w || height !== boxSize.h)) {
      setBoxSize({ w: width, h: height });
    }
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Today's Narrative</Text>
        {onAllNewsPress ? (
          <Pressable
            onPress={onAllNewsPress}
            style={({ pressed }) => [styles.allNewsRow, pressed && { opacity: 0.75 }]}
            accessibilityRole="button"
            accessibilityLabel="All news"
          >
            <Text style={styles.allNewsText}>All news</Text>
            <Text style={styles.allNewsChevron}>›</Text>
          </Pressable>
        ) : null}
      </View>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        style={({ pressed }) => [
          styles.pressable,
          pressed && onPress && styles.pressed,
        ]}
        accessibilityRole={onPress ? "button" : undefined}
      >
        <View style={styles.media} onLayout={onMediaLayout}>
          {item.imageUri ? (
            <View style={styles.imageZoomWrap}>
              <Image source={{ uri: item.imageUri }} style={styles.image} resizeMode="cover" />
            </View>
          ) : (
            <View style={[StyleSheet.absoluteFillObject, styles.imagePh]} />
          )}
          <View style={styles.badgeFloating} pointerEvents="none">
            <Text style={styles.badgeText} numberOfLines={1}>
              {badge}
            </Text>
          </View>
          {size.w > 0 && size.h > 0 ? (
            <Svg
              pointerEvents="none"
              width={size.w}
              height={size.h}
              style={styles.svgLayer}
            >
              <Defs>
                <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor="#000000" stopOpacity={0} />
                  <Stop offset="0.5" stopColor="#000000" stopOpacity={0} />
                  <Stop offset="0.56" stopColor="#03050a" stopOpacity={0.34} />
                  <Stop offset="0.74" stopColor="#03050a" stopOpacity={0.8} />
                  <Stop offset="1" stopColor="#02040a" stopOpacity={0.97} />
                </LinearGradient>
              </Defs>
              <Rect x={0} y={0} width={size.w} height={size.h} fill={`url(#${gradId})`} />
            </Svg>
          ) : null}
          <View style={styles.textBlock} pointerEvents="box-none">
            <Text style={styles.headline} numberOfLines={4}>
              {item.title}
            </Text>
            {/* {excerpt ? (
              <Text style={styles.excerpt} numberOfLines={3}>
                {excerpt}
              </Text>
            ) : null} */}
            {item.dateLabel ? (
              <Text style={styles.meta} numberOfLines={2}>
                {item.dateLabel}
              </Text>
            ) : null}
          </View>
        </View>
      </Pressable>

      {rows.length > 0 ? (
        <View style={styles.moreList}>
          {rows.map((row) => {
            const tag = (row.badgeLabel ?? "").trim();
            return (
              <Pressable
                key={row.id}
                onPress={() => onMoreItemPress?.(row.id)}
                disabled={!onMoreItemPress}
                style={({ pressed }) => [
                  styles.smallCard,
                  pressed && onMoreItemPress && styles.smallCardPressed,
                ]}
                accessibilityRole={onMoreItemPress ? "button" : undefined}
              >
                {row.thumbUri ? (
                  <Image source={{ uri: row.thumbUri }} style={styles.thumb} resizeMode="cover" />
                ) : (
                  <View style={[styles.thumb, styles.thumbPh]} />
                )}
                <View style={styles.rightCol}>
                  <View style={styles.metaRow}>
                    {tag ? (
                      <Text
                        style={[styles.tag, { color: tagAccentColor(tag) }]}
                        numberOfLines={1}
                      >
                        {tag.toUpperCase()}
                      </Text>
                    ) : null}
                    {tag ? <Text style={styles.metaSep}>·</Text> : null}
                    <Text style={styles.timeAgo} numberOfLines={1}>
                      {row.timeAgo}
                    </Text>
                  </View>
                  <Text style={styles.listTitle} numberOfLines={3}>
                    {row.title}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <View style={styles.featuredBoxWrap}>
        <View
          style={styles.featuredBoxMedia}
          onLayout={onBoxMediaLayout}
          pointerEvents="box-none"
        >
          {/**
           * Background layer 1: full-bleed hero photo. Sits absolutely
           * behind everything so it always fills the media box,
           * regardless of how tall the content grows below.
           */}
          {item.imageUri ? (
            <Image
              source={{ uri: item.imageUri }}
              style={styles.featuredBoxBgImage}
              resizeMode="cover"
            />
          ) : (
            <View style={[StyleSheet.absoluteFillObject, styles.imagePh]} />
          )}
          {/**
           * Background layer 2: diagonal dark wash so the photo doesn't
           * read as bright on one side. Sized once we know the laid-out
           * box width/height.
           */}
          {boxSize.w > 0 && boxSize.h > 0 ? (
            <Svg
              pointerEvents="none"
              width={boxSize.w}
              height={boxSize.h}
              style={styles.svgLayer}
            >
              <Defs>
                <LinearGradient id={boxGradId} x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0" stopColor="#020617" stopOpacity={0.28} />
                  <Stop offset="0.45" stopColor="#020617" stopOpacity={0.48} />
                  <Stop offset="0.85" stopColor="#020617" stopOpacity={0.68} />
                  <Stop offset="1" stopColor="#020617" stopOpacity={0.78} />
                </LinearGradient>
              </Defs>
              <Rect x={0} y={0} width={boxSize.w} height={boxSize.h} fill={`url(#${boxGradId})`} />
            </Svg>
          ) : null}
          {/**
           * Background layer 3: vertical legibility wash that covers the
           * full panel so the text reads cleanly without revealing the
           * photo in the bottom half. Same opacity left → right so the
           * panel never looks "half-covered".
           */}
          {boxSize.w > 0 && boxSize.h > 0 ? (
            <Svg
              pointerEvents="none"
              width={boxSize.w}
              height={boxSize.h}
              style={styles.svgLayer}
            >
              <Defs>
                <LinearGradient id={panelGradId} x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor="#050d1a" stopOpacity={0.52} />
                  <Stop offset="0.45" stopColor="#060f1d" stopOpacity={0.62} />
                  <Stop offset="1" stopColor="#070f1c" stopOpacity={0.78} />
                </LinearGradient>
              </Defs>
              <Rect x={0} y={0} width={boxSize.w} height={boxSize.h} fill={`url(#${panelGradId})`} />
            </Svg>
          ) : null}
          <View style={styles.featuredBoxOverlay}>
            <Text style={styles.featuredStoryEyebrow}>FEATURED STORY</Text>
            <View style={styles.heroTextRow}>
              <View style={styles.colorBar}>
                {/**
                 * Cyan → green → yellow gradient rail painted as an SVG
                 * so the 4px-wide bar stays crisp on all densities.
                 */}
                <Svg
                  pointerEvents="none"
                  width="100%"
                  height="100%"
                  style={StyleSheet.absoluteFillObject}
                >
                  <Defs>
                    <LinearGradient id={barGradId} x1="0" y1="0" x2="0" y2="1">
                      <Stop offset="0" stopColor="#3CB4F5" stopOpacity={1} />
                      <Stop offset="0.55" stopColor="#56F7A3" stopOpacity={1} />
                      <Stop offset="1" stopColor="#F5C84B" stopOpacity={1} />
                    </LinearGradient>
                  </Defs>
                  <Rect
                    x="0"
                    y="0"
                    width="100%"
                    height="100%"
                    rx={2}
                    ry={2}
                    fill={`url(#${barGradId})`}
                  />
                </Svg>
              </View>
              <View style={styles.heroTextCol}>
                <Text style={styles.featuredBoxTitle} numberOfLines={5}>
                  {featuredTitle.head}
                  {featuredTitle.tail ? "\n" : ""}
                  {featuredTitle.tail ? (
                    <Text style={styles.featuredBoxTitleTail}>{featuredTitle.tail}</Text>
                  ) : null}
                </Text>
                {excerpt ? (
                  <Text style={styles.featuredBoxDesc} numberOfLines={3}>
                    {excerpt}
                  </Text>
                ) : null}
              </View>
            </View>
            <Pressable
              onPress={onAllNewsPress ?? onPress}
              disabled={!onAllNewsPress && !onPress}
              style={({ pressed }) => [styles.allStoriesBtn, pressed && styles.allStoriesBtnPressed]}
              accessibilityRole={onAllNewsPress || onPress ? "button" : undefined}
              accessibilityLabel="All stories"
            >
              <Text style={styles.allStoriesBtnText}>ALL STORIES</Text>
            </Pressable>
            <View style={styles.relatedDivider} />
            <Text style={styles.relatedHeading}>RELATED CONTENT</Text>
            {relatedRows.map((row) => (
              <Pressable
                key={`related-${row.id}`}
                onPress={() => onMoreItemPress?.(row.id)}
                disabled={!onMoreItemPress}
                style={({ pressed }) => [styles.relatedRow, pressed && styles.relatedRowPressed]}
                accessibilityRole={onMoreItemPress ? "button" : undefined}
              >
                <Text style={styles.relatedArrow}>{">"}</Text>
                <Text style={styles.relatedTitle} numberOfLines={2}>
                  {row.title}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
};

export default TrendingNewsFeatured;
