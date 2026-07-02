import React, { useId } from "react";
import {
  Image,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type ViewStyle,
} from "react-native";
import Svg, {
  Defs,
  LinearGradient,
  Rect,
  Stop,
  Text as SvgText,
} from "react-native-svg";

const BRAND_BG = "#071426";
const LOGO = require("../assets/Images/logo.webp");

export function CricketGyanRainbowStrip() {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const gradId = `brandStripGrad${uid}`;

  return (
    <View style={styles.rainbowRow}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#ef4444" />
            <Stop offset="0.5" stopColor="#facc15" />
            <Stop offset="1" stopColor="#22d3ee" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradId})`} />
      </Svg>
    </View>
  );
}

function GyanGradientWord({
  fontSize,
  height,
}: {
  fontSize: number;
  height: number;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const gradId = `gyanGrad${uid}`;

  const width = Math.round(fontSize * 2.9);
  const baseline = Math.round(height * 0.78);

  return (
    <Svg width={width} height={height}>
      <Defs>
        {/* GREEN GRADIENT */}
        <LinearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#22c55e" />
          <Stop offset="0.5" stopColor="#4ade80" />
          <Stop offset="1" stopColor="#86efac" />
        </LinearGradient>
      </Defs>

      <SvgText
        x="0"
        y={baseline}
        fontSize={fontSize}
        fontWeight="800"
        fill={`url(#${gradId})`}
        letterSpacing={0.4}
      >
        GYAN
      </SvgText>
    </Svg>
  );
}

export type CricketGyanBrandHeaderSize = "drawer" | "app";

type Props = {
  size?: CricketGyanBrandHeaderSize;
  style?: ViewStyle;

  /**
   * true => only top row
   * false => top row + rainbow strip
   */
  inline?: boolean;

  /**
   * app header => only logo
   */
  logoOnly?: boolean;

  rightSlot?: React.ReactNode;
};

export function CricketGyanBrandHeader({
  size = "drawer",
  style,
  inline,
  logoOnly,
  rightSlot,
}: Props) {
  const { width } = useWindowDimensions();

  const isApp = size === "app";
  const compact = width < 360;

  const logoSize = isApp
    ? compact
      ? 54
      : 64
    : compact
    ? 40
    : 44;

  const cricketFont = isApp ? 14 : compact ? 16 : 18;

  const gyanFont = isApp ? 16 : compact ? 19 : 21;

  const gyanHeight = isApp ? 22 : 28;

  return (
    <View style={[styles.block, style]}>
      <View
        style={[
          styles.row,
          {
            paddingHorizontal: isApp ? 4 : 12,
            paddingVertical: isApp ? 2 : 10,
          },
        ]}
      >
        {/* LOGO */}
        <Image
          source={LOGO}
          resizeMode="contain"
          style={{
            width: logoSize,
            height: logoSize,
          }}
        />

        {/* TEXT ONLY FOR DRAWER */}
        {!logoOnly && (
          <View style={styles.wordmark}>
            <Text
              style={[
                styles.cricketText,
                {
                  fontSize: cricketFont,
                },
              ]}
            >
              Cricket
            </Text>

            <GyanGradientWord
              fontSize={gyanFont}
              height={gyanHeight}
            />
          </View>
        )}

        {rightSlot ? (
          <View style={styles.rightSlot}>{rightSlot}</View>
        ) : null}
      </View>

      {!inline ? <CricketGyanRainbowStrip /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    backgroundColor: BRAND_BG,
    overflow: "hidden",
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
  },

  wordmark: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: 8,
    flex: 1,
  },

  cricketText: {
    color: "#ffffff",
    fontWeight: "700",
    marginRight: 4,
    letterSpacing: 0.2,
  },

  rightSlot: {
    marginLeft: "auto",
    justifyContent: "center",
    alignItems: "center",
  },

  rainbowRow: {
    width: "100%",
    height: 2,
  },
});

export const CRICKET_GYAN_BRAND_BG = BRAND_BG;