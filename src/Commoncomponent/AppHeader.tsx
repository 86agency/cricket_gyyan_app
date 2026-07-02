import React from "react";
import {
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { DrawerActions, useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  CricketGyanBrandHeader,
  CricketGyanRainbowStrip,
  CRICKET_GYAN_BRAND_BG,
} from "./CricketGyanBrandHeader";
import { HeaderMarquee } from "./HeaderMarquee";

const AppHeader = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { width: winW } = useWindowDimensions();
  const compact = winW < 360;

  const openDrawer = () => {
    navigation.dispatch(DrawerActions.openDrawer());
  };

  return (
    <View style={[styles.wrapper, { paddingTop: insets.top, backgroundColor: CRICKET_GYAN_BRAND_BG }]}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="light-content"
      />

      <View style={styles.headerRow}>
        <TouchableOpacity
          onPress={openDrawer}
          style={[styles.menuButton, compact && styles.menuButtonCompact]}
          activeOpacity={0.8}
        >
          <View style={styles.menuLine} />
          <View style={styles.menuLine} />
          <View style={styles.menuLine} />
        </TouchableOpacity>

        <View style={styles.brandCenter}>
          <CricketGyanBrandHeader
            size="app"
            inline
            logoOnly
            style={{ backgroundColor: "transparent" }}
          />
        </View>

        <View style={[styles.rightSpacer, compact && styles.rightSpacerCompact]} />
      </View>
      <HeaderMarquee />
      <CricketGyanRainbowStrip />
    </View>
  );
};

export default AppHeader;
const styles = StyleSheet.create({
  wrapper: {
    overflow: "hidden",
  },
  headerRow: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  menuButton: {
    width: 36,
    height: 36,
    justifyContent: "center",
    gap: 5,
  },
  menuButtonCompact: {
    width: 32,
    height: 32,
  },
  menuLine: {
    width: 24,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: "#ffffff",
  },
  brandCenter: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 0,
    paddingHorizontal: 4,
  },
  rightSpacer: {
    width: 36,
    height: 36,
  },
  rightSpacerCompact: {
    width: 32,
    height: 32,
  },
});
