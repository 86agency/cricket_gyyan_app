import React, { useMemo } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Colors } from "../../../../Theme/colors";
import type { FeaturedNews } from "../../../DrawerScreens/News/components/FeaturedNewsCard";

type Props = {
  item: FeaturedNews | null;
  isLoading?: boolean;
  onPress?: () => void;
};


const styles = StyleSheet.create({
  wrap: {
    marginBottom: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.homeSectionHeading,
    marginBottom: 12,
  },
  pressable: {
    borderRadius: 12,
  },
  pressed: {
    opacity: 0.92,
  },
  loadingCard: {
    minHeight: 120,
    borderRadius: 12,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  image: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: 12,
    backgroundColor: Colors.border,
    marginBottom: 10,
  },
  imagePh: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  headline: {
    fontSize: 17,
    fontWeight: "800",
    color: Colors.homeSectionHeading,
    lineHeight: 24,
    marginBottom: 8,
  },
  excerpt: {
    fontSize: 14,
    lineHeight: 20,
    color: "rgba(226, 232, 240, 0.88)",
  },
});
const Ipl2026Section = ({ item, isLoading, onPress }: Props) => {
  if (isLoading && !item) {
    return (
      <View style={styles.wrap}>
        <Text style={styles.title}>Top Stories</Text>
        <View style={styles.loadingCard}>
          <ActivityIndicator size="small" color={Colors.primary} />
        </View>
      </View>
    );
  }

  if (!item) {
    return null;
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Top Stories</Text>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        style={({ pressed }) => [
          styles.pressable,
          pressed && onPress && styles.pressed,
        ]}
        accessibilityRole={onPress ? "button" : undefined}
      >
        {item.imageUri ? (
          <Image
            source={{ uri: item?.imageUri }}
            style={styles.image}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.image, styles.imagePh]} />
        )}
        <Text style={styles.headline}>{item?.title}</Text>
        {item?.excerpt ? (
          <Text style={styles.excerpt} numberOfLines={4}>
            {item?.excerpt}
          </Text>
        ) : null}
      </Pressable>
    </View>
  );
};

export default Ipl2026Section;
