import React, { useCallback, useMemo, useRef, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet } from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Colors } from "../../../Theme/colors";
import CountryFlagsRow from "./components/CountryFlagsRow";
import LiveMatchesSection from "./components/LiveMatchesSection";
import TrendingNewsFeatured from "./components/TrendingNewsFeatured";
import HomeVideosSection from "./components/HomeVideosSection";
import HomeStandings from "./components/HomeStandings";
import HomeStayLoopSection from "./components/HomeStayLoopSection";
import Ipl2026Section from "./components/Ipl2026Section";
import TrendingNewsListSection from "./components/TrendingNewsListSection";
import TrendingPlayersSection from "./components/TrendingPlayersSection";
import { useGetMixedMatchesQuery } from "../../../redux/match/matchApi";
import type { LiveMatch } from "./components/LiveMatchCard";
import { mapMixedMatchToLiveMatch } from "./mapMixedMatchToLiveMatch";
import {
  useGetCmsNewsFeedQuery,
  useGetNewsByCategoryQuery,
  type CmsNewsArticleDto,
} from "../../../redux/photosNewsVideos/photosNewsVideosApi";
import {
  cmsArticleToCompact,
  cmsArticleToFeatured,
} from "../../DrawerScreens/News/cmsNewsMappers";
import type { NewsDetailParams } from "../../DrawerScreens/News/components/Newsdetail";
import { scheduleWhenIdle } from "../../../utils/scheduleWhenIdle";

const HOME_NEWS_TAB_ID = "latest";

/** Avoid refetching mixed matches on every tab focus (same query as Matches tab). */
const MIXED_MATCHES_REFETCH_MIN_MS = 30_000;

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: Colors.homeCanvasDark,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
});
const HomeScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<NewsDetailParams>>();
  const lastMixedMatchesRefetchAt = useRef(0);
  const [pullRefreshing, setPullRefreshing] = useState(false);
  const { data: allMatchData, refetch } =
    useGetMixedMatchesQuery(undefined, {
      /** Stale-while-revalidate when Home remounts (e.g. after lazy tab first open). */
      refetchOnMountOrArgChange: 60,
    });

    console.log("allMatchData", allMatchData);

  const {
    isLoading: isNewsLoading,
    isFetching: isNewsFetching,
    refetch: refetchCmsNewsFeed,
  } = useGetCmsNewsFeedQuery({
    tabId: HOME_NEWS_TAB_ID,
    page: 1,
    limit: 40,
  });

  const { data: cmsNewsByCategory, refetch: refetchNewsByCategory } =
    useGetNewsByCategoryQuery("latest");

  const cmsNewsList: CmsNewsArticleDto[] =
    cmsNewsByCategory?.data?.news ?? [];

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      const cancelSchedule = scheduleWhenIdle(() => {
        if (cancelled) return;
        const now = Date.now();
        if (now - lastMixedMatchesRefetchAt.current < MIXED_MATCHES_REFETCH_MIN_MS) {
          return;
        }
        lastMixedMatchesRefetchAt.current = now;
        void refetch();
      });
      return () => {
        cancelled = true;
        cancelSchedule();
      };
    }, [refetch]),
  );

  const featuredNews = useMemo(
    () =>
      cmsNewsList.length > 0 ? cmsArticleToFeatured(cmsNewsList[0]) : null,
    [cmsNewsList],
  );

  /** Second feed item for IPL block; list starts after so stories are not duplicated. */
  const iplFeaturedNews = useMemo(
    () =>
      cmsNewsList.length > 1 ? cmsArticleToFeatured(cmsNewsList[1]) : null,
    [cmsNewsList],
  );

  const trendingListItems = useMemo(
    () => cmsNewsList.slice(2).map((n) => cmsArticleToCompact(n)),
    [cmsNewsList],
  );

  /** First five list rows sit under the hero inside `TrendingNewsFeatured`. */
  const featuredMoreRows = useMemo(() => trendingListItems.slice(0, 5), [trendingListItems]);
  const trendingListRest = useMemo(() => trendingListItems.slice(5), [trendingListItems]);

  const openNewsDetail = useCallback(
    (articleId: string) => {
      navigation.navigate("NewsDetail", {
        tabId: HOME_NEWS_TAB_ID,
        articleId,
      });
    },
    [navigation],
  );

  const openAllNews = useCallback(() => {
    navigation.navigate("News");
  }, [navigation]);

  const newsLoading = isNewsLoading || isNewsFetching;

  const onPullRefresh = useCallback(async () => {
    setPullRefreshing(true);
    try {
      await Promise.all([
        refetch(),
        refetchCmsNewsFeed(),
        refetchNewsByCategory(),
      ]);
      lastMixedMatchesRefetchAt.current = Date.now();
    } finally {
      setPullRefreshing(false);
    }
  }, [refetch, refetchCmsNewsFeed, refetchNewsByCategory]);

  const liveMatchCards = useMemo<LiveMatch[]>(() => {
    if (!Array.isArray(allMatchData)) {
      return [];
    }
    return allMatchData.map((match: Record<string, unknown>, index: number) =>
      mapMixedMatchToLiveMatch(match, index),
    );
  }, [allMatchData]);

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={pullRefreshing}
          onRefresh={onPullRefresh}
          colors={[Colors.primary]}
          tintColor={Colors.primary}
        />
      }
    >
      {/* <CountryFlagsRow /> */}
      <LiveMatchesSection matches={liveMatchCards} />
      <TrendingNewsFeatured
        item={featuredNews}
        isLoading={newsLoading && cmsNewsList?.length === 0}
        onAllNewsPress={openAllNews}
        moreItems={featuredMoreRows}
        onMoreItemPress={openNewsDetail}
        onPress={
          featuredNews
            ? () => openNewsDetail(featuredNews?.id ?? "")
            : undefined
        }
      />

      <HomeStandings />
      <HomeVideosSection />
     
      <TrendingPlayersSection />
      <Ipl2026Section
        item={iplFeaturedNews}
        isLoading={newsLoading && cmsNewsList.length === 0}
        onPress={
          iplFeaturedNews
            ? () => openNewsDetail(iplFeaturedNews.id)
            : undefined
        }
      />
      <TrendingNewsListSection
        items={trendingListRest}
        showTitle={false}
        onItemPress={openNewsDetail}
      />
       <HomeStayLoopSection />
    </ScrollView>
  );
};

export default HomeScreen;
