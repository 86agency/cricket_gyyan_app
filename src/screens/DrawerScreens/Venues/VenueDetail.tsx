import React, { useLayoutEffect, useMemo } from "react";
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { Colors } from "../../../Theme/colors";
import { getVenueById } from "./venuesData";

type Params = {
  VenueDetail: { venueId: string };
};

const HERO_H = 240;


const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.screenMuted,
  },
  scroll: {
    paddingBottom: 32,
  },
  heroWrap: {
    height: HERO_H,
    backgroundColor: Colors.border,
  },
  heroImage: {
    height: HERO_H,
  },
  heroTextOverlay: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 20,
  },
  heroTitle: {
    fontSize: 26,
    fontWeight: "900",
    color: Colors.white,
    lineHeight: 32,
    textShadowColor: "rgba(0,0,0,0.4)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
  heroSub: {
    marginTop: 6,
    fontSize: 16,
    fontWeight: "600",
    color: "rgba(255,255,255,0.95)",
  },
  body: {
    paddingHorizontal: 16,
    paddingTop: 18,
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 16,
  },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.white,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  metaChipText: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.text,
  },
  paragraph: {
    fontSize: 16,
    lineHeight: 26,
    color: "#334155",
    marginBottom: 14,
  },
  empty: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  emptyText: {
    fontSize: 16,
    color: Colors.textMuted,
  },
});
const VenueDetail = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<Params, "VenueDetail">>();
  const route = useRoute<RouteProp<Params, "VenueDetail">>();
  const { width } = useWindowDimensions();
  const venue = useMemo(
    () => getVenueById(route.params?.venueId ?? ""),
    [route.params?.venueId],
  );

  useLayoutEffect(() => {
    navigation.setOptions({
      title: venue?.name ?? "Venue",
    });
  }, [navigation, venue?.name]);

  if (!venue) {
    return (
      <SafeAreaView style={styles.safe} edges={["bottom", "left", "right"]}>
        <View style={styles.empty}>
          <Text style={styles.emptyText}>Venue not found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["bottom", "left", "right"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        <View style={styles.heroWrap}>
          <Image
            source={{ uri: venue.imageUrl }}
            style={[styles.heroImage, { width }]}
            resizeMode="cover"
          />
          <Svg
            width={width}
            height={HERO_H}
            style={StyleSheet.absoluteFillObject}
            pointerEvents="none"
          >
            <Defs>
              <LinearGradient id="venueHeroGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#000000" stopOpacity="0" />
                <Stop offset="0.55" stopColor="#000000" stopOpacity="0.15" />
                <Stop offset="1" stopColor="#000000" stopOpacity="0.55" />
              </LinearGradient>
            </Defs>
            <Rect width={width} height={HERO_H} fill="url(#venueHeroGrad)" />
          </Svg>
          <View style={styles.heroTextOverlay}>
            <Text style={styles.heroTitle} numberOfLines={3}>
              {venue.name}
            </Text>
            <Text style={styles.heroSub}>{venue.location}</Text>
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.metaRow}>
            <View style={styles.metaChip}>
              <MaterialCommunityIcons
                name="seat-outline"
                size={18}
                color={Colors.primary}
              />
              <Text style={styles.metaChipText}>
                Capacity ~{venue.capacity}
              </Text>
            </View>
            <View style={styles.metaChip}>
              <MaterialCommunityIcons
                name="calendar-outline"
                size={18}
                color={Colors.primary}
              />
              <Text style={styles.metaChipText}>Est. {venue.established}</Text>
            </View>
          </View>

          {venue.paragraphs.map((p, i) => (
            <Text key={i} style={styles.paragraph}>
              {p}
            </Text>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default VenueDetail;
