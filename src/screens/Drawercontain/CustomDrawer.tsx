import React from "react";
import {
  Alert,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
} from "react-native";
import {
  DrawerContentScrollView,
} from "@react-navigation/drawer";
import { SafeAreaView } from "react-native-safe-area-context";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { CricketGyanBrandHeader } from "../../Commoncomponent/CricketGyanBrandHeader";
import { Colors } from "../../Theme/colors";

const CustomDrawer = (props: any) => {
  const navigateToVideos = () => {
    props.navigation.navigate("Stack", { screen: "Videos" });
    props.navigation.closeDrawer();
  };

  const navigateToRanking = () => {
    props.navigation.navigate("Stack", { screen: "Ranking" });
    props.navigation.closeDrawer();
  };

  const navigateToGallery = () => {
    props.navigation.navigate("Stack", { screen: "Gallery" });
    props.navigation.closeDrawer();
  };

  const navigateToNews = () => {
    props.navigation.navigate("Stack", { screen: "News" });
    props.navigation.closeDrawer();
  };

      const navigateToInterview = () => {
        props.navigation.navigate("Stack", { screen: "Interview" });
        props.navigation.closeDrawer();
      };
      const navigateToFeedbackScreen = () => {
        props.navigation.navigate("Stack", { screen: "FeedbackScreen" });
        props.navigation.closeDrawer();
      };

      const navigateToBrowsePlayer = () => {
        props.navigation.navigate("Stack", { screen: "BrowsePlayer" });
        props.navigation.closeDrawer();
      };

  const navigateToBrowseTeam = () => {
    props.navigation.navigate("Stack", { screen: "BrowseTeam" });
    props.navigation.closeDrawer();
  };

  const navigateToMatchSchedule = () => {
    props.navigation.navigate("Stack", { screen: "MatchSchedule" });
    props.navigation.closeDrawer();
  };

  const openLink = async (url: string) => {
   
    setTimeout(async () => {
      try {
        await Linking.openURL(url);
      } catch {
        Alert.alert("Error", "Cannot open link");
      } finally {
        props.navigation.closeDrawer();
      }
    }, 300);
  };

  return (
    <SafeAreaView
      style={styles.container}
      edges={["top", "bottom", "left", "right"]}
    >
      <CricketGyanBrandHeader
        size="drawer"
        rightSlot={
          <TouchableOpacity
            onPress={() => props.navigation.closeDrawer()}
            style={styles.closeButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <MaterialCommunityIcons name="close" size={24} color="#fff" />
          </TouchableOpacity>
        }
      />

      <View style={styles.body}>
        <DrawerContentScrollView
          {...props}
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
        >
        <View style={styles.section}>
          {/* <DrawerRow
            iconName="trophy-outline"
            label="Browse Series"
            onPress={navigateToBrowseSeries}
          /> */}
          <DrawerRow
            iconName="account-group-outline"
            label="Browse Team"
            onPress={navigateToBrowseTeam}
          />
          <DrawerRow
            iconName="account-outline"
            label="Browse Player"
            onPress={() => navigateToBrowsePlayer()}
          />
          {/* <DrawerRow
            iconName="archive-outline"
            label="Archives"
            onPress={() => showComingSoon("Archives")}
          /> */}
          <DrawerRow
            iconName="calendar-month-outline"
            label="Schedule"
            onPress={navigateToMatchSchedule}
          />
          <DrawerRow
            iconName="image-outline"
            label="Gallery"
            onPress={navigateToGallery}
          />
        </View>

        {/* <View style={styles.divider} /> */}

        <View style={styles.section}>
          <DrawerRow
            iconName="chart-bar"
            label="ICC Rankings"
            onPress={navigateToRanking}
          />
          {/* <DrawerRow
            iconName="chart-bar"
            label="ICC Rankings - Women"
            onPress={() => showComingSoon("ICC Rankings - Women")}
          /> */}
          {/* <DrawerRow
            iconName="medal-outline"
            label="ICC World Championship"
            onPress={() => showComingSoon("ICC World Championship")}
          />
          <DrawerRow
            iconName="medal-outline"
            label="ICC World Cup Super League"
            onPress={() => showComingSoon("ICC World Cup Super League")}
          />
          <DrawerRow
            iconName="file-document-outline"
            label="Records"
            onPress={() => showComingSoon("Records")}
          /> */}
        </View>

        {/* <View style={styles.divider} /> */}

        <View style={styles.section}>
          {/* <DrawerRow
            iconName="map-marker-outline"
            label="Venues"
            onPress={navigateToVenues}
          /> */}
          <DrawerRow
            iconName="video-outline"
            label="Videos"
            onPress={navigateToVideos}
          />
          <DrawerRow
            iconName="newspaper-variant-outline"
            label="News"
            onPress={navigateToNews}
          />
          <DrawerRow
            iconName="microphone-variant"
            label="Interviews"
            onPress={navigateToInterview}
          />
          <DrawerRow
            iconName="message-text-outline"
            label="Feedback"
            onPress={navigateToFeedbackScreen}
          />
          <DrawerRow
            iconName="shield-lock-outline"
            label="Privacy & Policy"
            onPress={() => openLink("https://cricketgyan.com/privacy")}
          />
      
        </View>
        </DrawerContentScrollView>

        <View style={styles.footer}>
          <View style={styles.footerRow}>
            <TouchableOpacity
              style={styles.socialHit}
              onPress={() => openLink("https://www.facebook.com/p/%F0%9D%90%82%F0%9D%90%AB%F0%9D%90%A2%F0%9D%90%9C%F0%9D%90%A4%F0%9D%90%9E%F0%9D%90%AD-%F0%9D%90%86%F0%9D%90%B2%F0%9D%90%9A%F0%9D%90%A7-%F0%9D%90%8E%F0%9D%90%9F%F0%9D%90%9F%F0%9D%90%A2%F0%9D%90%9C%F0%9D%90%A2%F0%9D%90%9A%F0%9D%90%A5-61560170513120/")}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Facebook"
            >
              <View style={styles.socialCircle}>
                <MaterialCommunityIcons
                  name="facebook"
                  size={22}
                  color={Colors.text}
                />
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.socialHit}
              onPress={() => openLink("https://x.com/cricketgyann?lang=en")}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="X"
            >
              <View style={styles.socialCircle}>
                <MaterialCommunityIcons
                  name="twitter"
                  size={22}
                  color={Colors.text}
                />
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.socialHit}
              onPress={() => openLink("https://www.instagram.com/cricketgyanofficial/")}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Instagram"
            >
              <View style={styles.socialCircle}>
                <MaterialCommunityIcons
                  name="instagram"
                  size={22}
                  color={Colors.text}
                />
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.socialHit}
              onPress={() => openLink("https://www.youtube.com/channel/UCQlEhv9JSDhYrabPU0lCA6g")}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="YouTube"
            >
              <View style={styles.socialCircle}>
                <MaterialCommunityIcons
                  name="youtube"
                  size={22}
                  color={Colors.text}
                />
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default CustomDrawer;

const DrawerRow = ({
  iconName,
  label,
  onPress,
}: {
  iconName: string;
  label: string;
  onPress: () => void;
}) => {
  return (
    <TouchableOpacity onPress={onPress} style={styles.row} activeOpacity={0.8}>
      <MaterialCommunityIcons
        name={iconName}
        size={22}
        color="#fff"
        style={styles.rowIcon}
      />
      <Text style={styles.rowLabel}>{label}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primary,
  },
  closeButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingTop: 4,
    paddingBottom: 8,
  },
  section: {
    paddingHorizontal: 10,
  },
  divider: {
    height: 1,
    backgroundColor: "#e5e7eb",
    marginVertical: 10,
    marginHorizontal: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  rowIcon: {
    width: 32,
    marginRight: 10,
  },
  rowLabel: {
    fontSize: 16,
    color: "#fff",
    fontWeight: "500",
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.2)",
    paddingVertical: 16,
    paddingHorizontal: 16,
    paddingBottom: 20,
    backgroundColor: Colors.primary,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    alignSelf: "center",
  },
  socialHit: {
    borderRadius: 28,
  },
  socialCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
});