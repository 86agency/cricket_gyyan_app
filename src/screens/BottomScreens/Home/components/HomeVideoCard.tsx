import React, { memo, useCallback, useMemo } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { Colors } from "../../../../Theme/colors";

export type HomeVideoItem = {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  thumbUri: string;
};

type Props = {
  item: HomeVideoItem;
  /** Stable callback from parent — avoids new function per row on each list render. */
  onPress?: (videoId: string) => void;
};

const CARD_W = 176;
/** Fixed pixel height (width × 13/9) so the card never stretches below the image in horizontal lists. */
const IMAGE_H = Math.round(CARD_W * (13 / 9));
/** Bottom fade: ~55% of image — strong legibility like reference cards. */
const BOTTOM_GRADIENT_H = Math.round(IMAGE_H * 0.55);

/** Card width + `marginRight` on card (used by FlatList `getItemLayout`). */
export const HOME_VIDEO_CARD_ITEM_LENGTH = CARD_W + 12;

const HomeVideoCard = memo(({ item, onPress }: Props) => {
  const handlePress = useCallback(() => {
    onPress?.(item.id);
  }, [item.id, onPress]);

  const gradId = useMemo(
    () => `hv-${item.id.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) || "g"}`,
    [item.id],
  );

  return (
    <Pressable
      onPress={onPress ? handlePress : undefined}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.card,
        { width: CARD_W, alignSelf: "flex-start" },
        pressed && onPress && styles.pressed,
      ]}
      accessibilityRole={onPress ? "button" : undefined}
    >
      <View style={[styles.mediaShell, { height: IMAGE_H }]}>
        {item.thumbUri ? (
          <Image
            source={{ uri: item.thumbUri }}
            style={styles.image}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.image, styles.imagePh]} />
        )}

        <View
          style={[styles.gradientSlot, { height: BOTTOM_GRADIENT_H }]}
          pointerEvents="none"
        >
          <Svg width={CARD_W} height={BOTTOM_GRADIENT_H}>
            <Defs>
              <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#000000" stopOpacity="0" />
                <Stop offset="0.28" stopColor="#000000" stopOpacity="0.35" />
                <Stop offset="0.62" stopColor="#000000" stopOpacity="0.72" />
                <Stop offset="1" stopColor="#000000" stopOpacity="0.92" />
              </LinearGradient>
            </Defs>
            <Rect
              width={CARD_W}
              height={BOTTOM_GRADIENT_H}
              fill={`url(#${gradId})`}
            />
          </Svg>
        </View>

        <View style={styles.playWrap} pointerEvents="none">
          <View style={styles.playCircle}>
            <MaterialCommunityIcons name="play" size={24} color={Colors.primary} />
          </View>
        </View>

        <View style={styles.bottom} pointerEvents="none">
          <Text style={styles.category} numberOfLines={1}>
            {item.category}
          </Text>
          <Text style={styles.title} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={3}>
            {item.subtitle}
          </Text>
        </View>
      </View>
    </Pressable>
  );
});

HomeVideoCard.displayName = "HomeVideoCard";

export default HomeVideoCard;

const styles = StyleSheet.create({
  card: {
    marginRight: 12,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: Colors.black,
  },
  pressed: {
    opacity: 0.92,
  },
  mediaShell: {
    width: "100%",
    position: "relative",
    borderRadius: 14,
    overflow: "hidden",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  imagePh: {
    backgroundColor: Colors.border,
  },
  gradientSlot: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderBottomLeftRadius: 14,
    borderBottomRightRadius: 14,
    overflow: "hidden",
  },
  playWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  playCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "rgba(255,255,255,0.52)",
    alignItems: "center",
    justifyContent: "center",
  },
  bottom: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: "transparent",
  },
  category: {
    fontSize: 9,
    fontWeight: "800",
    color: "rgba(255,255,255,0.92)",
    letterSpacing: 0.7,
    marginBottom: 5,
    textShadowColor: "rgba(0,0,0,0.45)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  title: {
    fontSize: 14,
    fontWeight: "800",
    color: Colors.white,
    lineHeight: 18,
    marginBottom: 5,
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  subtitle: {
    fontSize: 11,
    fontWeight: "500",
    color: "rgba(255,255,255,0.95)",
    lineHeight: 15,
    textShadowColor: "rgba(0,0,0,0.45)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});
