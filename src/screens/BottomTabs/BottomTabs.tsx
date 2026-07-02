import React, { ReactNode } from "react";
import { StyleSheet } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { PlatformPressable } from "@react-navigation/elements";
import { SafeAreaView } from "react-native-safe-area-context";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import HomeScreen from "../BottomScreens/Home/Home";
import AppHeader from "../../Commoncomponent/AppHeader";
import Matches from "../BottomScreens/BottomTabTwo/Matches";
import News from "../DrawerScreens/News/News";
import { Colors } from "../../Theme/colors";
import BrowseSeries from "../DrawerScreens/BrowseSeries/BrowseSeries";

const Tab = createBottomTabNavigator();

/** Softer Android ripple — avoids harsh red/theme circle when pressing tabs. */
function TabBarButton(
  props: React.ComponentProps<typeof PlatformPressable>,
) {
  return (
    <PlatformPressable
      {...props}
      android_ripple={{
        color: "rgba(19, 52, 85, 0.14)",
        borderless: true,
      }}
    />
  );
}

const TabSafeArea = ({ children }: { children: ReactNode }) => {
  return (
    <SafeAreaView style={styles.safe} edges={["left", "right"]}>
      {children}
    </SafeAreaView>
  );
};

const bottomTabScreenOptions = {
  headerShown: true as const,
  header: () => <AppHeader />,
  /**
   * Lazy-mount tabs so startup stays light; first open of a tab pays a one-time cost.
   * Subsequent switches reuse the mounted screen (with freezeOnBlur).
   */
  lazy: true,
  /**
   * Freeze inactive tabs so hidden heavy screens do not re-render in background.
   */
  freezeOnBlur: true,
  /**
   * Disable tab transition animation for instant tab response on press.
   */
  animation: "none" as const,
  tabBarButton: (props: React.ComponentProps<typeof PlatformPressable>) => (
    <TabBarButton {...props} />
  ),
  tabBarActiveTintColor: "#0a2f5c",
  tabBarInactiveTintColor: "#94a3b8",
  tabBarLabelStyle: {
    fontSize: 12,
    fontWeight: "600" as const,
  },
  /**
   * Do not set `tabBarSafeAreaInsets.bottom` to 0 or cap `paddingBottom` on Android:
   * that lifts the bar into the system navigation zone and clips labels.
   * Let @react-navigation/bottom-tabs apply default bottom safe area.
   */
  tabBarStyle: {
    backgroundColor: Colors.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
};

const BottomTabs = () => {
  return (
    <Tab.Navigator
      detachInactiveScreens={false}
      screenLayout={({ children }) => <TabSafeArea>{children}</TabSafeArea>}
      screenOptions={{
        ...bottomTabScreenOptions,
        sceneStyle: {
          backgroundColor: Colors.screenMuted,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="home-variant" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Matches"
        component={Matches}
        options={{
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="baseball" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="News"
        component={News}
        options={{
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons
              name="newspaper-variant-outline"
              color={color}
              size={size}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Series"
        component={BrowseSeries}
        options={{
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="trophy-outline" color={color} size={size} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

export default BottomTabs;

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
});
