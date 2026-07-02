import React, { useCallback, useLayoutEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  RouteProp,
  useNavigation,
  useRoute,
} from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import Video, { ViewType } from "react-native-video";
import { WebView } from "react-native-webview";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { Colors } from "../../../Theme/colors";
import {
  useGetCmsVideosPageQuery,
  useGetVideoByIdQuery,
} from "../../../redux/photosNewsVideos/photosNewsVideosApi";
import { resolveCmsVideoThumbnail } from "../../../utils/cmsVideoMappers";
import { formatDuration } from "../../../utils/formatVideoDuration";
import {
  asVideoDetailRecord,
  isYoutubeUrl,
  pickVideoStreamUrl,
  youtubeEmbedHtml,
  youtubeVideoIdFromUrl,
} from "../../../utils/videoPlayback";
import type { CmsVideoDto } from "../../../redux/photosNewsVideos/photosNewsVideosApi";

export type VideoDetailParams = {
  Videos: undefined;
  VideoDetail: {
    videoId: string;
    category?: string;
  };
};

const H_PAD = 16;
const CARD_BG = "#122d4d";
const PLAY_NEXT_BG = "#0f2844";
/** Matches player chrome + shutter so letterboxing does not show a different “black”. */
const PLAYER_BG = "#0b1220";

function readStr(d: Record<string, unknown>, ...keys: string[]): string {
  for (const k of keys) {
    const v = d[k];
    if (v != null && String(v).trim()) return String(v).trim();
  }
  return "";
}

function formatMeta(d: Record<string, unknown>): string {
  const parts: string[] = [];
  const pub = readStr(d, "publishDate", "publishedAt", "createdAt", "date");
  if (pub) {
    const t = new Date(pub);
    if (!Number.isNaN(t.getTime())) {
      const diff = Date.now() - t.getTime();
      const h = Math.floor(diff / 3600000);
      if (h < 48) parts.push(`Published ${h < 1 ? "just now" : `${h}h ago`}`);
      else
        parts.push(
          `Published ${t.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`,
        );
    }
  }
  const views = readStr(d, "views", "viewCount", "views_count", "view_count");
  if (views) parts.push(`${views} views`);
  const likes = readStr(d, "likes", "likeCount", "likes_count", "like_count");
  if (likes) parts.push(`${likes} likes`);
  return parts.join(" · ");
}


