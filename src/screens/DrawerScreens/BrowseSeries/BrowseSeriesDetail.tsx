import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  ListRenderItem,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { Colors } from "../../../Theme/colors";
import TournamentPointsTable, {
  tournamentKeyFromSeries,
} from "../../../Commoncomponent/TournamentPointsTable";
import {
  useGetAllMatchByTournamentKeyQuery,
  useGetAllTeamsByTournamentKeyQuery,
  useGetTournamentsPointsTableDataQuery,
  useGetTournamentsStatsDataQuery,
  useGetVenuesByTournamentQuery,
} from "../../../redux/match/matchApi";
import {
  useGetCmsNewsFeedQuery,
  useGetCmsVideosPageQuery,
} from "../../../redux/photosNewsVideos/photosNewsVideosApi";
import { cmsVideoToGridVideo } from "../../../utils/cmsVideoMappers";
import { cmsArticleToCompact } from "../News/cmsNewsMappers";
import SmallNewsItem from "../News/components/SmallNewsItem";
import type { NewsDetailParams } from "../News/components/Newsdetail";
import type { VideoDetailParams } from "../Videos/VideoDetailScreen";
import FeaturedVideoCard from "../Videos/components/FeaturedVideoCard";
import VideoGridCard, { type GridVideo } from "../Videos/components/VideoGridCard";
import { TeamFlagImage } from "../../BottomScreens/Home/components/TeamFlagImage";
import MatchTabCard from "../../BottomScreens/Home/components/MatchTabCard";
import type { LiveMatch } from "../../BottomScreens/Home/components/LiveMatchCard";
import { mapMixedMatchToLiveMatch } from "../../BottomScreens/Home/mapMixedMatchToLiveMatch";
import type { LiveMatchDetailsParams } from "../../BottomScreens/Home/LiveMatchDetails/LiveMatchDetails";
import { SeriesStatisticsPanel } from "./SeriesStatisticsPanel";

const SERIES_BANNER = require("../../../assets/Images/seriesInfo.webp");
const VENUE_FALLBACK = require("../../../assets/Images/venuFallback.webp");
const DUMMY_FLAG = require("../../../assets/Images/dummy-flag.webp");
const TEAMS_EMPTY_OBJECT = require("../../../assets/Images/OBJECT.webp");

const VENUE_CARD_HEIGHT = 200;
/** Taller than the card so `cover` fills width and we clip from the bottom, keeping the top of the art visible */
const VENUE_IMAGE_HEIGHT = Math.round(VENUE_CARD_HEIGHT * 1.5);

type DetailTab =
  | "info"
  | "schedule"
  | "point"
  | "statistics"
  | "teams"
  | "photos"
  | "videos"
  | "venue";

type Params = {
  BrowseSeriesDetail: { series: any };
};

const TABS: { id: DetailTab; label: string }[] = [
  { id: "info", label: "Info" },
  { id: "schedule", label: "Schedule & Results" },
  { id: "point", label: "Points Table" },
  { id: "statistics", label: "Statistics" },
  { id: "teams", label: "Teams" },
  // { id: "photos", label: "Photos" },
  { id: "videos", label: "Videos" },
  { id: "venue", label: "Venue" },
];

const TRENDING_NEWS_TAB_ID = "trending";
const TRENDING_NEWS_LIMIT = 10;

const SERIES_VIDEO_CATEGORY = "latest-videos";
const SERIES_VIDEOS_LIMIT = 11;
const VIDEO_GRID_GAP = 12;
const VIDEO_H_PAD = 10;

type BrowseTeamDetailParams = {
  BrowseTeamDetail: { team: Record<string, unknown> };
};

type LiveMatchDetailsNav = {
  LiveMatchDetails: LiveMatchDetailsParams;
};

type SeriesDetailStackParams = NewsDetailParams &
  VideoDetailParams &
  BrowseTeamDetailParams &
  LiveMatchDetailsNav;

function gridVideoToFeatured(g: GridVideo) {
  return {
    id: g.id,
    title: g.title,
    duration: g.duration,
    thumbnail: g.thumbnail,
    badge: "FEATURED" as const,
  };
}

