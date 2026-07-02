import React, { useCallback, useMemo } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { Colors } from "../../../Theme/colors";
import {
  useGetAllMatchByTeamKeyQuery,
  useGetAllTeamsQuery,
} from "../../../redux/match/matchApi";
import {
  type CmsNewsArticleDto,
  useGetCmsNewsFeedQuery,
} from "../../../redux/photosNewsVideos/photosNewsVideosApi";
import MatchTabCard from "../../BottomScreens/Home/components/MatchTabCard";
import { TeamFlagImage } from "../../BottomScreens/Home/components/TeamFlagImage";
import type { LiveMatch } from "../../BottomScreens/Home/components/LiveMatchCard";
import {
  extractTeamFlagUri,
  mapMixedMatchToLiveMatch,
} from "../../BottomScreens/Home/mapMixedMatchToLiveMatch";
import { cmsArticleToCompact } from "../News/cmsNewsMappers";
import type { NewsDetailParams } from "../News/components/Newsdetail";
import SmallNewsItem from "../News/components/SmallNewsItem";

type Params = {
  BrowseTeamDetail: {
    team: Record<string, unknown>;
  };
};

const NEWS_TAB_ID = "all";
const NEWS_FETCH_LIMIT = 40;
const NEWS_SHOW_COUNT = 5;

function pickTeamNewsArticles(
  list: CmsNewsArticleDto[],
  teamName: string,
  max: number,
): CmsNewsArticleDto[] {
  const tokens = teamName
    .toLowerCase()
    .split(/\s+/)
    .map((s) => s.replace(/[^a-z0-9]/g, ""))
    .filter((s) => s.length > 2);
  const haystack = (a: CmsNewsArticleDto) =>
    `${a.title ?? ""} ${(a.tags ?? []).join(" ")} ${a.content ?? ""}`.toLowerCase();
  const matches = (a: CmsNewsArticleDto) =>
    tokens.length === 0 ? false : tokens.some((t) => haystack(a).includes(t));
  const related = list.filter(matches);
  const rest = list.filter((a) => !matches(a));
  const merged = [...related, ...rest];
  return merged.slice(0, max);
}

function extractMatchesPayload(data: unknown): Record<string, unknown>[] {
  if (!data) return [];
  if (Array.isArray(data)) return data as Record<string, unknown>[];
  const o = data as Record<string, unknown>;
  if (Array.isArray(o.matches)) return o.matches as Record<string, unknown>[];
  if (Array.isArray(o.data)) return o.data as Record<string, unknown>[];
  if (Array.isArray(o.items)) return o.items as Record<string, unknown>[];
  return [];
}

function extractTeamsDirectoryPayload(input: unknown): Record<string, unknown>[] {
  if (!input) return [];
  if (Array.isArray(input)) return input as Record<string, unknown>[];
  if (typeof input === "object" && input !== null) {
    const o = input as Record<string, unknown>;
    if (Array.isArray(o.teams)) return o.teams as Record<string, unknown>[];
    if (Array.isArray(o.data)) return o.data as Record<string, unknown>[];
    if (Array.isArray(o.items)) return o.items as Record<string, unknown>[];
  }
  return [];
}

/** Lowercased team `key` → best flag/logo URL from browse-teams directory. */
function buildTeamKeyToFlagUrl(payload: unknown): Map<string, string> {
  const map = new Map<string, string>();
  for (const t of extractTeamsDirectoryPayload(payload)) {
    const key = String(t.key ?? t.team_key ?? t._id ?? t.id ?? "").trim();
    if (!key) continue;
    const uri = extractTeamFlagUri(t);
    if (uri) map.set(key.toLowerCase(), uri);
  }
  return map;
}

