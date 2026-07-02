import React, { useMemo } from "react";
import {
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { Colors } from "../../../Theme/colors";
import { INDIAN_VENUES, SERIES_TITLE, type Venue } from "./venuesData";

export type VenuesStackParams = {
  Venues: undefined;
  VenueDetail: { venueId: string };
};

const CARD_IMAGE_H = 200;

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 28,
    paddingTop: 0,
  },
  headerBlock: {
    marginBottom: 10,
    paddingTop: 0,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: Colors.text,
    letterSpacing: -0.3,
  },
  breadcrumb: {
    marginTop: 4,
    fontSize: 14,
    fontWeight: "700",
    color: Colors.featuredBadge,
    textDecorationLine: "underline",
  },
  cardOuter: {
    marginBottom: 16,
  },
  cardClip: {
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: Colors.border,
    minHeight: CARD_IMAGE_H,
  },
  cardImage: {
    width: "100%",
    height: CARD_IMAGE_H,
  },
  cardTextBlock: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 16,
  },
  stadiumName: {
    fontSize: 22,
    fontWeight: "800",
    color: Colors.white,
    textShadowColor: "rgba(0,0,0,0.45)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  stadiumLoc: {
    marginTop: 4,
    fontSize: 15,
    fontWeight: "500",
    color: "rgba(255,255,255,0.95)",
    textShadowColor: "rgba(0,0,0,0.35)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
});
const VenuesScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<VenuesStackParams>>();
  const { width } = useWindowDimensions();
  const cardW = width - 32;

  const renderCard = ({ item }: { item: Venue }) => (
    <Pressable
      style={styles.cardOuter}
      onPress={() =>
        navigation.navigate("VenueDetail", { venueId: item.id })
      }
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${item.location}`}
    >
      <View style={styles.cardClip}>
        <Image
          source={{ uri: item.imageUrl }}
          style={styles.cardImage}
          resizeMode="cover"
        />
        <Svg
          width={cardW}
          height={CARD_IMAGE_H}
          style={StyleSheet.absoluteFillObject}
          pointerEvents="none"
        >
          <Defs>
            <LinearGradient id={`vg-${item.id}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#000000" stopOpacity="0" />
              <Stop offset="0.45" stopColor="#000000" stopOpacity="0.25" />
              <Stop offset="1" stopColor="#000000" stopOpacity="0.72" />
            </LinearGradient>
          </Defs>
          <Rect
            width={cardW}
            height={CARD_IMAGE_H}
            fill={`url(#vg-${item.id})`}
          />
        </Svg>
        <View style={styles.cardTextBlock}>
          <Text style={styles.stadiumName} numberOfLines={2}>
            {item.name}
          </Text>
          <Text style={styles.stadiumLoc} numberOfLines={2}>
            {item.location}
          </Text>
        </View>
      </View>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safe} edges={["bottom", "left", "right"]}>
      <FlatList
        data={INDIAN_VENUES}
        keyExtractor={(item) => item.id}
        renderItem={renderCard}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <Text style={styles.pageTitle}>{SERIES_TITLE}</Text>
            <Text style={styles.breadcrumb}>Venues</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};


export default VenuesScreen;
