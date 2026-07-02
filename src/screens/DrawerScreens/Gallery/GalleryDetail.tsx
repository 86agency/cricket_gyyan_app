import React, { useMemo } from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { RouteProp, useRoute } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "../../../Theme/colors";

export type GalleryPhotoDetail = {
  _id: string;
  caption?: string;
  image_url?: string;
  category?: string;
};

type Params = {
  GalleryDetail: { photo: GalleryPhotoDetail };
};


const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  caption: {
    fontSize: 17,
    fontWeight: "700",
    color: Colors.text,
    lineHeight: 24,
    marginBottom: 16,
  },
  imageWrap: {
    width: "100%",
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: Colors.chipInactiveBg,
  },
  image: {
    width: "100%",
    aspectRatio: 4 / 3,
  },
});
const GalleryDetail = () => {
  const route = useRoute<RouteProp<Params, "GalleryDetail">>();
  const { photo } = route.params;

  return (
    <SafeAreaView style={styles.safe} edges={["bottom", "left", "right"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.caption}>{photo.caption ?? ""}</Text>
        {photo.image_url ? (
          <View style={styles.imageWrap}>
            <Image
              source={{ uri: photo.image_url }}
              style={styles.image}
              resizeMode="contain"
            />
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
};

export default GalleryDetail;