/** Fill missing `flagImage` on each side using global team list + selected team from route. */
function enrichLiveMatchFlagsForTeamDetail(
  live: LiveMatch,
  byTeamKey: Map<string, string>,
  routeTeam: Record<string, unknown>,
  routeFlagUrl: string,
): LiveMatch {
  const routeKey = String(
    routeTeam.key ?? routeTeam.team_key ?? routeTeam._id ?? routeTeam.id ?? "",
  )
    .trim()
    .toLowerCase();
  const routeCode = String(routeTeam.code ?? routeTeam.alternate_code ?? "")
    .trim()
    .toUpperCase();

  const fillSide = (
    side: LiveMatch["teamA"],
    sideKey: string | undefined,
  ): LiveMatch["teamA"] => {
    let flag = side.flagImage?.trim();
    const sk = sideKey?.trim().toLowerCase();
    if (!flag && sk && byTeamKey.has(sk)) flag = byTeamKey.get(sk);
    if (!flag && routeFlagUrl && routeKey && sk && sk === routeKey) {
      flag = routeFlagUrl;
    }
    if (
      !flag &&
      routeFlagUrl &&
      routeCode &&
      String(side.code ?? "").trim().toUpperCase() === routeCode
    ) {
      flag = routeFlagUrl;
    }
    return { ...side, ...(flag ? { flagImage: flag } : {}) };
  };

  return {
    ...live,
    teamA: fillSide(live.teamA, live.team1Key),
    teamB: fillSide(live.teamB, live.team2Key),
  };
}

function isRecentResult(m: LiveMatch): boolean {
  const api = (m.apiStatus ?? "").toLowerCase();
  if (api === "completed" || api === "finished") return true;
  return Boolean(m.resultMsg?.trim());
}

function readTeamStr(team: Record<string, unknown>, ...keys: string[]): string {
  for (const k of keys) {
    const v = team[k];
    if (typeof v === "string" && v.trim()) return v.trim();
    if (v && typeof v === "object" && v !== null) {
      const o = v as Record<string, unknown>;
      const n = String(o.name ?? o.full_name ?? o.player_name ?? "").trim();
      if (n) return n;
    }
  }
  return "";
}

function readRank(team: Record<string, unknown>, formatKey: string): string {
  const rankings = team.rankings;
  if (rankings && typeof rankings === "object" && !Array.isArray(rankings)) {
    const r = rankings as Record<string, unknown>;
    const v =
      r[formatKey] ??
      r[formatKey.toUpperCase()] ??
      r[`${formatKey}_rank`];
    if (v != null && String(v).trim()) return `#${String(v).trim()}`;
  }
  const alt =
    team[`${formatKey}_ranking`] ??
    team[`icc_${formatKey}_rank`] ??
    team[`${formatKey}_rank`];
  if (alt != null && String(alt).trim()) return `#${String(alt).trim()}`;
  return "";
}

