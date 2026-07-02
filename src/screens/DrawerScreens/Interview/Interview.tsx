import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Image,
  ListRenderItem,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { useDispatch } from "react-redux";
import { Colors } from "../../../Theme/colors";
import {
  photosNewsVideosApi,
  useGetCmsVideosPageQuery,
} from "../../../redux/photosNewsVideos/photosNewsVideosApi";
import type { AppDispatch } from "../../../redux/store/store";
import {
  cmsVideoToInterviewItem,
  type InterviewListItem,
} from "../../../utils/cmsVideoMappers";
import type { VideoDetailParams } from "../Videos/VideoDetailScreen";
import { INTERVIEWS_CMS_CATEGORY } from "../Videos/videoCategories";
import { INTERVIEW_PAGE } from "./InterviewDummy";

const H_PAD = 16;
const HERO_H = 176;
const PAGE_SIZE = 9;
const screenW = Dimensions.get("window").width;
const cardInnerW = screenW - H_PAD * 2;

const QUERY_PAGE_1 = {
  page: 1 as const,
  limit: PAGE_SIZE,
  category: INTERVIEWS_CMS_CATEGORY,
};

const InterviewCard = React.memo(function InterviewCard({
  item,
  onPress,
}: {
  item: InterviewListItem;
  onPress?: () => void;
}) {
  const gid = `hero-${item.id}`;
  const inner = (
    <View style={styles.card}>
      <View style={styles.hero}>
        <Svg
          width={cardInnerW}
          height={HERO_H}
          style={StyleSheet.absoluteFill}
        >
          <Defs>
            <LinearGradient id={gid} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#1d4ed8" />
              <Stop offset="55%" stopColor="#1e3a8a" />
              <Stop offset="100%" stopColor="#0c4a6e" />
            </LinearGradient>
          </Defs>
          <Rect
            width={cardInnerW}
            height={HERO_H}
            fill={`url(#${gid})`}
          />
        </Svg>
        <View style={styles.heroAccentTL} />
        <View style={styles.heroAccentBR} />
        <View style={styles.heroRow}>
          <View style={styles.playerImageWrap}>
            {item.imageUri.trim() ? (
              <Image
                source={{ uri: item.imageUri }}
                style={styles.playerImage}
                resizeMode="cover"
              />
            ) : (
              <View style={[styles.playerImage, styles.imagePlaceholder]} />
            )}
          </View>
          <View style={styles.heroTextCol}>
            <Text style={styles.exclusiveLabel}>EXCLUSIVE INTERVIEW</Text>
            <View style={styles.nameBadge}>
              <Text style={styles.nameBadgeText}>With {item.playerName}</Text>
            </View>
          </View>
        </View>
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.headline}>{item.headline}</Text>
        <Text style={styles.desc}>{item.description}</Text>
      </View>
    </View>
  );
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [pressed && styles.cardPressed]}
      >
        {inner}
      </Pressable>
    );
  }
  return inner;
});


