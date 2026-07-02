import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { Colors } from "../../../../Theme/colors";
import { formatDuration } from "../../../../utils/formatVideoDuration";

export type EpicItem = {
  id: string;
  title: string;
  duration: string;
  thumbnail: string;
};

type Props = {
  item: EpicItem;
  onPress?: () => void;
};


const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 14,
    overflow: "hidden",
    minHeight: 220,
    backgroundColor: Colors.border,
  },
  image: {
    ...StyleSheet.absoluteFillObject,
  },
  playWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  playOuter: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.playIconBg,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Colors.black,
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  bottom: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: 12,
    backgroundColor: Colors.overlay,
  },
  title: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 19,
  },
  duration: {
    color: Colors.white,
    fontSize: 12,
    marginTop: 4,
    opacity: 0.9,
  },
});
const EpicMomentCard = ({ item, onPress }: Props) => {
  return (
    <Pressable style={styles.card} onPress={onPress}>
      <Image source={{ uri: item.thumbnail }} style={styles.image} resizeMode="cover" />
      <View style={styles.playWrap}>
        <View style={styles.playOuter}>
          <MaterialCommunityIcons name="play" size={32} color={Colors.accent} />
        </View>
      </View>
      <View style={styles.bottom}>
        <Text style={styles.title} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={styles.duration}>{formatDuration(item.duration)}</Text>
      </View>
    </Pressable>
  );
};

export default EpicMomentCard;