type SeriesTeamRow = {
  id: string;
  name: string;
  /** API `flag_image` when present — controls chevron + navigation */
  hasApiFlag: boolean;
  flagUri?: string;
  raw: Record<string, unknown>;
};

function scheduleMatchesArrayFromPayload(raw: unknown): Record<string, unknown>[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw as Record<string, unknown>[];
  if (typeof raw === "object") {
    const o = raw as Record<string, unknown>;
    if (Array.isArray(o.matches)) return o.matches as Record<string, unknown>[];
    if (Array.isArray(o.data)) return o.data as Record<string, unknown>[];
    if (Array.isArray(o.items)) return o.items as Record<string, unknown>[];
  }
  return [];
}

function seriesTeamsArrayFromPayload(raw: unknown): any[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "object") {
    const o = raw as Record<string, unknown>;
    if (Array.isArray(o.teams)) return o.teams;
    if (Array.isArray(o.data)) return o.data;
    if (Array.isArray(o.items)) return o.items;
  }
  return [];
}

function toSeriesTeamRows(payload: unknown): SeriesTeamRow[] {
  const rows = seriesTeamsArrayFromPayload(payload);
  return rows.map((t: any, i: number) => {
    const flag =
      typeof t?.flag_image === "string" && t.flag_image.trim()
        ? t.flag_image.trim()
        : undefined;
    const name =
      String(t?.name ?? t?.alternate_name ?? t?.gender_name ?? "Team").trim() ||
      "Team";
    return {
      id: String(t?.key ?? t?._id ?? t?.id ?? `team-${i}`),
      name,
      hasApiFlag: Boolean(flag),
      flagUri: flag,
      raw: t as Record<string, unknown>,
    };
  });
}

function formatSeriesDate(v: any): string | null {
  if (v == null || v === "") return null;
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v.trim())) {
    const d = new Date(v.trim());
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    }
  }
  return null;
}

function dateRangeForSeries(s: any): string {
  const a =
    formatSeriesDate(s?.start_date) ||
    formatSeriesDate(s?.start) ||
    formatSeriesDate(s?.date_start);
  const b =
    formatSeriesDate(s?.end_date) ||
    formatSeriesDate(s?.end) ||
    formatSeriesDate(s?.date_end);
  if (a && b) return `${a} – ${b}`;
  if (a) return `from ${a}`;
  return "dates to be announced";
}

function seriesShortLabel(s: any): string {
  const short = String(s?.short_name ?? "").trim();
  if (short) return short;
  const comp = s?.competition;
  if (comp && typeof comp === "object") {
    const code = String((comp as { code?: string }).code ?? "").trim();
    if (code) return code;
  }
  return String(s?.key ?? "").trim();
}

function genderSeriesPhrase(s: any): string {
  const g = String(s?.gender ?? "")
    .trim()
    .toLowerCase();
  if (g === "female" || g === "women" || g === "f" || g === "w") {
    return "a women's international cricket series";
  }
  if (g === "male" || g === "men" || g === "m") {
    return "a men's international cricket series";
  }
  return "an international cricket series";
}

function formatsLine(s: any): string | null {
  const f = s?.formats;
  if (!Array.isArray(f) || f.length === 0) return null;
  const parts = f.map((x: unknown) => String(x).toUpperCase());
  return parts.join(", ");
}

function venuesArrayFromPayload(raw: unknown): any[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "object") {
    const o = raw as Record<string, unknown>;
    if (Array.isArray(o.venues)) return o.venues;
    if (Array.isArray(o.data)) return o.data;
    if (Array.isArray(o.items)) return o.items;
  }
  return [];
}

function venueRowTitle(v: any): string {
  return (
    String(
      v?.name ??
        v?.venue_name ??
        v?.title ??
        v?.ground ??
        v?.stadium ??
        "Venue",
    ).trim() || "Venue"
  );
}

