import React, { useLayoutEffect, useMemo } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { Colors } from "../../../../Theme/colors";
import {
  type CmsNewsArticleDto,
  useGetNewsByIdQuery,
} from "../../../../redux/photosNewsVideos/photosNewsVideosApi";
import {
  excerptFromContent,
  formatNewsDateLabel,
  formatNewsTimeAgo,
  isCmsNewsArticleId,
  resolveCmsNewsImageUri,
} from "../cmsNewsMappers";
import { getNewsDetailForArticle } from "../NewsDummy";

export type NewsDetailParams = {
  News: undefined;
  NewsDetail: { tabId: string; articleId: string };
  BrowsePlayerDetail: {
    player: {
      id?: string;
      name?: string;
      country?: string;
      imageUrl?: string;
      raw?: Record<string, unknown>;
    };
  };
};

type BodyBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "quote"; text: string };

type NewsDetailModel = {
  id: string;
  tabId: string;
  title: string;
  subtitle: string;
  heroUri: string;
  categoryLabel: string;
  publishedLabel: string;
  readMinutes: number;
  bodyBlocks: BodyBlock[];
  epicSection: {
    title: string;
    leftUri: string;
    rightUri: string;
  };
  youMayAlsoLike: Array<{
    articleId: string;
    category: string;
    title: string;
    imageUri: string;
  }>;
  relatedStories: Array<{
    articleId: string;
    category: string;
    title: string;
    thumbUri: string;
    timeAgo: string;
  }>;
  trendingHeadlines: string[];
  cta: { title: string; buttonLabel: string };
};