const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.screenMuted,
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
    paddingBottom: 28,
    flexGrow: 1,
  },
  headerBlock: {
    paddingHorizontal: H_PAD,
    paddingTop: 8,
    paddingBottom: 16,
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
  },
  cardOuter: {
    paddingHorizontal: H_PAD,
    marginBottom: 16,
  },
  cardPressed: {
    opacity: 0.92,
  },
  card: {
    backgroundColor: Colors.background,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  hero: {
    height: HERO_H,
    position: "relative",
    overflow: "hidden",
  },
  heroAccentTL: {
    position: "absolute",
    top: -24,
    left: -40,
    width: 120,
    height: 72,
    backgroundColor: "rgba(147, 197, 253, 0.22)",
    transform: [{ rotate: "-35deg" }],
  },
  heroAccentBR: {
    position: "absolute",
    bottom: -28,
    right: -36,
    width: 140,
    height: 80,
    backgroundColor: "rgba(56, 189, 248, 0.18)",
    transform: [{ rotate: "-28deg" }],
  },
  heroRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "stretch",
  },
  playerImageWrap: {
    width: cardInnerW * 0.46,
    height: HERO_H,
  },
  playerImage: {
    width: "100%",
    height: "100%",
  },
  imagePlaceholder: {
    backgroundColor: "#cbd5e1",
  },
  heroTextCol: {
    flex: 1,
    justifyContent: "center",
    paddingRight: 12,
    paddingLeft: 4,
    paddingVertical: 12,
  },
  exclusiveLabel: {
    fontSize: 13,
    fontWeight: "800",
    color: "#FBBF24",
    letterSpacing: 0.6,
    marginBottom: 10,
    textShadowColor: "rgba(0,0,0,0.35)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  nameBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#ffffff",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    maxWidth: "100%",
  },
  nameBadgeText: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.primary,
  },
  cardBody: {
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  headline: {
    fontSize: 17,
    fontWeight: "700",
    color: Colors.text,
    marginBottom: 8,
    lineHeight: 24,
  },
  desc: {
    fontSize: 14,
    lineHeight: 21,
    color: Colors.textMuted,
  },
});
const Interview = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigation =
    useNavigation<NativeStackNavigationProp<VideoDetailParams>>();
  const [page, setPage] = useState(1);
  const [list, setList] = useState<InterviewListItem[]>([]);
  const [pullRefreshing, setPullRefreshing] = useState(false);

  const { data, isFetching, isError, isLoading, isUninitialized } =
    useGetCmsVideosPageQuery({
      page,
      limit: PAGE_SIZE,
      category: INTERVIEWS_CMS_CATEGORY,
    });
  useEffect(() => {
    if (data == null) {
      return;
    }
    if (!data?.videos?.length) {
      if (page === 1) {
        setList([]);
      }
      return;
    }
    const mapped = data.videos.map(cmsVideoToInterviewItem);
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

  /**
   * Pull-to-refresh must always load page 1. Calling refetch() right after setPage(1)
   * runs before React applies the new page, so RTK still refetched the old page — list went empty or stale.
   */
  const onRefresh = useCallback(async () => {
    setPullRefreshing(true);
    setPage(1);
    try {
      const result = await dispatch(
        photosNewsVideosApi.endpoints.getCmsVideosPage.initiate(QUERY_PAGE_1, {
          forceRefetch: true,
        }),
      ).unwrap();
      const mapped = (result.videos ?? []).map(cmsVideoToInterviewItem);
      setList(mapped);
    } catch {
      /* cache / hook still hold last good data */
    } finally {
      setPullRefreshing(false);
    }
  }, [dispatch]);

  const onEndReached = useCallback(() => {
    if (pullRefreshing || isFetching || !data) {
      return;
    }
    const totalPages = data.totalPages ?? 1;
    if (page >= totalPages) {
      return;
    }
    setPage((p) => p + 1);
  }, [pullRefreshing, isFetching, data, page]);

  const openDetail = useCallback(
    (id: string) => {
      navigation.navigate("VideoDetail", {
        videoId: id,
        category: INTERVIEWS_CMS_CATEGORY,
      });
    },
    [navigation],
  );

  const renderItem: ListRenderItem<InterviewListItem> = useCallback(
    ({ item }) => (
      <View style={styles.cardOuter}>
        <InterviewCard item={item} onPress={() => openDetail(item.id)} />
      </View>
    ),
    [openDetail],
  );

  const listHeader = useMemo(
    () => (
      <View style={styles.headerBlock}>
        <Text style={styles.pageTitle}>{INTERVIEW_PAGE.title}</Text>
        <Text style={styles.subtitle}>{INTERVIEW_PAGE.subtitle}</Text>
      </View>
    ),
    [],
  );

  const initialLoading =
    (isLoading || isUninitialized) && page === 1 && list.length === 0 && !data;

  const showFooterSpinner = isFetching && page > 1 && !pullRefreshing;

  return (
    <SafeAreaView style={styles.safe} edges={["bottom", "left", "right"]}>
      {initialLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : isError && list.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.errText}>Could not load interviews.</Text>
        </View>
      ) : (
        <FlatList
          data={list}
          keyExtractor={(row) => row.id}
          renderItem={renderItem}
          ListHeaderComponent={listHeader}
          ListFooterComponent={
            showFooterSpinner ? (
              <View style={styles.footerPad}>
                <ActivityIndicator color={Colors.primary} />
              </View>
            ) : null
          }
          ListEmptyComponent={
            !isFetching && !pullRefreshing ? (
              <Text style={styles.emptyText}>No interviews yet.</Text>
            ) : null
          }
          refreshControl={
            <RefreshControl
              refreshing={pullRefreshing}
              onRefresh={onRefresh}
              colors={[Colors.primary]}
              tintColor={Colors.primary}
            />
          }
          onEndReached={onEndReached}
          onEndReachedThreshold={0.35}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          initialNumToRender={6}
          maxToRenderPerBatch={8}
          windowSize={7}
          removeClippedSubviews
        />
      )}
    </SafeAreaView>
  );
};

export default Interview;