const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    paddingBottom: 32,
  },
  pageHeader: {
    paddingHorizontal: H_PAD,
    paddingTop: 8,
    paddingBottom: 12,
  },
  pageTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: Colors.text,
    marginBottom: 4,
  },
  pageSubtitle: {
    fontSize: 14,
    color: Colors.textMuted,
    lineHeight: 20,
  },
  playerBox: {
    marginHorizontal: H_PAD,
    aspectRatio: 16 / 9,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: PLAYER_BG,
  },
  /** Extra clip layer — native controls + SurfaceView overflow stay inside rounded rect (esp. Android). */
  playerSurface: {
    flex: 1,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: PLAYER_BG,
  },
  playerCenter: {
    justifyContent: "center",
    alignItems: "center",
  },
  video: {
    width: "100%",
    height: "100%",
  },
  webview: {
    flex: 1,
    backgroundColor: PLAYER_BG,
  },
  playerOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  fallbackHint: {
    marginTop: 8,
    fontSize: 13,
    color: Colors.white,
    fontWeight: "600",
  },
  infoCard: {
    marginHorizontal: H_PAD,
    marginTop: 16,
    backgroundColor: CARD_BG,
    borderRadius: 14,
    padding: 16,
  },
  badgePill: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: "#f97316",
    marginBottom: 12,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "800",
    color: Colors.white,
    letterSpacing: 0.3,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.white,
    lineHeight: 24,
    marginBottom: 10,
  },
  infoBody: {
    fontSize: 14,
    lineHeight: 21,
    color: "rgba(255,255,255,0.88)",
    marginBottom: 12,
  },
  meta: {
    fontSize: 12,
    color: "rgba(255,255,255,0.55)",
    fontWeight: "600",
  },
  playNextSection: {
    marginHorizontal: H_PAD,
    marginTop: 20,
    backgroundColor: PLAY_NEXT_BG,
    borderRadius: 14,
    padding: 14,
    paddingBottom: 8,
  },
  playNextHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 14,
  },
  playNextAccent: {
    width: 3,
    height: 16,
    borderRadius: 2,
    backgroundColor: Colors.trendingRed,
  },
  playNextTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: Colors.white,
    letterSpacing: 1,
  },
  pnRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 10,
    marginBottom: 6,
  },
  pnRowActive: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.5)",
  },
  pnThumbWrap: {
    width: 112,
    height: 64,
    borderRadius: 8,
    overflow: "hidden",
    marginRight: 12,
  },
  pnThumb: {
    width: "100%",
    height: "100%",
  },
  pnThumbPh: {
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  pnDur: {
    position: "absolute",
    bottom: 4,
    right: 4,
    backgroundColor: "rgba(0,0,0,0.75)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  pnDurTxt: {
    fontSize: 10,
    fontWeight: "700",
    color: Colors.white,
  },
  pnPlayIcon: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.25)",
  },
  pnBody: {
    flex: 1,
    minWidth: 0,
  },
  pnTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.white,
    lineHeight: 19,
  },
  pnTitleActive: {
    color: "#fb923c",
  },
  pnCat: {
    fontSize: 12,
    color: "rgba(255,255,255,0.5)",
    marginTop: 4,
  },
  errorWrap: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  errorText: {
    fontSize: 16,
    color: Colors.textMuted,
    marginBottom: 16,
  },
  retryBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: Colors.primary,
    borderRadius: 8,
  },
  retryTxt: {
    color: Colors.white,
    fontWeight: "700",
  },
});
const VideoDetailScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<VideoDetailParams>>();
  const route = useRoute<RouteProp<VideoDetailParams, "VideoDetail">>();
  const { videoId, category } = route.params ?? { videoId: "" };

  

  const { data: rawDetail, isLoading, isError, refetch } =
    useGetVideoByIdQuery(videoId, { skip: !videoId });

  const detail = useMemo(() => asVideoDetailRecord(rawDetail), [rawDetail]);

  const categoryQuery = category?.trim() ? category.trim() : undefined;
  const { data: relatedPage } = useGetCmsVideosPageQuery(
    { page: 1, limit: 12, ...(categoryQuery ? { category: categoryQuery } : {}) },
    { skip: !videoId },
  );

  const playNext = useMemo(() => {
    const list = relatedPage?.videos ?? [];
    return list.filter((v) => String(v._id) !== String(videoId));
  }, [relatedPage?.videos, videoId]);

  const title = readStr(detail, "title", "name") || "Video";
  const badge = readStr(detail, "series", "tournament", "tag", "category");
  const body = readStr(detail, "description", "content", "summary");
  const thumb = resolveCmsVideoThumbnail(
    readStr(detail, "thumbnail", "videoImage", "imageUrl", "newsImage"),
  );

  const streamUrl = useMemo(() => pickVideoStreamUrl(detail), [detail]);
  const ytFromField = readStr(detail, "youtubeUrl", "youtube_url", "embedUrl");
  const ytId =
    (ytFromField && youtubeVideoIdFromUrl(ytFromField)) ||
    (streamUrl && isYoutubeUrl(streamUrl) ? youtubeVideoIdFromUrl(streamUrl) : null);

  const [useNativeVideo, setUseNativeVideo] = useState(true);

  useLayoutEffect(() => {
    navigation.setOptions({ title: "Video" });
  }, [navigation]);

  const openVideo = useCallback(
    (id: string) => {
      navigation.replace("VideoDetail", {
        videoId: id,
        category,
      });
    },
    [navigation, category],
  );

  const metaLine = formatMeta(detail);

  const renderPlayer = () => {
    if (isLoading && !rawDetail) {
      return (
        <View style={styles.playerBox}>
          <View style={[styles.playerSurface, styles.playerCenter]}>
            <ActivityIndicator size="large" color={Colors.white} />
          </View>
        </View>
      );
    }
    if (ytId) {
      return (
        <View style={styles.playerBox}>
          <View style={styles.playerSurface} collapsable={false}>
            <WebView
              source={{ html: youtubeEmbedHtml(ytId), baseUrl: "https://youtube.com" }}
              style={styles.webview}
              allowsFullscreenVideo
              mediaPlaybackRequiresUserAction={false}
              javaScriptEnabled
              domStorageEnabled
            />
          </View>
        </View>
      );
    }
    if (streamUrl && useNativeVideo && !isYoutubeUrl(streamUrl)) {
      return (
        <View style={styles.playerBox}>
          <View style={styles.playerSurface} collapsable={false}>
            <Video
              source={{ uri: streamUrl }}
              style={styles.video}
              controls
              resizeMode="contain"
              paused={false}
              poster={thumb || undefined}
              shutterColor={PLAYER_BG}
              controlsStyles={{ hideSettingButton: true }}
              onError={() => setUseNativeVideo(false)}
              {...(Platform.OS === "android" ? { viewType: ViewType.TEXTURE } : {})}
            />
          </View>
        </View>
      );
    }
    if (thumb) {
      return (
        <View style={styles.playerBox}>
          <View style={styles.playerSurface}>
            <Image source={{ uri: thumb }} style={styles.video} resizeMode="cover" />
            <View style={styles.playerOverlay}>
              <MaterialCommunityIcons
                name="play-circle"
                size={64}
                color={Colors.playIconBg}
              />
              <Text style={styles.fallbackHint}>Open in browser to play</Text>
            </View>
          </View>
        </View>
      );
    }
    return (
      <View style={styles.playerBox}>
        <View style={[styles.playerSurface, styles.playerCenter]}>
          <Text style={styles.fallbackHint}>No preview available</Text>
        </View>
      </View>
    );
  };

  if (isError && !rawDetail) {
    return (
      <SafeAreaView style={styles.safe} edges={["bottom", "left", "right"]}>
        <View style={styles.errorWrap}>
          <Text style={styles.errorText}>Could not load this video.</Text>
          <Pressable onPress={() => refetch()} style={styles.retryBtn}>
            <Text style={styles.retryTxt}>Retry</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["bottom", "left", "right"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>Video</Text>
          <Text style={styles.pageSubtitle}>
            {badge || "Tournament standings and team statistics"}
          </Text>
        </View>

        {renderPlayer()}

        <View style={styles.infoCard}>
          {badge ? (
            <View style={styles.badgePill}>
              <Text style={styles.badgeText}>{badge}</Text>
            </View>
          ) : null}
          <Text style={styles.infoTitle}>{title}</Text>
          {body ? <Text style={styles.infoBody}>{body}</Text> : null}
          {metaLine ? <Text style={styles.meta}>{metaLine}</Text> : null}
        </View>

        {playNext.length > 0 ? (
          <View style={styles.playNextSection}>
            <View style={styles.playNextHeaderRow}>
              <View style={styles.playNextAccent} />
              <Text style={styles.playNextTitle}>PLAY NEXT</Text>
            </View>
            {playNext.map((v: CmsVideoDto) => (
              <PlayNextRow
                key={v._id}
                video={v}
                active={String(v._id) === String(videoId)}
                onPress={() => openVideo(String(v._id))}
              />
            ))}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
};

function PlayNextRow({
  video,
  active,
  onPress,
}: {
  video: CmsVideoDto;
  active: boolean;
  onPress: () => void;
}) {
  const gv = resolveCmsVideoThumbnail(
    video.thumbnail ?? video.videoImage ?? video.imageUrl,
  );
  const dur = formatDuration(
    video.duration ?? video.duration_label ?? video.length,
  );
  const cat = String(video.category ?? video.series ?? "").trim();
  const tit = String(video.title ?? "").trim() || "Video";
  return (
    <Pressable
      onPress={onPress}
      style={[styles.pnRow, active && styles.pnRowActive]}
    >
      <View style={styles.pnThumbWrap}>
        {gv ? (
          <Image source={{ uri: gv }} style={styles.pnThumb} resizeMode="cover" />
        ) : (
          <View style={[styles.pnThumb, styles.pnThumbPh]} />
        )}
        <View style={styles.pnDur}>
          <Text style={styles.pnDurTxt}>{dur}</Text>
        </View>
        {active ? (
          <View style={styles.pnPlayIcon}>
            <MaterialCommunityIcons name="play" size={18} color={Colors.white} />
          </View>
        ) : null}
      </View>
      <View style={styles.pnBody}>
        <Text style={[styles.pnTitle, active && styles.pnTitleActive]} numberOfLines={2}>
          {tit}
        </Text>
        {cat ? (
          <Text style={styles.pnCat} numberOfLines={1}>
            {cat}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

export default VideoDetailScreen;