function venueRowSubtitle(v: any): string {
  const city = String(v?.city ?? v?.town ?? "").trim();
  const country = String(
    v?.country ?? v?.country_name ?? v?.nation ?? "",
  ).trim();
  if (city && country) return `${city}, ${country}`;
  const loc = String(
    v?.location ?? v?.address ?? v?.full_address ?? v?.region ?? "",
  ).trim();
  if (loc) return loc;
  return "Location TBA";
}

function venueRowKey(v: any, index: number): string {
  const k = v?.key ?? v?._id ?? v?.id ?? v?.venue_key;
  if (k != null && String(k).trim()) return String(k);
  return `venue-${index}`;
}

type VenueRowProps = { item: any; index: number; width: number };

function SeriesVenueCard({ item, index, width }: VenueRowProps) {
  const gradId = `seriesVenueGrad${index}`;
  const title = venueRowTitle(item);
  const subtitle = venueRowSubtitle(item);

  return (
    <View style={[styles.venueCard, { width }]}>
      <View style={[styles.venueCardClip, { width, height: VENUE_CARD_HEIGHT }]}>
        <Image
          source={VENUE_FALLBACK}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width,
            height: VENUE_IMAGE_HEIGHT,
          }}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
        <Svg
          width={width}
          height={VENUE_CARD_HEIGHT}
          style={StyleSheet.absoluteFillObject}
          pointerEvents="none"
        >
          <Defs>
            <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#000000" stopOpacity="0" />
              <Stop offset="0.45" stopColor="#000000" stopOpacity="0.2" />
              <Stop offset="1" stopColor="#000000" stopOpacity="0.82" />
            </LinearGradient>
          </Defs>
          <Rect
            width={width}
            height={VENUE_CARD_HEIGHT}
            fill={`url(#${gradId})`}
          />
        </Svg>
        <View style={styles.venueCardTextBlock}>
          <Text style={styles.venueCardTitle} numberOfLines={2}>
            {title}
          </Text>
          <Text style={styles.venueCardSub} numberOfLines={2}>
            {subtitle}
          </Text>
        </View>
      </View>
    </View>
  );
}