function SectionHeader({ title }: { title: string }) {
  return (
    <View style={styles.sectionHeaderRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );
}


const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.screenMuted,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 32,
  },
  aboutHeading: {
    fontSize: 22,
    fontWeight: "800",
    color: Colors.text,
    marginBottom: 16,
  },
  identityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 14,
  },
  flagMd: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
  },
  identityName: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.primary,
    flex: 1,
  },
  quickFacts: {
    gap: 10,
    marginBottom: 14,
  },
  quickFact: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  quickFactText: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.text,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    color: Colors.textMuted,
  },
  descriptionMuted: {
    fontSize: 14,
    lineHeight: 21,
    color: Colors.textLight,
    fontStyle: "italic",
  },
  sectionSpacer: {
    height: 24,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: Colors.text,
  },
  matchCardColumn: {
    width: "100%",
    gap: 12,
  },
  matchCardVertical: {
    width: "100%",
    marginRight: 0,
    marginBottom: 0,
  },
  matchesLoading: {
    paddingVertical: 24,
    alignItems: "center",
  },
  inlineHint: {
    fontSize: 14,
    color: Colors.textMuted,
    paddingVertical: 8,
  },
  newsListCard: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
});
const BrowseTeamDetail = () => {
  const route = useRoute<RouteProp<Params, "BrowseTeamDetail">>();
  const navigation =
    useNavigation<NativeStackNavigationProp<NewsDetailParams>>();
  const team = (route.params?.team ?? {}) as Record<string, unknown>;

  const teamKey = String(
    team.key ?? team.team_key ?? team._id ?? team.id ?? "",
  ).trim();

  const name =
    readTeamStr(team, "alternate_name", "name", "full_name", "team_name") ||
    "Team";

  const imageUrl =
    (typeof team.flag_image === "string" && team.flag_image.trim()) ||
    (typeof team.logo_url === "string" && team.logo_url.trim()) ||
    (typeof team.logo === "string" && team.logo.trim()) ||
    (typeof team.image_url === "string" && team.image_url.trim()) ||
    (typeof team.team_logo === "string" && team.team_logo.trim()) ||
    "";

  const teamFlagFallbackCode =
    (typeof team.code === "string" && team.code.trim()) ||
    (typeof team.alternate_code === "string" && team.alternate_code.trim()) ||
    "";

  const description =
    readTeamStr(team, "description", "about", "team_profile", "bio", "overview") ||
    "";

  const captain = readTeamStr(
    team,
    "captain_name",
    "captain_full_name",
    "captain",
  );

  const iccRankDisplay = (() => {
    const r =
      readRank(team, "test") ||
      readRank(team, "odi") ||
      readRank(team, "t20") ||
      readRank(team, "t20i");
    if (r) return r;
    const raw = readTeamStr(team, "icc_rank", "ranking_display");
    if (raw && !raw.startsWith("#")) return `#${raw}`;
    return raw;
  })();

  const {
    data: allMatchesData,
    isLoading: matchesLoading,
    isError: matchesError,
  } = useGetAllMatchByTeamKeyQuery(teamKey, {
    skip: !teamKey,
  });

  const { data: allTeamsPayload } = useGetAllTeamsQuery({});

  const teamKeyFlagIndex = useMemo(
    () => buildTeamKeyToFlagUrl(allTeamsPayload),
    [allTeamsPayload],
  );

  const {
    data: cmsNewsPage,
    isLoading: newsLoading,
    isFetching: newsFetching,
    isError: newsError,
  } = useGetCmsNewsFeedQuery({
    tabId: NEWS_TAB_ID,
    page: 1,
    limit: NEWS_FETCH_LIMIT,
  });

  const cmsNewsList = cmsNewsPage?.articles ?? [];

  const teamNewsArticles = useMemo(
    () => pickTeamNewsArticles(cmsNewsList, name, NEWS_SHOW_COUNT),
    [cmsNewsList, name],
  );

  const openNewsDetail = useCallback(
    (articleId: string) => {
      navigation.navigate("NewsDetail", {
        tabId: NEWS_TAB_ID,
        articleId,
      });
    },
    [navigation],
  );

  const { upcomingMatches, recentResults } = useMemo(() => {
    const raw = extractMatchesPayload(allMatchesData);
    const liveList: LiveMatch[] = raw.map((m, i) => {
      const live = mapMixedMatchToLiveMatch(m, i);
      return enrichLiveMatchFlagsForTeamDetail(
        live,
        teamKeyFlagIndex,
        team,
        imageUrl,
      );
    });
    const upcoming = liveList
      .filter((m) => !isRecentResult(m))
      .sort(
        (a, b) =>
          (a.groupDateSortMs ?? 0) - (b.groupDateSortMs ?? 0),
      );
    const recent = liveList
      .filter((m) => isRecentResult(m))
      .sort(
        (a, b) =>
          (b.groupDateSortMs ?? 0) - (a.groupDateSortMs ?? 0),
      );
    return { upcomingMatches: upcoming, recentResults: recent };
  }, [allMatchesData, teamKeyFlagIndex, team, imageUrl]);

  /** Hide “Recent results” header (and block) when there is nothing to show after load. */
  const showRecentResultsBlock =
    Boolean(teamKey) &&
    (matchesLoading || matchesError || recentResults.length > 0);

  return (
    <SafeAreaView style={styles.safe} edges={["bottom", "left", "right"]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
      >
        <Text style={styles.aboutHeading}>About {name}</Text>

        <View style={styles.identityRow}>
          <TeamFlagImage
            flagUri={imageUrl || undefined}
            fallbackCode={teamFlagFallbackCode || undefined}
            style={styles.flagMd}
          />
          <Text style={styles.identityName}>{name}</Text>
        </View>

        <View style={styles.quickFacts}>
          {iccRankDisplay ? (
            <View style={styles.quickFact}>
              <MaterialCommunityIcons
                name="trophy-outline"
                size={18}
                color={Colors.textMuted}
              />
              <Text style={styles.quickFactText}>
                ICC rank {iccRankDisplay}
              </Text>
            </View>
          ) : null}
          {captain ? (
            <View style={styles.quickFact}>
              <MaterialCommunityIcons
                name="account-outline"
                size={18}
                color={Colors.textMuted}
              />
              <Text style={styles.quickFactText}>Captain: {captain}</Text>
            </View>
          ) : null}
        </View>

        {/* {description ? (
          <Text style={styles.description}>{description}</Text>
        ) : (
          <Text style={styles.descriptionMuted}>
            Team profile and history will appear here when available from the
            API.
          </Text>
        )} */}

        <View style={styles.sectionSpacer} />
        <SectionHeader title="Upcoming matches" />
        {!teamKey ? (
          <Text style={styles.inlineHint}>Missing team key for fixtures.</Text>
        ) : matchesLoading ? (
          <View style={styles.matchesLoading}>
            <ActivityIndicator color={Colors.primary} />
          </View>
        ) : matchesError ? (
          <Text style={styles.inlineHint}>Could not load fixtures.</Text>
        ) : upcomingMatches.length === 0 ? (
          <Text style={styles.inlineHint}>No upcoming matches.</Text>
        ) : (
          <View style={styles.matchCardColumn}>
            {upcomingMatches.map((item) => (
              <MatchTabCard
                key={item?.id}
                item={item}
                headerLayout="dateVsFormat"
                containerStyle={styles.matchCardVertical}
              />
            ))}
          </View>
        )}

        {showRecentResultsBlock ? (
          <>
            <View style={styles.sectionSpacer} />
            <SectionHeader title="Recent results" />
            {matchesLoading ? (
              <View style={styles.matchesLoading}>
                <ActivityIndicator color={Colors.primary} />
              </View>
            ) : matchesError ? (
              <Text style={styles.inlineHint}>Could not load results.</Text>
            ) : (
              <View style={styles.matchCardColumn}>
                {recentResults.map((item) => (
                  <MatchTabCard
                    key={item.id}
                    item={item}
                    headerLayout="dateVsFormat"
                    showResultSummary
                    containerStyle={styles.matchCardVertical}
                  />
                ))}
              </View>
            )}
          </>
        ) : null}

        <View style={styles.sectionSpacer} />
        <SectionHeader title="Latest news" />
        {newsLoading || newsFetching ? (
          <View style={styles.matchesLoading}>
            <ActivityIndicator color={Colors.primary} />
          </View>
        ) : newsError ? (
          <Text style={styles.inlineHint}>Could not load news.</Text>
        ) : teamNewsArticles.length === 0 ? (
          <Text style={styles.inlineHint}>No news available.</Text>
        ) : (
          <View style={styles.newsListCard}>
            {teamNewsArticles.map((article, index) => (
              <SmallNewsItem
                key={article._id}
                item={cmsArticleToCompact(article)}
                isLast={index === teamNewsArticles.length - 1}
                onPress={() => openNewsDetail(article._id)}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

export default BrowseTeamDetail;
