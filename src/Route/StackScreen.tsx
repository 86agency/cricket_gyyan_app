import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import BottomTabs from "../screens/BottomTabs/BottomTabs";
import VideosScreen from "../screens/DrawerScreens/Videos/VideosScreen";
import VideoDetailScreen from "../screens/DrawerScreens/Videos/VideoDetailScreen";
import Ranking from "../screens/DrawerScreens/Ranking/Ranking";
import Gallery from "../screens/DrawerScreens/Gallery/Gallery";
import GalleryDetail from "../screens/DrawerScreens/Gallery/GalleryDetail";
import News from "../screens/DrawerScreens/News/News";
import Newsdetail from "../screens/DrawerScreens/News/components/Newsdetail";
import Interview from "../screens/DrawerScreens/Interview/Interview";
import LiveMatchDetails from "../screens/BottomScreens/Home/LiveMatchDetails/LiveMatchDetails";
import { Colors } from "../Theme/colors";
import BrowsePlayer from "../screens/DrawerScreens/BrowsePlayer/BrowsePlayer";
import BrowsePlayerDetail from "../screens/DrawerScreens/BrowsePlayer/BrowsePlayerDetail";
import BrowseTeam from "../screens/DrawerScreens/BrowseTeam/BrowseTeam";
import BrowseTeamDetail from "../screens/DrawerScreens/BrowseTeam/BrowseTeamDetail";
import BrowseSeries from "../screens/DrawerScreens/BrowseSeries/BrowseSeries";
import BrowseSeriesDetail from "../screens/DrawerScreens/BrowseSeries/BrowseSeriesDetail";
import VenuesScreen from "../screens/DrawerScreens/Venues/VenuesScreen";
import VenueDetail from "../screens/DrawerScreens/Venues/VenueDetail";
import MatchSchedule from "../screens/DrawerScreens/MatchSchedule/MatchSchedule";
import FeedbackScreen from "../screens/DrawerScreens/Feedback/FeedbackScreen";

const Stack = createNativeStackNavigator();

const HEADER_BG = Colors.primary;

/**
 * iOS: only the back chevron (no “Home” / route name). `minimal` = icon only.
 * See https://reactnavigation.org/docs/native-stack-navigator#headerbackbuttondisplaymode
 */
const stackHeaderScreenOptions = {
  headerBackTitle: "",
  headerBackTitleVisible: false,
  headerBackButtonDisplayMode: "minimal" as const,
  headerStyle: { backgroundColor: HEADER_BG },
  headerTintColor: "#ffffff" as const,
  headerTitleStyle: { fontWeight: "600" as const },
};

const StackScreen = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen
        name="BottomTabs"
        component={BottomTabs}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="Videos"
        component={VideosScreen}
        options={{
          headerShown: true,
          title: "Videos",
          ...stackHeaderScreenOptions,
        }}
      />
      <Stack.Screen
        name="VideoDetail"
        component={VideoDetailScreen}
        options={{
          headerShown: true,
          title: "Video",
          ...stackHeaderScreenOptions,
        }}
      />
      <Stack.Screen
        name="Ranking"
        component={Ranking}
        options={{
          headerShown: true,
          title: "Rankings",
          ...stackHeaderScreenOptions,
        }}
      />
      <Stack.Screen
        name="Gallery"
        component={Gallery}
        options={{
          headerShown: true,
          title: "Gallery",
          ...stackHeaderScreenOptions,
        }}
      />
      <Stack.Screen
        name="GalleryDetail"
        component={GalleryDetail}
        options={{
          headerShown: true,
          title: "Photo",
          ...stackHeaderScreenOptions,
        }}
      />
      <Stack.Screen
        name="News"
        component={News}
        options={{
          headerShown: true,
          title: "News",
          ...stackHeaderScreenOptions,
        }}
      />
      <Stack.Screen
        name="NewsDetail"
        component={Newsdetail}
        options={{
          headerShown: true,
          title: "News",
          ...stackHeaderScreenOptions,
        }}
      />
      <Stack.Screen
        name="Interview"
        component={Interview}
        options={{
          headerShown: true,
          title: "Interviews",
          ...stackHeaderScreenOptions,
        }}
      />
      <Stack.Screen
        name="LiveMatchDetails"
        component={LiveMatchDetails}
        options={{
          headerShown: true,
          title: "Match Centre",
          ...stackHeaderScreenOptions,
        }}
      />
      <Stack.Screen
        name="BrowsePlayer"
        component={BrowsePlayer}
        options={{
          headerShown: true,
          title: "Browse Players",
          ...stackHeaderScreenOptions,
        }}
      />
      <Stack.Screen
        name="BrowsePlayerDetail"
        component={BrowsePlayerDetail}
        options={{
          headerShown: true,
          title: "Player Detail",
          ...stackHeaderScreenOptions,
        }}
      />
      <Stack.Screen
        name="BrowseTeam"
        component={BrowseTeam}
        options={{
          headerShown: true,
          title: "Browse Teams",
          ...stackHeaderScreenOptions,
        }}
      />
      <Stack.Screen
        name="BrowseTeamDetail"
        component={BrowseTeamDetail}
        options={{
          headerShown: true,
          title: "Team",
          ...stackHeaderScreenOptions,
        }}
      />
      <Stack.Screen
        name="BrowseSeries"
        component={BrowseSeries}
        options={{
          headerShown: true,
          title: "Series",
          ...stackHeaderScreenOptions,
        }}
      />
      <Stack.Screen
        name="BrowseSeriesDetail"
        component={BrowseSeriesDetail}
        options={{
          headerShown: true,
          title: "Series Detail",
          ...stackHeaderScreenOptions,
        }}
      />
      <Stack.Screen
        name="Venues"
        component={VenuesScreen}
        options={{
          headerShown: true,
          title: "Venues",
          ...stackHeaderScreenOptions,
        }}
      />
      <Stack.Screen
        name="VenueDetail"
        component={VenueDetail}
        options={{
          headerShown: true,
          title: "Venue",
          ...stackHeaderScreenOptions,
        }}
      />
      <Stack.Screen
        name="MatchSchedule"
        component={MatchSchedule}
        options={{
          headerShown: true,
          title: "Schedule",
          ...stackHeaderScreenOptions,
        }}
      />
      <Stack.Screen
        name="FeedbackScreen"
        component={FeedbackScreen}
        options={{
          headerShown: true,
          title: "Feedback",
          ...stackHeaderScreenOptions,
        }}
      />
    </Stack.Navigator>
  );
};

export default StackScreen;