const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  tabBarScrollOuter: {
    maxHeight: 58,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.background,
  },
  tabBarScroll: {
    flexDirection: "row",
    alignItems: "stretch",
    paddingHorizontal: 8,
    paddingBottom: 0,
  },
  tabBtn: {
    position: "relative",
    paddingHorizontal: 12,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  tabLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.textMuted,
  },
  tabLabelOn: {
    color: Colors.text,
    fontWeight: "800",
  },
  tabUnderline: {
    position: "absolute",
    bottom: 0,
    left: "20%",
    right: "20%",
    height: 3,
    borderRadius: 2,
    backgroundColor: Colors.primary,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  infoTabOuter: {
    paddingHorizontal: 10,
    paddingTop: 12,
  },
  wideBanner: {
    width: "100%",
    borderRadius: 12,
    backgroundColor: "#0f172a",
  },
  infoCardWrap: {
    marginTop: 12,
  },
  infoCard: {
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  bodyHorizontalPad: {
    paddingHorizontal: 16,
  },
  trendingTitle: {
    marginTop: 24,
    marginBottom: 8,
    fontSize: 18,
    fontWeight: "800",
    color: Colors.text,
  },
  trendingLoading: {
    paddingVertical: 20,
    alignItems: "center",
  },
  trendingEmpty: {
    fontSize: 14,
    color: Colors.textMuted,
    paddingVertical: 8,
  },
  trendingList: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingHorizontal: 12,
    paddingVertical: 4,
    overflow: "hidden",
  },
  infoCardBody: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    gap: 10,
  },
  seriesTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.text,
    lineHeight: 24,
  },
  lead: {
    fontSize: 14,
    lineHeight: 21,
    color: Colors.textMuted,
    fontWeight: "500",
  },
  iconRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconRowText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.text,
  },
  metaMuted: {
    fontSize: 13,
    color: Colors.textMuted,
    fontWeight: "600",
  },
  para: { fontSize: 15, lineHeight: 22, color: Colors.textMuted },
  placeholderBlock: {
    paddingVertical: 8,
    gap: 8,
  },
  placeholderTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: Colors.text,
  },
  pointsUnavailable: { paddingVertical: 8 },
  teamsListContent: {
    flexGrow: 1,
    paddingBottom: 32,
    backgroundColor: Colors.background,
  },
  scheduleListContent: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 32,
    backgroundColor: Colors.screenMuted,
  },
  scheduleMatchCard: {
    marginBottom: 12,
  },
  scheduleEmptyWrap: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  scheduleEmptyImage: {
    width: 160,
    height: 120,
    marginBottom: 16,
  },
  scheduleEmptyTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: Colors.text,
    marginBottom: 8,
    textAlign: "center",
  },
  scheduleEmptySub: {
    fontSize: 14,
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: 20,
  },
  teamRowPressable: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.white,
  },
  teamRowLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minWidth: 0,
    marginRight: 8,
  },
  teamRowLogo: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: Colors.chipInactiveBg,
  },
  teamRowName: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
    color: Colors.text,
    minWidth: 0,
  },
  teamsEmptyWrap: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  teamsEmptyImage: {
    width: 160,
    height: 120,
    marginBottom: 16,
  },
  teamsEmptyTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: Colors.text,
    marginBottom: 8,
    textAlign: "center",
  },
  teamsEmptySub: {
    fontSize: 14,
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: 20,
  },
  venueListContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 32,
    flexGrow: 1,
  },
  venueCard: {
    marginBottom: 14,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#0f172a",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  venueCardClip: {
    overflow: "hidden",
    borderRadius: 16,
  },
  venueCardTextBlock: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: 16,
  },
  venueCardTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: Colors.white,
    marginBottom: 4,
    textShadowColor: "rgba(0,0,0,0.35)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  venueCardSub: {
    fontSize: 15,
    fontWeight: "500",
    color: "rgba(255,255,255,0.95)",
  },
  venueEmpty: {
    paddingVertical: 32,
    paddingHorizontal: 8,
    alignItems: "center",
  },
  retryBtn: {
    marginTop: 12,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
    backgroundColor: Colors.primary,
  },
  retryBtnText: {
    color: Colors.white,
    fontWeight: "700",
    fontSize: 14,
  },
  videoTabCenter: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  seriesVideoListContent: {
    paddingHorizontal: VIDEO_H_PAD,
    paddingTop: 12,
    paddingBottom: 32,
    flexGrow: 1,
    backgroundColor: Colors.screenMuted,
  },
  seriesVideoFeaturedOuter: {
    marginBottom: 18,
    marginTop:5
  },
  seriesVideoColumnWrap: {
    gap: VIDEO_GRID_GAP,
    marginBottom: 12,
  },
  seriesGridCardShell: {
    flex: 1,
    minWidth: 0,
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    overflow: "hidden",
    paddingBottom: 10,
    paddingHorizontal: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
});
const BrowseSeriesDetail = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<SeriesDetailStackParams>>();
  const route = useRoute<RouteProp<Params, "BrowseSeriesDetail">>();
  const series = route.params?.series ?? {};
  const { width: windowWidth } = useWindowDimensions();

  const [tab, setTab] = useState<DetailTab>("info");
  const tournamentKey = useMemo(() => tournamentKeyFromSeries(series), [series]);
  const {
    data: pointsPayload,
    isLoading: pointsLoading,
    isError: pointsError,
    refetch: refetchPoints,
  } = useGetTournamentsPointsTableDataQuery(tournamentKey, {
    skip: !tournamentKey || tab !== "point",
  });

  const {
    data: statsPayload,
    isLoading: statsLoading,
    isError: statsError,
    refetch: refetchStats,
  } = useGetTournamentsStatsDataQuery(tournamentKey, {
    skip: !tournamentKey || tab !== "statistics",
  });

  const {
    data: trendingPage,
    isLoading: trendingLoading,
    isFetching: trendingFetching,
  } = useGetCmsNewsFeedQuery(
    {
      tabId: TRENDING_NEWS_TAB_ID,
      page: 1,
      limit: TRENDING_NEWS_LIMIT,
    },
    { skip: tab !== "info" },
  );

  const {
    data: videosPage,
    isFetching: videosFetching,
    isError: videosError,
    isLoading: videosLoading,
    refetch: refetchVideos,
  } = useGetCmsVideosPageQuery(
    {
      page: 1,
      limit: SERIES_VIDEOS_LIMIT,
      category: SERIES_VIDEO_CATEGORY,
    },
    { skip: tab !== "videos" },
  );

  const {
    data: teamsPayload,
    isLoading: teamsLoading,
    isError: teamsError,
    refetch: refetchTeams,
  } = useGetAllTeamsByTournamentKeyQuery(tournamentKey, {
    skip: !tournamentKey || tab !== "teams",
  });

  const seriesTeamsList = useMemo(
    () => toSeriesTeamRows(teamsPayload),
    [teamsPayload],
  );

  const videoRows = useMemo(() => {
    const raw = videosPage?.videos ?? [];
    return raw.slice(0, SERIES_VIDEOS_LIMIT).map(cmsVideoToGridVideo);
  }, [videosPage?.videos]);

  const featuredVideo = videoRows[0] ?? null;
  const videoGridData = videoRows.length > 1 ? videoRows.slice(1) : [];

  const {
    data: venuesPayload,
    isLoading: venuesLoading,
    isError: venuesError,
    refetch: refetchVenues,
  } = useGetVenuesByTournamentQuery(
    {
      type: "venues",
      tournamentKey,
    },
    {
      skip: !tournamentKey || tab !== "venue",
    },
  );

  const {
    data: schedulePayload,
    isLoading: scheduleLoading,
    isFetching: scheduleFetching,
    isError: scheduleError,
    refetch: refetchSchedule,
  } = useGetAllMatchByTournamentKeyQuery(tournamentKey, {
    skip: !tournamentKey || tab !== "schedule",
  });

  const scheduleLiveMatches = useMemo(() => {
    const rows = scheduleMatchesArrayFromPayload(schedulePayload);
    const mapped = rows.map((m, i) => mapMixedMatchToLiveMatch(m, i));
    return [...mapped].sort(
      (a, b) => (a.groupDateSortMs ?? 0) - (b.groupDateSortMs ?? 0),
    );
  }, [schedulePayload]);

  const venuesList = useMemo(
    () => venuesArrayFromPayload(venuesPayload),
    [venuesPayload],
  );

  const venueListWidth = windowWidth - 32;

  const renderVenueItem: ListRenderItem<any> = useCallback(
    ({ item, index }) => (
      <SeriesVenueCard item={item} index={index} width={venueListWidth} />
    ),
    [venueListWidth],
  );

  const renderScheduleMatchItem: ListRenderItem<LiveMatch> = useCallback(
    ({ item }) => (
      <MatchTabCard
        item={item}
        showResultSummary={Boolean(item.resultMsg?.trim())}
        resultSummaryTone="default"
        containerStyle={styles.scheduleMatchCard}
      />
    ),
    [],
  );

  const trendingItems = useMemo(() => {
    const list = trendingPage?.articles ?? [];
    return list.slice(0, TRENDING_NEWS_LIMIT).map(cmsArticleToCompact);
  }, [trendingPage?.articles]);

  const openNewsDetail = useCallback(
    (articleId: string) => {
      navigation.navigate("NewsDetail", {
        tabId: TRENDING_NEWS_TAB_ID,
        articleId,
      });
    },
    [navigation],
  );

  const openVideoDetail = useCallback(
    (videoId: string) => {
      navigation.navigate("VideoDetail", {
        videoId,
        category: SERIES_VIDEO_CATEGORY,
      });
    },
    [navigation],
  );

  const openTeamDetail = useCallback(
    (team: Record<string, unknown>) => {
      navigation.navigate("BrowseTeamDetail", { team });
    },
    [navigation],
  );

  const renderSeriesTeamItem: ListRenderItem<SeriesTeamRow> = useCallback(
    ({ item }) => {
      const code =
        String(item.raw?.code ?? item.raw?.alternate_code ?? "").trim() ||
        undefined;
      const rowInner = (
        <>
          <View style={styles.teamRowLeft}>
            {item.hasApiFlag ? (
              <TeamFlagImage
                flagUri={item.flagUri}
                fallbackCode={code}
                style={styles.teamRowLogo}
              />
            ) : (
              <Image
                source={DUMMY_FLAG}
                style={styles.teamRowLogo}
                resizeMode="cover"
              />
            )}
            <Text style={styles.teamRowName} numberOfLines={2}>
              {item.name}
            </Text>
          </View>
          {item.hasApiFlag ? (
            <MaterialCommunityIcons
              name="chevron-right"
              size={22}
              color={Colors.textLight}
            />
          ) : null}
        </>
      );
      if (item.hasApiFlag) {
        return (
          <Pressable
            style={styles.teamRowPressable}
            onPress={() => openTeamDetail(item.raw)}
            accessibilityRole="button"
            accessibilityLabel={item.name}
          >
            {rowInner}
          </Pressable>
        );
      }
      return <View style={styles.teamRowPressable}>{rowInner}</View>;
    },
    [openTeamDetail],
  );

  const renderSeriesVideoGridItem: ListRenderItem<GridVideo> = useCallback(
    ({ item }) => (
      <View style={styles.seriesGridCardShell}>
        <VideoGridCard
          item={item}
          onPress={() => openVideoDetail(item.id)}
        />
      </View>
    ),
    [openVideoDetail],
  );

  const videoListHeader = useMemo(() => {
    if (!featuredVideo) return null;
    return (
      <View style={styles.seriesVideoFeaturedOuter}>
        <Text style={{fontSize:16, fontWeight:"bold", color:Colors.text , marginBottom:5}}>Latest Videos</Text>
        <FeaturedVideoCard
          item={gridVideoToFeatured(featuredVideo)}
          onPress={() => openVideoDetail(featuredVideo.id)}
        />
      </View>
    );
  }, [featuredVideo, openVideoDetail]);

  const title =
    String(
      series?.name ||
        series?.title ||
        series?.short_name ||
        series?.tournament_name ||
        "Series",
    ).trim() || "Series";

  /** Content width with `paddingHorizontal: 10` on the info column */
  const infoContentWidth = windowWidth - 20;
  const bannerHeight = infoContentWidth / 3;

  useEffect(() => {
    navigation.setOptions({ title: "Series Detail" });
  }, [navigation]);

  const infoCard = useMemo(() => {
    const short = seriesShortLabel(series) || title;
    const dates = dateRangeForSeries(series);
    const genderPhrase = genderSeriesPhrase(series);
    const fmt = formatsLine(series);
    const compName =
      series?.competition && typeof series.competition === "object"
        ? String(
            (series.competition as { name?: string }).name ?? "",
          ).trim()
        : "";
    const statusHint =
      String(series?.status ?? series?.approval_status ?? "")
        .trim() || "Approved";

    const lead = `${short} is ${genderPhrase}, scheduled ${dates}${
      compName ? `, under the ${compName} competition` : ""
    }. Organized under ${statusHint} status.`;

    return (
      <View style={styles.infoCard}>
        <View style={styles.infoCardBody}>
          <Text style={styles.seriesTitle} selectable>
            {title}
          </Text>
          <Text style={styles.lead}>{lead}</Text>
          <View style={styles.iconRow}>
            <MaterialCommunityIcons
              name="account-group-outline"
              size={18}
              color={Colors.textMuted}
            />
            <Text style={styles.iconRowText} numberOfLines={2}>
              {short}
            </Text>
          </View>
          {fmt ? (
            <Text style={styles.metaMuted}>Formats: {fmt}</Text>
          ) : null}
          <Text style={styles.para}>
            This tournament features competitive matches and showcases top-level
            cricket talent.
          </Text>
        </View>
      </View>
    );
  }, [series, title]);

  const scheduleListEmpty = !tournamentKey ? (
    <View style={styles.scheduleEmptyWrap}>
      <Text style={styles.para}>
        This series has no tournament key, so the schedule cannot be loaded.
      </Text>
    </View>
  ) : scheduleError ? (
    <View style={styles.scheduleEmptyWrap}>
      <Text style={styles.para}>Could not load schedule.</Text>
      <Pressable style={styles.retryBtn} onPress={() => void refetchSchedule()}>
        <Text style={styles.retryBtnText}>Retry</Text>
      </Pressable>
    </View>
  ) : scheduleLoading ? (
    <View style={styles.scheduleEmptyWrap}>
      <ActivityIndicator color={Colors.primary} />
    </View>
  ) : (
    <View style={styles.scheduleEmptyWrap}>
      <Image
        source={TEAMS_EMPTY_OBJECT}
        style={styles.scheduleEmptyImage}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
      />
      <Text style={styles.scheduleEmptyTitle}>No matches scheduled</Text>
      <Text style={styles.scheduleEmptySub}>
        Fixtures for this tournament will appear here when available.
      </Text>
    </View>
  );

  const statisticsBody = (
    <SeriesStatisticsPanel
      tournamentKey={tournamentKey ?? ""}
      statsData={statsPayload}
      statsLoading={statsLoading}
      statsError={statsError}
      onRetry={() => void refetchStats()}
      seriesName={title}
      seriesDatesLine={dateRangeForSeries(series)}
    />
  );

  const pointBody = !tournamentKey ? (
    <View style={styles.pointsUnavailable}>
      <Text style={styles.para}>
        This series has no tournament key, so the points table cannot be loaded.
      </Text>
    </View>
  ) : (
    <TournamentPointsTable
      payload={pointsPayload}
      isLoading={pointsLoading}
      isError={pointsError}
      onRetry={refetchPoints}
      tournamentKey={tournamentKey}
      emptyMessage="No standings published for this tournament yet."
      unavailableMessage="Could not load the points table."
    />
  );

  const teamsListEmpty = !tournamentKey ? (
    <View style={styles.teamsEmptyWrap}>
      <Text style={styles.para}>
        This series has no tournament key, so teams cannot be loaded.
      </Text>
    </View>
  ) : teamsError ? (
    <View style={styles.teamsEmptyWrap}>
      <Text style={styles.para}>Could not load teams.</Text>
      <Pressable style={styles.retryBtn} onPress={() => void refetchTeams()}>
        <Text style={styles.retryBtnText}>Retry</Text>
      </Pressable>
    </View>
  ) : teamsLoading ? (
    <View style={styles.teamsEmptyWrap}>
      <ActivityIndicator color={Colors.primary} />
    </View>
  ) : (
    <View style={styles.teamsEmptyWrap}>
      <Image
        source={TEAMS_EMPTY_OBJECT}
        style={styles.teamsEmptyImage}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
      />
      <Text style={styles.teamsEmptyTitle}>No team available</Text>
      <Text style={styles.teamsEmptySub}>
        Teams for this tournament will appear here when the API returns data.
      </Text>
    </View>
  );

  const photosBody = (
    <View style={styles.placeholderBlock}>
      <Text style={styles.placeholderTitle}>Photos</Text>
      <Text style={styles.para}>
        Series photo galleries will appear here when available.
      </Text>
    </View>
  );

  const venueListEmpty = !tournamentKey ? (
    <View style={styles.venueEmpty}>
      <Text style={styles.para}>
        This series has no tournament key, so venues cannot be loaded.
      </Text>
    </View>
  ) : venuesError ? (
    <View style={styles.venueEmpty}>
      <Text style={styles.para}>Could not load venues.</Text>
      <Pressable style={styles.retryBtn} onPress={() => void refetchVenues()}>
        <Text style={styles.retryBtnText}>Retry</Text>
      </Pressable>
    </View>
  ) : venuesLoading ? (
    <View style={styles.venueEmpty}>
      <ActivityIndicator color={Colors.primary} />
    </View>
  ) : (
    <View style={styles.venueEmpty}>
      <Text style={styles.para}>No venues listed for this tournament yet.</Text>
    </View>
  );

  const body =
    tab === "info"
      ? null
      : tab === "schedule"
        ? null
        : tab === "point"
          ? pointBody
          : tab === "statistics"
            ? statisticsBody
          : tab === "teams"
            ? null
            : tab === "photos"
              ? photosBody
              : tab === "videos"
                ? null
                : null;

  return (
    <SafeAreaView style={styles.safe} edges={["bottom", "left", "right"]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabBarScrollOuter}
        contentContainerStyle={styles.tabBarScroll}
      >
        {TABS.map((t) => {
          const on = t.id === tab;
          return (
            <Pressable
              key={t.id}
              style={styles.tabBtn}
              onPress={() => setTab(t.id)}
            >
              <Text style={[styles.tabLabel, on && styles.tabLabelOn]}>
                {t.label}
              </Text>
              {on ? <View style={styles.tabUnderline} /> : null}
            </Pressable>
          );
        })}
      </ScrollView>
      {tab === "venue" ? (
        <FlatList
          data={venuesList}
          keyExtractor={(item, index) => venueRowKey(item, index)}
          renderItem={renderVenueItem}
          contentContainerStyle={styles.venueListContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={venueListEmpty}
        />
      ) : tab === "teams" ? (
        <FlatList
          data={seriesTeamsList}
          keyExtractor={(item) => item.id}
          renderItem={renderSeriesTeamItem}
          contentContainerStyle={styles.teamsListContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={teamsListEmpty}
        />
      ) : tab === "schedule" ? (
        <FlatList
          data={scheduleLiveMatches}
          keyExtractor={(item) => item.id}
          renderItem={renderScheduleMatchItem}
          contentContainerStyle={styles.scheduleListContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={scheduleListEmpty}
          refreshControl={
            <RefreshControl
              refreshing={
                scheduleFetching && scheduleLiveMatches.length > 0
              }
              onRefresh={() => void refetchSchedule()}
              colors={[Colors.primary]}
              tintColor={Colors.primary}
            />
          }
        />
      ) : tab === "videos" ? (
        videosLoading && videoRows.length === 0 ? (
          <View style={styles.videoTabCenter}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : videosError && videoRows.length === 0 ? (
          <View style={styles.videoTabCenter}>
            <Text style={styles.para}>Could not load videos.</Text>
            <Pressable
              style={styles.retryBtn}
              onPress={() => void refetchVideos()}
            >
              <Text style={styles.retryBtnText}>Retry</Text>
            </Pressable>
          </View>
        ) : videoRows.length === 0 ? (
          <View style={styles.videoTabCenter}>
            <Text style={styles.para}>No videos in this category yet.</Text>
          </View>
        ) : (
          <FlatList
            data={videoGridData}
            keyExtractor={(item) => item.id}
            renderItem={renderSeriesVideoGridItem}
            numColumns={2}
            key="browse-series-videos"
            ListHeaderComponent={videoListHeader}
            ListEmptyComponent={null}
            columnWrapperStyle={styles.seriesVideoColumnWrap}
            contentContainerStyle={styles.seriesVideoListContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={videosFetching && videoRows.length > 0}
                onRefresh={() => void refetchVideos()}
                colors={[Colors.primary]}
                tintColor={Colors.primary}
              />
            }
          />
        )
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {tab === "info" ? (
            <View style={styles.infoTabOuter}>
              <Image
                source={SERIES_BANNER}
                style={[styles.wideBanner, { height: bannerHeight }]}
                resizeMode="cover"
                accessibilityIgnoresInvertColors
              />
              <View style={styles.infoCardWrap}>{infoCard}</View>
              <Text style={styles.trendingTitle}>Trending News</Text>
              {trendingLoading || trendingFetching ? (
                <View style={styles.trendingLoading}>
                  <ActivityIndicator color={Colors.primary} />
                </View>
              ) : trendingItems.length === 0 ? (
                <Text style={styles.trendingEmpty}>
                  No trending stories right now.
                </Text>
              ) : (
                <View style={styles.trendingList}>
                  {trendingItems.map((item, index) => (
                    <SmallNewsItem
                      key={item.id}
                      item={item}
                      isLast={index === trendingItems.length - 1}
                      onPress={() => openNewsDetail(item.id)}
                    />
                  ))}
                </View>
              )}
            </View>
          ) : (
            <View style={styles.bodyHorizontalPad}>{body}</View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

export default BrowseSeriesDetail;
