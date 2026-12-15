import React, { useEffect, useState } from "react";
import {
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  View,
  Text,
  Modal,
  Platform,
  Linking,
  ActivityIndicator,
} from "react-native";
import { DrawerActions, useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  CricketGyanBrandHeader,
  CricketGyanRainbowStrip,
  CRICKET_GYAN_BRAND_BG,
} from "./CricketGyanBrandHeader";
import { HeaderMarquee } from "./HeaderMarquee";
import DeviceInfo from "react-native-device-info";

const AppHeader = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { width: winW } = useWindowDimensions();
  const compact = winW < 360;

  const [updateModal, setUpdateModal] = useState(false);
  const [updateData, setUpdateData] = useState<any>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(true);

  const getAppMeta = () => {
    const version = DeviceInfo.getVersion();
    const buildNumber = DeviceInfo.getBuildNumber();
    const platform = Platform.OS;

    return { version, buildNumber, platform };
  };

  const compareVersions = (current: string, latest: string) => {
    const c = current.split(".").map(Number);
    const l = latest.split(".").map(Number);

    for (let i = 0; i < l.length; i++) {
      if ((c[i] || 0) < l[i]) return -1;
      if ((c[i] || 0) > l[i]) return 1;
    }
    return 0;
  };

  const getStoreUrl = () => {
    if (Platform.OS === "ios") {
      return "https://apps.apple.com/us/app/cricket-gyan-official/id6771049160";
    } else {
      return "https://play.google.com/store/apps/details?id=com.cricketgyan.agency86";
    }
  };

  const checkAppUpdate = async () => {
    try {
      const { version, platform } = getAppMeta();

      console.log("Current Version:", version);
      console.log("Platform:", platform);

      const url = `https://api-streaming.cricketgyan.com/app-versions/user?platform=${platform}&appName=CricketGyan`;

      const res = await fetch(url);
      const json = await res.json();

      console.log("Update API Response:", json);

      if (!json?.data?.version) {
        setCheckingUpdate(false);
        return;
      }

      const latestVersion = json.data.version;
      const result = compareVersions(version, latestVersion);

      if (result === -1) {
        setUpdateData(json.data);
        setUpdateModal(true);
      }
    } catch (error) {
      console.log("Update API Error:", error);
    } finally {
      setCheckingUpdate(false);
    }
  };

  useEffect(() => {
    checkAppUpdate();
  }, []);

  const openDrawer = () => {
    navigation.dispatch(DrawerActions.openDrawer());
  };

  return (
    <>
      <View
        style={[
          styles.wrapper,
          { paddingTop: insets.top, backgroundColor: CRICKET_GYAN_BRAND_BG },
        ]}
      >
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

          <View
            style={[styles.rightSpacer, compact && styles.rightSpacerCompact]}
          />
        </View>
        <HeaderMarquee />
        <CricketGyanRainbowStrip />
      </View>

      {/* Update Modal */}
      <Modal visible={updateModal} transparent animationType="slide">
        <View
          style={{
            flex: 1,
            justifyContent: "flex-end",
            backgroundColor: "rgba(0,0,0,0.5)",
          }}
        >
          <View
            style={{
              backgroundColor: "#0A0F2C",
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              padding: 20,
            }}
          >
            {/* CLOSE BUTTON */}
            {!updateData?.forceUpdate && (
              <TouchableOpacity
                onPress={() => setUpdateModal(false)}
                style={{
                  position: "absolute",
                  right: 15,
                  top: 15,
                  zIndex: 10,
                }}
              >
                <Text style={{ color: "#fff", fontSize: 18 }}>✕</Text>
              </TouchableOpacity>
            )}

            {/* TITLE */}
            <Text
              style={{
                color: "#fff",
                fontSize: 18,
                fontWeight: "700",
                marginBottom: 10,
              }}
            >
              Update Available 🚀
            </Text>

            {/* VERSION */}
            <Text style={{ color: "#94A3B8", marginBottom: 10 }}>
              Version {updateData?.version}
            </Text>

            {/* NOTES */}
            <Text style={{ color: "#94A3B8", marginBottom: 20 }}>
              {updateData?.releaseNotes}
            </Text>

            {/* UPDATE BUTTON */}
            <TouchableOpacity
              onPress={() => {
                const url = getStoreUrl();
                Linking.openURL(url);
              }}
              style={{
                backgroundColor: "#2563EB",
                padding: 14,
                borderRadius: 12,
                alignItems: "center",
              }}
            >
              <Text style={{ color: "#fff", fontWeight: "600" }}>
                Update Now
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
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