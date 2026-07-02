import React, { useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  ListRenderItem,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { BottomTabBarHeightContext } from "@react-navigation/bottom-tabs";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "../../../Theme/colors";
import { NEWS_TABS } from "./NewsDummy";
import { buildFeedFromCmsArticles } from "./cmsNewsMappers";
import NewsCategoryTabs from "./components/NewsCategoryTabs";
import FeaturedNewsCard from "./components/FeaturedNewsCard";
import SmallNewsItem, { CompactNews } from "./components/SmallNewsItem";
import LargeNewsCard, { LargeNews } from "./components/LargeNewsCard";
import type { NewsDetailParams } from "./components/Newsdetail";
import {
  useGetCmsNewsFeedQuery,
  type CmsNewsArticleDto,
} from "../../../redux/photosNewsVideos/photosNewsVideosApi";

type Row =
  | { type: "featured"; key: string }
  | { type: "compactBlock"; key: string }
  | { type: "section"; key: string; title: string }
  | { type: "large"; key: string };

function buildRowsFromFeed(feed: {
  breaking: LargeNews[];
  trending: LargeNews[];
}): Row[] {
  const rows: Row[] = [];
  rows.push({ type: "featured", key: "featured" });
  rows.push({ type: "compactBlock", key: "compactBlock" });
  rows.push({ type: "section", key: "sec-breaking", title: "Breaking News Stories" });
  feed.breaking.forEach((b: LargeNews) =>
    rows.push({ type: "large", key: `b-${b.id}` }),
  );
  rows.push({ type: "section", key: "sec-trending", title: "Trending Stories" });
  feed.trending.forEach((t: LargeNews) =>
    rows.push({ type: "large", key: `t-${t.id}` }),
  );
  return rows;
}

const NEWS_PAGE_SIZE = 20;


const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.screenMuted,
  },
  listContent: {
    paddingTop: 0,
    paddingBottom: 0,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
    backgroundColor: Colors.screenMuted,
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
    marginBottom: 4,
  },
  hPad: {
    paddingHorizontal: 16,
  },
  sectionTitleWrap: {
    marginTop: 8,
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.text,
  },
  whiteCard: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginBottom: 8,
  },
  /** Breaking News list items — full story in a bordered card. */
  breakingArticleShell: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  listContentEmpty: {
    flexGrow: 1,
  },
  emptyWrap: {
    flex: 1,
    minHeight: 200,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  emptyText: {
    fontSize: 15,
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: 22,
  },
  footerLoad: {
    paddingVertical: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  centerFetchWrap: {
    flex: 1,
    minHeight: 320,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 48,
  },
});
const News = () => {
  const tabBarHeightCtx = useContext(BottomTabBarHeightContext);
  const inBottomTab = tabBarHeightCtx !== undefined;
  const insets = useSafeAreaInsets();

  const listBottomPadding = useMemo(
    () =>
      inBottomTab
        ? 10
        : Math.max(16, insets.bottom + 12),
    [inBottomTab, insets.bottom],
  );

  const safeEdges = useMemo(
    () =>
      (inBottomTab ? (["left", "right"] as const) : (["bottom", "left", "right"] as const)),
    [inBottomTab],
  );

  const [activeTabId, setActiveTabId] = useState(NEWS_TABS[0].id);
  const [page, setPage] = useState(1);
  const [allArticles, setAllArticles] = useState<CmsNewsArticleDto[]>([]);

  const {
    data: feedPage,
    isLoading: isNewsLoading,
    isFetching,
    isError,
    refetch,
  } = useGetCmsNewsFeedQuery({
    tabId: activeTabId,
    page,
    limit: NEWS_PAGE_SIZE,
  });

  const handleTabChange = useCallback((id: string) => {
    setActiveTabId(id);
    setPage(1);
    setAllArticles([]);
  }, []);

  useEffect(() => {
    if (!feedPage?.articles) return;
    setAllArticles((prev) => {
      if (page === 1) return feedPage.articles;
      const ids = new Set(prev.map((a) => a._id));
      const next = [...prev];
      for (const a of feedPage.articles) {
        if (!ids.has(a._id)) next.push(a);
      }
      return next;
    });
  }, [feedPage, page]);

  const loadMore = useCallback(() => {
    if (!feedPage?.hasMore || isFetching) return;
    setPage((p) => p + 1);
  }, [feedPage?.hasMore, isFetching]);

  const onRefresh = useCallback(async () => {
    setPage(1);
    await refetch();
  }, [refetch]);

  const navigation =
    useNavigation<NativeStackNavigationProp<NewsDetailParams>>();

  const feed = useMemo(
    () => buildFeedFromCmsArticles(allArticles),
    [allArticles],
  );

  const goDetail = useCallback(
    (articleId: string) => {
      navigation.navigate("NewsDetail", {
        tabId: activeTabId,
        articleId,
      });
    },
    [navigation, activeTabId],
  );
  const listData = useMemo(
    () => (feed ? buildRowsFromFeed(feed) : []),
    [feed],
  );

  const listLoading = isNewsLoading && allArticles.length === 0;
  const listFooterLoading = isFetching && page > 1;
  /** Pull-to-refresh on an empty list — avoid flashing “No stories” while refetching. */
  const emptyListRefreshing =
    isFetching && page === 1 && allArticles.length === 0 && !listLoading;

  /** Tab switch / first load: fetch with no rows yet — centered loader (not only RTK `isLoading`). */
  const showCenterFetchLoader =
    isFetching && allArticles.length === 0 && page === 1 && !isError;

  const renderItem: ListRenderItem<Row> = useCallback(
    ({ item }) => {
      if (!feed) return null;
      switch (item.type) {
        case "featured":
          return (
            <View style={styles.hPad}>
              <FeaturedNewsCard
                item={feed.featured}
                onPress={() => goDetail(feed.featured.id)}
              />
            </View>
          );
        case "compactBlock":
          return (
            <View style={styles.hPad}>
              <View style={styles.whiteCard}>
                {feed.compact.map((c: CompactNews, i: number) => (
                  <SmallNewsItem
                    key={c.id}
                    item={c}
                    isLast={i === feed.compact.length - 1}
                    onPress={() => goDetail(c.id)}
                  />
                ))}
              </View>
            </View>
          );
        case "section":
          return (
            <View style={[styles.hPad, styles.sectionTitleWrap]}>
              <Text style={styles.sectionTitle}>{item.title}</Text>
            </View>
          );
        case "large": {
          let data: LargeNews | undefined;
          if (item.key.startsWith("b-")) {
            const id = item.key.slice(2);
            data = feed.breaking.find((x: LargeNews) => x.id === id);
          } else if (item.key.startsWith("t-")) {
            const id = item.key.slice(2);
            data = feed.trending.find((x: LargeNews) => x.id === id);
          }
          if (!data) return null;
          const isBreaking = item.key.startsWith("b-");
          return (
            <View style={styles.hPad}>
              {isBreaking ? (
                <View style={styles.breakingArticleShell}>
                  <LargeNewsCard
                    item={data}
                    embed
                    onPress={() => goDetail(data.id)}
                  />
                </View>
              ) : (
                <LargeNewsCard item={data} onPress={() => goDetail(data.id)} />
              )}
            </View>
          );
        }
        default:
          return null;
      }
    },
    [feed, goDetail],
  );

  const ListEmpty = useMemo(() => {
    const loadingEmpty = listLoading || emptyListRefreshing;
    if (loadingEmpty) {
      return (
        <View style={styles.emptyWrap}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      );
    }
    return (
      <View style={styles.emptyWrap}>
        <Text style={styles.emptyText}>
          {isError
            ? "Could not load news. Pull to refresh or try again."
            : "Loading news..."}
        </Text>
      </View>
    );
  }, [listLoading, emptyListRefreshing, isError]);

  const ListHeader = useMemo(
    () => (
      <View style={styles.header}>
        <Text style={styles.pageTitle}>News</Text>
        <Text style={styles.subtitle}>
          Stay across match reports, features, and updates from tournaments
          worldwide — refreshed through the day.
        </Text>
        <NewsCategoryTabs
          tabs={NEWS_TABS}
          activeId={activeTabId}
          onChange={handleTabChange}
        />
      </View>
    ),
    [activeTabId, handleTabChange],
  );

  const ListFooter = useMemo(
    () =>
      listFooterLoading ? (
        <View style={styles.footerLoad}>
          <ActivityIndicator size="small" color={Colors.primary} />
        </View>
      ) : null,
    [listFooterLoading],
  );

  return (
    <SafeAreaView style={styles.safe} edges={safeEdges}>
      {ListHeader}
      {showCenterFetchLoader ? (
        <View style={styles.centerFetchWrap}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <FlatList
          style={{ flex: 1 }}
          data={listData}
          keyExtractor={(row) => `${activeTabId}-${row.key}-${row.type}`}
          renderItem={renderItem}
          ListFooterComponent={ListFooter}
          ListEmptyComponent={listData.length === 0 ? ListEmpty : undefined}
          showsVerticalScrollIndicator={false}
          onEndReached={loadMore}
          onEndReachedThreshold={0.35}
          refreshControl={
            <RefreshControl
              refreshing={isFetching && page === 1}
              onRefresh={onRefresh}
              colors={[Colors.primary]}
              tintColor={Colors.primary}
            />
          }
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: listBottomPadding },
            listData.length === 0 && styles.listContentEmpty,
          ]}
          key={activeTabId}
        />
      )}
    </SafeAreaView>
  );
};

export default News;
