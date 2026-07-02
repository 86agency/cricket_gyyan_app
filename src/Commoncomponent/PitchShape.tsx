import React, { useEffect } from "react";
import { View, StyleSheet, Dimensions } from "react-native";
import Svg, { Polygon } from "react-native-svg";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

const { width: screenWidth } = Dimensions.get("window");

/** Narrower than full card — centered pitch strip */
const PITCH_WIDTH = Math.min(screenWidth * 0.52, 220);
const PITCH_HEIGHT = 5;

const SHIMMER_W = 22;

const PitchShape = () => {
  const sweep = useSharedValue(0);

  useEffect(() => {
    sweep.value = withRepeat(
      withTiming(1, {
        duration: 2200,
        easing: Easing.inOut(Easing.quad),
      }),
      -1,
      true,
    );
  }, [sweep]);

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: interpolate(
          sweep.value,
          [0, 1],
          [-SHIMMER_W, PITCH_WIDTH + SHIMMER_W],
        ),
      },
    ],
  }));

  return (
    <View style={styles.container}>
      <View style={styles.pitchClip}>
        <Svg height={PITCH_HEIGHT} width={PITCH_WIDTH}>
          <Polygon
            points={`
              ${0.12 * PITCH_WIDTH},${PITCH_HEIGHT}
              0,0
              ${PITCH_WIDTH},0
              ${0.88 * PITCH_WIDTH},${PITCH_HEIGHT}
            `}
            fill="#2e7d32"
          />
        </Svg>
        <Animated.View
          pointerEvents="none"
          style={[styles.shimmer, shimmerStyle]}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 12,
    left: 0,
    right: 0,
    alignItems: "flex-end",
  },
  pitchClip: {
    width: PITCH_WIDTH,
    height: PITCH_HEIGHT,
    overflow: "hidden",
    borderRadius: 1,
  },
  shimmer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: SHIMMER_W,
    marginLeft: 0,
    backgroundColor: "rgba(255,255,255,0.38)",
    borderRadius: 2,
  },
});

export default PitchShape;
