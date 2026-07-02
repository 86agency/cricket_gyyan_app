import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  ListRenderItem,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "../../../Theme/colors";
import type { VideoDetailParams } from "./VideoDetailScreen";
import { useGetCmsVideosPageQuery } from "../../../redux/photosNewsVideos/photosNewsVideosApi";
import { cmsVideoToGridVideo } from "../../../utils/cmsVideoMappers";
import VideoCategoryTabs from "./components/VideoCategoryTabs";
import FeaturedVideoCard, {
  type FeaturedVideo,
} from "./components/FeaturedVideoCard";
import VideoGridCard from "./components/VideoGridCard";
import type { GridVideo } from "./components/VideoGridCard";
import { VIDEO_TABS } from "./VideoDummy";
import { VIDEO_TAB_TO_CMS_CATEGORY } from "./videoCategories";

const H_PAD = 16;
const COL_GAP = 12;
const PAGE_SIZE = 10;

function gridVideoToFeatured(g: GridVideo): FeaturedVideo {
  return {
    id: g.id,
    title: g.title,
    duration: g.duration,
    thumbnail: g.thumbnail,
    badge: "FEATURED",
  };
}


const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  errText: {
    fontSize: 15,
    color: Colors.textMuted,
    textAlign: "center",
  },
  emptyText: {
    fontSize: 14,
    color: Colors.textMuted,
    textAlign: "center",
    paddingVertical: 24,
    paddingHorizontal: H_PAD,
  },
  footerPad: {
    paddingVertical: 20,
  },
  listContent: {
    paddingBottom: 24,
    flexGrow: 1,
  },
  headerBlock: {
    paddingHorizontal: H_PAD,
    paddingTop: 8,
    paddingBottom: 12,
  },
  featuredWrap: {
    paddingHorizontal: H_PAD,
    marginBottom: 4,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: Colors.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: Colors.textMuted,
    marginBottom: 16,
  },
  columnWrap: {
    paddingHorizontal: H_PAD,
    gap: COL_GAP,
    marginBottom: 12,
  },
  gridCell: {
    flex: 1,
    minWidth: 0,
  },
});
const VideosScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<VideoDetailParams>>();
  const [activeTabId, setActiveTabId] = useState(VIDEO_TABS[0]?.id ?? "other");
  const [page, setPage] = useState(1);
  const [list, setList] = useState<GridVideo[]>([]);
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);

  const categoryRaw = VIDEO_TAB_TO_CMS_CATEGORY[activeTabId] ?? activeTabId;
  const category = categoryRaw.trim() ? categoryRaw : undefined;

  const { data, isFetching, isError, refetch, isLoading } =
    useGetCmsVideosPageQuery({
      page,
      limit: PAGE_SIZE,
      ...(category ? { category } : {}),
    });

    console.log("data" , data);
 
  useEffect(() => {
    if (!data?.videos?.length) {
      if (page === 1) setList([]);
      return;
    }
    const mapped = data.videos.map(cmsVideoToGridVideo);
    if (page === 1) {
      setList(mapped);
      return;
    }
    setList((prev) => {
      const seen = new Set(prev.map((x) => x.id));
      const add = mapped.filter((x) => !seen.has(x.id));
      return [...prev, ...add];
    });
  }, [data, page]);

  const onRefresh = useCallback(async () => {
    setPage(1);
    await refetch();
  }, [refetch]);

  const onEndReached = useCallback(() => {
    if (isFetching || !data) return;
    const totalPages = data.totalPages ?? 1;
    if (page >= totalPages) return;
    setPage((p) => p + 1);
  }, [isFetching, data, page]);

  const onTabChange = useCallback((id: string) => {
    setActiveTabId(id);
    setPage(1);
    setList([]);
    setSelectedVideoId(null);
  }, []);

  const openVideo = useCallback(
    (id: string) => {
      setSelectedVideoId(id);
      navigation.navigate("VideoDetail", {
        videoId: id,
        category,
      });
    },
    [navigation, category],
  );

  const renderItem: ListRenderItem<GridVideo> = useCallback(
    ({ item }) => (
      <View style={styles.gridCell}>
        <VideoGridCard
          item={item}
          selected={selectedVideoId === item.id}
          onPress={() => openVideo(item.id)}
        />
      </View>
    ),
    [selectedVideoId, openVideo],
  );

  const featuredItem = list.length > 0 ? list[0] : null;
  const gridData = list.length > 1 ? list.slice(1) : [];

  const ListHeader = useMemo(
    () => (
      <View>
        <View style={styles.headerBlock}>
          <Text style={styles.pageTitle}>Videos</Text>
          <Text style={styles.subtitle}>
            Watch match highlights, epic moments, player interviews, and analysis
            from the world of cricket.
          </Text>
          <VideoCategoryTabs
            tabs={VIDEO_TABS}
            activeId={activeTabId}
            onChange={onTabChange}
          />
        </View>
        {featuredItem ? (
          <View style={styles.featuredWrap}>
            <FeaturedVideoCard
              item={gridVideoToFeatured(featuredItem)}
              onPress={() => openVideo(featuredItem.id)}
            />
          </View>
        ) : null}
      </View>
    ),
    [activeTabId, onTabChange, featuredItem, openVideo],
  );

  const initialLoading = isLoading && page === 1 && list.length === 0;

  const extraData = useMemo(
    () => ({ tab: activeTabId, n: list.length, sel: selectedVideoId }),
    [activeTabId, list.length, selectedVideoId],
  );

  return (
    <SafeAreaView style={styles.safe} edges={["bottom", "left", "right"]}>
      {initialLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : isError && list.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.errText}>Could not load videos.</Text>
        </View>
      ) : (
        <FlatList
          data={gridData}
          keyExtractor={(row) => row.id}
          renderItem={renderItem}
          numColumns={2}
          key={activeTabId}
          extraData={extraData}
          columnWrapperStyle={styles.columnWrap}
          ListHeaderComponent={ListHeader}
          ListFooterComponent={
            isFetching && page > 1 ? (
              <View style={styles.footerPad}>
                <ActivityIndicator color={Colors.primary} />
              </View>
            ) : null
          }
          ListEmptyComponent={
            !isFetching &&
            !isLoading &&
            list.length === 0 ? (
              <Text style={styles.emptyText}>
                No videos in this category.
              </Text>
            ) : null
          }
          refreshControl={
            <RefreshControl refreshing={isFetching && page === 1} onRefresh={onRefresh} />
          }
          onEndReached={onEndReached}
          onEndReachedThreshold={0.35}
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
        />
      )}
    </SafeAreaView>
  );
};

export default VideosScreen;