function mapCmsArticleToDetail(
  article: CmsNewsArticleDto,
  tabId: string,
): NewsDetailModel {
  const hero = resolveCmsNewsImageUri(article.newsImage);
  const raw = (article.content ?? "").trim();
  const chunks = raw
    .split(/\n\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const bodyBlocks: BodyBlock[] =
    chunks.length > 0
      ? chunks.map((text) => ({ type: "p" as const, text }))
      : [{ type: "p", text: raw || "No content available." }];

  return {
    id: article._id,
    tabId,
    title: (article.title ?? "").trim(),
    subtitle: excerptFromContent(article.content, 220),
    heroUri: hero,
    categoryLabel: (article.category ?? "News").replace(/-/g, " "),
    publishedLabel:
      [formatNewsTimeAgo(article.publishDate), formatNewsDateLabel(article.publishDate)]
        .filter(Boolean)
        .join(" · ") || "—",
    readMinutes: Math.max(1, Math.min(12, Math.ceil(raw.length / 1000) || 1)),
    bodyBlocks,
    epicSection: { title: "", leftUri: "", rightUri: "" },
    youMayAlsoLike: [],
    relatedStories: [],
    trendingHeadlines: [],
    cta: { title: "", buttonLabel: "" },
  };
}


const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.screenMuted,
  },
  scroll: {
    paddingHorizontal: 16,
    paddingBottom: 36,
  },
  empty: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  emptyText: {
    fontSize: 16,
    color: Colors.textMuted,
  },
  headline: {
    fontSize: 24,
    fontWeight: "800",
    color: Colors.text,
    lineHeight: 32,
    marginBottom: 14,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  metaText: {
    fontSize: 14,
    color: Colors.textMuted,
  },
  shareRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 8,
    marginBottom: 18,
  },
  shareBtn: {
    padding: 8,
    marginRight: 4,
  },
  heroWrap: {
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: 16,
    backgroundColor: Colors.border,
  },
  hero: {
    width: "100%",
    aspectRatio: 16 / 9,
  },
  lead: {
    fontSize: 16,
    lineHeight: 24,
    color: Colors.text,
    marginBottom: 16,
  },
  body: {
    fontSize: 16,
    lineHeight: 26,
    color: "#334155",
    marginBottom: 14,
  },
  subhead: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.text,
    marginTop: 8,
    marginBottom: 10,
  },
  quoteBox: {
    backgroundColor: "#F1F5F9",
    borderRadius: 10,
    padding: 16,
    marginVertical: 12,
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
  },
  quoteText: {
    fontSize: 16,
    fontStyle: "italic",
    lineHeight: 24,
    color: "#475569",
  },
  quoteAttr: {
    marginTop: 10,
    fontSize: 13,
    color: Colors.textMuted,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.text,
    marginTop: 8,
    marginBottom: 12,
  },
  epicRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 24,
  },
  epicThumbWrap: {
    flex: 1,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: Colors.border,
  },
  epicThumb: {
    width: "100%",
    aspectRatio: 9 / 16,
  },
  playCircle: {
    position: "absolute",
    bottom: 10,
    alignSelf: "center",
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.playIconBg,
    alignItems: "center",
    justifyContent: "center",
  },
  gifBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    backgroundColor: "rgba(0,0,0,0.65)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  gifBadgeText: {
    color: Colors.white,
    fontSize: 10,
    fontWeight: "800",
  },
  youMayTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.text,
    marginBottom: 12,
  },
  alsoRow: {
    gap: 12,
    paddingBottom: 8,
  },
  alsoCard: {
    width: 200,
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
    paddingBottom: 10,
  },
  alsoImage: {
    width: "100%",
    height: 120,
    backgroundColor: Colors.border,
  },
  alsoCat: {
    fontSize: 11,
    fontWeight: "700",
    color: Colors.featuredBadge,
    marginTop: 8,
    marginHorizontal: 10,
  },
  alsoTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: Colors.text,
    marginHorizontal: 10,
    marginTop: 4,
    lineHeight: 20,
  },
  relatedWrap: {
    backgroundColor: "#F1F5F9",
    borderRadius: 12,
    padding: 12,
    marginTop: 8,
    marginBottom: 16,
  },
  relatedTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: Colors.text,
    marginBottom: 10,
  },
  relatedRow: {
    flexDirection: "row",
    marginBottom: 12,
  },
  relatedThumb: {
    width: 72,
    height: 72,
    borderRadius: 8,
    backgroundColor: Colors.border,
  },
  relatedBody: {
    flex: 1,
    marginLeft: 10,
    justifyContent: "center",
  },
  relatedCat: {
    fontSize: 11,
    fontWeight: "700",
    color: Colors.featuredBadge,
    marginBottom: 4,
  },
  relatedHeadline: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.text,
    lineHeight: 20,
  },
  relatedTime: {
    fontSize: 12,
    color: Colors.textLight,
    marginTop: 4,
  },
  trendCard: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    marginBottom: 16,
  },
  trendTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: Colors.text,
    marginBottom: 10,
  },
  trendLine: {
    fontSize: 14,
    color: "#334155",
    lineHeight: 22,
    marginBottom: 8,
  },
  cta: {
    borderRadius: 12,
    padding: 18,
    backgroundColor: Colors.primary,
    alignItems: "center",
  },
  ctaTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: Colors.white,
    textAlign: "center",
    marginBottom: 14,
  },
  ctaBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.white,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 999,
  },
  ctaBtnText: {
    fontSize: 15,
    fontWeight: "800",
    color: Colors.primary,
  },
});
const Newsdetail = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<NewsDetailParams>>();
  const route = useRoute<RouteProp<NewsDetailParams, "NewsDetail">>();
  const { tabId, articleId } = route.params;

  const isCms = isCmsNewsArticleId(articleId);
  const {
    data: cmsArticle,
    isLoading: cmsLoading,
    isFetching: cmsFetching,
    isError: cmsError,
  } = useGetNewsByIdQuery(articleId, { skip: !isCms });

  const cmsLoadingState = isCms && !cmsArticle && (cmsLoading || cmsFetching);

  const detail = useMemo((): NewsDetailModel | null => {
    if (isCms) {
      if (!cmsArticle?._id) return null;
      return mapCmsArticleToDetail(cmsArticle, tabId);
    }
    const raw = getNewsDetailForArticle(tabId, articleId);
    return raw as NewsDetailModel | null;
  }, [isCms, cmsArticle, tabId, articleId]);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: "News",
    });
  }, [navigation]);

  const onShare = () => {
    if (detail) {
      const shareUrl = `https://cricketgyan.com/news/${detail.id}`;
  
      Share.share({
        title: detail.title,
        message: `${detail.title}\n${shareUrl}`,
        url: shareUrl, // works mainly on iOS
      });
    }
  };

  const openArticle = (nextArticleId: string) => {
    navigation.navigate("NewsDetail", {
      tabId,
      articleId: nextArticleId,
    });
  };

  if (cmsLoadingState) {
    return (
      <SafeAreaView style={styles.safe} edges={["bottom", "left", "right"]}>
        <View style={styles.empty}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!detail) {
    return (
      <SafeAreaView style={styles.safe} edges={["bottom", "left", "right"]}>
        <View style={styles.empty}>
          <Text style={styles.emptyText}>
            {isCms && cmsError
              ? "Could not load this story."
              : "Story not found."}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["bottom", "left", "right"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.headline}>{detail.title}</Text>

        {detail.categoryLabel?.trim() ? (
          <View style={styles.metaRow}>
            <MaterialCommunityIcons
              name="bookmark-outline"
              size={18}
              color={Colors.textMuted}
            />
            <Text style={styles.metaText}>{detail.categoryLabel.trim()}</Text>
          </View>
        ) : null}

        <View style={styles.metaRow}>
          <MaterialCommunityIcons
            name="clock-outline"
            size={18}
            color={Colors.textMuted}
          />
          <Text style={styles.metaText}>
            {detail?.publishedLabel}
          </Text>
        </View>

        <View style={styles.shareRow}>
          <Pressable
            onPress={onShare}
            style={styles.shareBtn}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Share"
          >
            <MaterialCommunityIcons
              name="share-variant-outline"
              size={22}
              color={Colors.text}
            />
          </Pressable>
          <Pressable style={styles.shareBtn} hitSlop={8}>
            <MaterialCommunityIcons name="facebook" size={22} color="#1877F2" />
          </Pressable>
          <Pressable style={styles.shareBtn} hitSlop={8}>
            <MaterialCommunityIcons name="twitter" size={22} color="#1D9BF0" />
          </Pressable>
          <Pressable style={styles.shareBtn} hitSlop={8}>
            <MaterialCommunityIcons name="linkedin" size={22} color="#0A66C2" />
          </Pressable>
        </View>

        {detail.heroUri ? (
          <View style={styles.heroWrap}>
            <Image
              source={{ uri: detail.heroUri }}
              style={styles.hero}
              resizeMode="cover"
            />
          </View>
        ) : null}

        {detail.subtitle ? (
          <Text style={styles.lead}>{detail.subtitle}</Text>
        ) : null}

        {detail.bodyBlocks.map((block, i) => {
          if (block.type === "h2") {
            return (
              <Text key={`b-${i}`} style={styles.subhead}>
                {block.text}
              </Text>
            );
          }
          if (block.type === "quote") {
            return (
              <View key={`b-${i}`} style={styles.quoteBox}>
                <Text style={styles.quoteText}>{`"${block.text}"`}</Text>
                <Text style={styles.quoteAttr}>— Former captain</Text>
              </View>
            );
          }
          return (
            <Text key={`b-${i}`} style={styles.body}>
              {block.text}
            </Text>
          );
        })}

        {detail.epicSection.leftUri && detail.epicSection.rightUri ? (
          <>
            <Text style={styles.sectionTitle}>
              {detail.epicSection.title || "Highlights"}
            </Text>
            <View style={styles.epicRow}>
              <Pressable style={styles.epicThumbWrap}>
                <Image
                  source={{ uri: detail.epicSection.leftUri }}
                  style={styles.epicThumb}
                />
                <View style={styles.gifBadge}>
                  <Text style={styles.gifBadgeText}>GIF</Text>
                </View>
                <View style={styles.playCircle}>
                  <MaterialCommunityIcons
                    name="play"
                    size={18}
                    color={Colors.primary}
                  />
                </View>
              </Pressable>
              <Pressable style={styles.epicThumbWrap}>
                <Image
                  source={{ uri: detail.epicSection.rightUri }}
                  style={styles.epicThumb}
                />
                <View style={styles.playCircle}>
                  <MaterialCommunityIcons
                    name="play"
                    size={18}
                    color={Colors.primary}
                  />
                </View>
              </Pressable>
            </View>
          </>
        ) : null}

        {detail.youMayAlsoLike.length > 0 ? (
          <>
            <Text style={styles.youMayTitle}>You may also like</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.alsoRow}
            >
              {detail.youMayAlsoLike.map((card) => (
                <Pressable
                  key={card.articleId}
                  style={styles.alsoCard}
                  onPress={() => openArticle(card.articleId)}
                >
                  <Image
                    source={{ uri: card.imageUri }}
                    style={styles.alsoImage}
                  />
                  <Text style={styles.alsoCat}>{card.category}</Text>
                  <Text style={styles.alsoTitle} numberOfLines={3}>
                    {card.title}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </>
        ) : null}

        {detail.relatedStories.length > 0 ? (
          <View style={styles.relatedWrap}>
            <Text style={styles.relatedTitle}>Related Stories</Text>
            {detail.relatedStories.map((row) => (
              <Pressable
                key={row.articleId}
                style={styles.relatedRow}
                onPress={() => openArticle(row.articleId)}
              >
                <Image
                  source={{ uri: row.thumbUri }}
                  style={styles.relatedThumb}
                />
                <View style={styles.relatedBody}>
                  <Text style={styles.relatedCat}>{row.category}</Text>
                  <Text style={styles.relatedHeadline} numberOfLines={2}>
                    {row.title}
                  </Text>
                  <Text style={styles.relatedTime}>{row.timeAgo}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        ) : null}

        {detail.trendingHeadlines.length > 0 ? (
          <View style={styles.trendCard}>
            <Text style={styles.trendTitle}>Trending Now</Text>
            {detail.trendingHeadlines.map((line, idx) => (
              <Text key={`tr-${idx}`} style={styles.trendLine}>
                {idx + 1}. {line}
              </Text>
            ))}
          </View>
        ) : null}

        {detail.cta.title ? (
          <View style={styles.cta}>
            <Text style={styles.ctaTitle}>{detail.cta.title}</Text>
            <Pressable style={styles.ctaBtn} onPress={onShare}>
              <MaterialCommunityIcons
                name="play"
                size={18}
                color={Colors.primary}
              />
              <Text style={styles.ctaBtnText}>{detail.cta.buttonLabel}</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
};

export default Newsdetail;
