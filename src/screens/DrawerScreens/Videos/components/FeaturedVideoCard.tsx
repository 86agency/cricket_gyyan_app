import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { Colors } from "../../../../Theme/colors";
import { formatDuration } from "../../../../utils/formatVideoDuration";

export type FeaturedVideo = {
  id: string;
  title: string;
  duration: string;
  thumbnail: string;
  badge?: string;
};

type Props = {
  item: FeaturedVideo;
  /** When set, the whole card is tappable (overlay uses `box-none` so nothing blocks the press). */
  onPress?: () => void;
};


const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    overflow: "hidden",
    marginBottom: 16,
    backgroundColor: Colors.border,
  },
  cardPressed: {
    opacity: 0.94,
  },
  image: {
    width: "100%",
    aspectRatio: 16 / 9,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    padding: 12,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
    flex: 1,
    paddingRight: 8,
  },
  flexSpacer: {
    flex: 1,
  },
  badge: {
    backgroundColor: Colors.featuredBadge,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    color: Colors.white,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  durationPill: {
    backgroundColor: "rgba(0,0,0,0.65)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  durationSmall: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: "600",
  },
  playCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.playIconBg,
    alignItems: "center",
    justifyContent: "center",
  },
  bottomBar: {
    backgroundColor: Colors.overlay,
    marginHorizontal: -12,
    marginBottom: -12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  title: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 22,
  },
});
const FeaturedVideoCard = ({ item, onPress }: Props) => {
  const body = (
    <>
      <Image source={{ uri: item.thumbnail }} style={styles.image} resizeMode="cover" />
      <View style={styles.overlay} pointerEvents="box-none">
        <View style={styles.topRow} pointerEvents="box-none">
          <View style={styles.badgeRow}>
            {item.badge ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{item.badge}</Text>
              </View>
            ) : null}
            <View style={styles.durationPill}>
              <Text style={styles.durationSmall}>{formatDuration(item.duration)}</Text>
            </View>
          </View>
          <View style={styles.playCircle}>
            <MaterialCommunityIcons name="play" size={28} color={Colors.primary} />
          </View>
        </View>
        <View style={styles.flexSpacer} pointerEvents="none" />
        <View style={styles.bottomBar} pointerEvents="box-none">
          <Text style={styles.title} numberOfLines={2}>
            {item.title}
          </Text>
        </View>
      </View>
    </>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
        accessibilityRole="button"
        accessibilityLabel={item.title}
      >
        {body}
      </Pressable>
    );
  }

  return <View style={styles.card}>{body}</View>;
};

export default FeaturedVideoCard;
