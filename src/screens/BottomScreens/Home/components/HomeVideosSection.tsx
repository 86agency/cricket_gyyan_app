import React, { useCallback, useMemo } from "react";
import type { ListRenderItem } from "react-native";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Colors } from "../../../../Theme/colors";
import HomeVideoCard, {
  HOME_VIDEO_CARD_ITEM_LENGTH,
  type HomeVideoItem,
} from "./HomeVideoCard";
import { useGetCmsVideosPageQuery } from "../../../../redux/photosNewsVideos/photosNewsVideosApi";
import { cmsVideoToGridVideo } from "../../../../utils/cmsVideoMappers";
import { formatDuration } from "../../../../utils/formatVideoDuration";
import type { GridVideo } from "../../../DrawerScreens/Videos/components/VideoGridCard";
import type { VideoDetailParams } from "../../../DrawerScreens/Videos/VideoDetailScreen";

/** Home: one row of mixed CMS videos (no category tab filter). */
const PAGE_SIZE = 24;

function gridVideoToHomeItem(g: GridVideo): HomeVideoItem {
  const durLabel = formatDuration(g.duration);
  const hint = (g.subtitleHint ?? "").trim();
  const meta = [durLabel !== "—" ? durLabel : null, g.timeAgo].filter(Boolean).join(" · ");
  const subtitle =
    hint && meta ? `${meta} · ${hint}` : hint || meta || "Video";
  const cat = (g.tournament ?? "Video").trim() || "Video";
  return {
    id: g.id,
    title: g.title,
    subtitle,
    category: cat.toUpperCase(),
    thumbUri: g.thumbnail,
  };
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: Colors.primary,
    marginHorizontal: -16,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 20,
    marginBottom: 8,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 14,
  },
  sectionTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: "800",
    color: Colors.white,
  },
  allVideosRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingVertical: 4,
    paddingLeft: 8,
  },
  allVideosText: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.newsTagMatch,
  },
  allVideosChevron: {
    fontSize: 15,
    fontWeight: "700",
    color: Colors.newsTagMatch,
    marginTop: -1,
  },
  videoList: {
    paddingRight: 8,
  },
  loaderRow: {
    minHeight: 200,
    justifyContent: "center",
    alignItems: "center",
  },
  footerLoader: {
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  errText: {
    fontSize: 14,
    color: "rgba(255,255,255,0.85)",
    paddingVertical: 16,
  },
  emptyText: {
    fontSize: 14,
    color: "rgba(255,255,255,0.75)",
    paddingVertical: 16,
  },
});

const HomeVideosSection = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<VideoDetailParams>>();

  const { data, isFetching, isError, isLoading } = useGetCmsVideosPageQuery({
    page: 1,
    limit: PAGE_SIZE,
  });

  const videos: HomeVideoItem[] = useMemo(() => {
    const list = data?.videos ?? [];
    return list.map((v) => gridVideoToHomeItem(cmsVideoToGridVideo(v)));
  }, [data?.videos]);

  const openVideo = useCallback(
    (videoId: string) => {
      navigation.navigate("VideoDetail", { videoId });
    },
    [navigation],
  );

  const openAllVideos = useCallback(() => {
    navigation.navigate("Videos");
  }, [navigation]);

  const keyExtractor = useCallback((item: HomeVideoItem) => item.id, []);

  const getItemLayout = useCallback(
    (_data: ArrayLike<HomeVideoItem> | null | undefined, index: number) => ({
      length: HOME_VIDEO_CARD_ITEM_LENGTH,
      offset: HOME_VIDEO_CARD_ITEM_LENGTH * index,
      index,
    }),
    [],
  );

  const renderItem = useCallback<ListRenderItem<HomeVideoItem>>(
    ({ item }) => <HomeVideoCard item={item} onPress={openVideo} />,
    [openVideo],
  );

  const listFooter = useMemo(
    () =>
      isFetching ? (
        <View style={styles.footerLoader}>
          <ActivityIndicator color={Colors.white} />
        </View>
      ) : null,
    [isFetching],
  );

  const initialLoading = isLoading && videos.length === 0;

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Watch & Rewind</Text>
        <Pressable
          onPress={openAllVideos}
          style={({ pressed }) => [styles.allVideosRow, pressed && { opacity: 0.75 }]}
          accessibilityRole="button"
          accessibilityLabel="All videos"
        >
          <Text style={styles.allVideosText}>All video</Text>
          <Text style={styles.allVideosChevron}>›</Text>
        </Pressable>
      </View>

      {initialLoading ? (
        <View style={styles.loaderRow}>
          <ActivityIndicator color={Colors.white} />
        </View>
      ) : isError && videos.length === 0 ? (
        <Text style={styles.errText}>Could not load videos.</Text>
      ) : videos.length === 0 ? (
        <Text style={styles.emptyText}>No videos yet.</Text>
      ) : (
        <FlatList
          horizontal
          data={videos}
          keyExtractor={keyExtractor}
          getItemLayout={getItemLayout}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.videoList}
          renderItem={renderItem}
          initialNumToRender={6}
          maxToRenderPerBatch={6}
          windowSize={5}
          updateCellsBatchingPeriod={50}
          removeClippedSubviews={true}
          ListFooterComponent={listFooter}
        />
      )}
    </View>
  );
};

export default HomeVideosSection;
