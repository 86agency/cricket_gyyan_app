import React, { useState } from "react";
import {
  Image,
  LayoutChangeEvent,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { Colors } from "../../../../Theme/colors";
import type { GalleryPhotoDetail } from "../GalleryDetail";

const CARD_RADIUS = 16;
const OVERLAY_FADE_H = 88;

type Props = {
  item: GalleryPhotoDetail;
};


const styles = StyleSheet.create({
  card: {
    borderRadius: CARD_RADIUS,
    overflow: "hidden",
    backgroundColor: Colors.chipInactiveBg,
    marginBottom: 16,
  },
  imageBox: {
    width: "100%",
    borderRadius: CARD_RADIUS,
    overflow: "hidden",
    position: "relative",
  },
  placeholder: {
    backgroundColor: Colors.chipInactiveBg,
  },
  image: {
    width: "100%",
    aspectRatio: 4 / 3,
    backgroundColor: Colors.chipInactiveBg,
  },
  gradientSlot: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: OVERLAY_FADE_H,
    borderBottomLeftRadius: CARD_RADIUS,
    borderBottomRightRadius: CARD_RADIUS,
    overflow: "hidden",
  },
  captionOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 14,
    borderBottomLeftRadius: CARD_RADIUS,
    borderBottomRightRadius: CARD_RADIUS,
  },
  caption: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.white,
    lineHeight: 20,
    textShadowColor: "rgba(0,0,0,0.35)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  shareBtn: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(15,23,42,0.72)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.35)",
  },
});
const GalleryImageCard = ({ item }: Props) => {
  const caption = item.caption?.trim();
  const [boxW, setBoxW] = useState(0);
  const gradId = `galCap-${item._id ?? "x"}`;

  const onImageBoxLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && w !== boxW) setBoxW(w);
  };

  const onShare = async () => {
    const imageUrl = item.image_url?.trim();
    if (!imageUrl) return;
    await Share.share({
      title: caption || "Cricket Gallery",
      message: caption ? `${caption}\n${imageUrl}` : imageUrl,
      url: imageUrl,
    });
  };

  return (
    <Pressable
      style={styles.card}
      // onPress={() =>
      //   navigation.navigate("GalleryDetail", {
      //     photo: item,
      //   })
      // }
    >
      <View style={styles.imageBox} onLayout={onImageBoxLayout}>
        {item.image_url ? (
          <Image
            source={{ uri: item.image_url }}
            style={styles.image}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.image, styles.placeholder]} />
        )}
        {item.image_url ? (
          <Pressable
            style={styles.shareBtn}
            onPress={onShare}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Share image"
          >
            <MaterialCommunityIcons
              name="share-variant-outline"
              size={21}
              color={Colors.white}
            />
          </Pressable>
        ) : null}
        {caption && boxW > 0 ? (
          <>
            <View style={styles.gradientSlot} pointerEvents="none">
              <Svg width={boxW} height={OVERLAY_FADE_H}>
                <Defs>
                  <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#0f172a" stopOpacity="0" />
                    <Stop offset="0.35" stopColor="#0f172a" stopOpacity="0.55" />
                    <Stop offset="1" stopColor="#0f172a" stopOpacity="0.88" />
                  </LinearGradient>
                </Defs>
                <Rect
                  width={boxW}
                  height={OVERLAY_FADE_H}
                  fill={`url(#${gradId})`}
                />
              </Svg>
            </View>
            <View style={styles.captionOverlay}>
              <Text style={styles.caption} numberOfLines={3}>
                {caption}
              </Text>
            </View>
          </>
        ) : null}
      </View>
    </Pressable>
  );
};

export default GalleryImageCard;
