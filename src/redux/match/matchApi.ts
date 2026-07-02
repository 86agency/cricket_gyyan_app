import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { REDUX_CONFIG } from "../config";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: `${REDUX_CONFIG.STEM_BASE_URL}/`,
});

export const matchApi = createApi({
  reducerPath: "matchApi",
  baseQuery: rawBaseQuery,
  refetchOnFocus: true,
  refetchOnReconnect: true,
  keepUnusedDataFor: 60,

  endpoints: (builder) => ({
    getMatchData: builder.query<any, void>({
      query: () => "match",
      transformResponse: (response: any) => response?.data,
    }),

    getMatchDataById: builder.query({
      query: (matchKey) => `match/${matchKey}`,
      transformResponse: (response) => response?.data,
    }),
    getTournamentData: builder.query({
      query: () => `tournament`,
      transformResponse: (response) => response?.data,
    }),
    getTournamentsPointsTableData: builder.query({
      query: (tournamentKey) =>
        `tournament/point-table?tournamentKey=${encodeURIComponent(tournamentKey)}`,
      transformResponse: (response) => response?.data,
    }),
    getTournamentsStatsData: builder.query({
      query: (tournamentKey) =>
        `tournament/stats?tournamentKey=${tournamentKey}`,
      transformResponse: (response) => response?.data,
    }),
    getBallByBall: builder.query({
      query: (matchKey) => `match/ball-by-ball?matchKey=${matchKey}`,
      transformResponse: (response) => response?.data,
    }),
    getVenuesByTournament: builder.query({
      query: ({ type, tournamentKey }) =>
        `tournament/${type}?tournamentKey=${tournamentKey}`,
      transformResponse: (response) => response?.data,
    }),

    getPlayersByTeams: builder.query<any, string[]>({
      query: (teams) => {
        const teamParam =
          Array.isArray(teams) && teams.length > 0
            ? `?team=${encodeURIComponent(JSON.stringify(teams))}`
            : "?team=";

        return `player${teamParam}`;
      },
      transformResponse: (response: any) => response?.data,
    }),
    getScoreboard: builder.query({
      query: (matchKey) => `match/scoreboard?matchKey=${matchKey}`,
      transformResponse: (response: any) => response?.data,
    }),
    getTournamentList: builder.query({
      query: () => "tournament/list",
    }),
    getAllTeamsByTournamentKey: builder.query({
      query: (tournamentKey: string) => `teams?tournamentKey=${tournamentKey}`,
      transformResponse: (response: { data: any }) => response.data,
    }),
    getAllMatchByTournamentKey: builder.query({
      query: (tournamentKey: string) => `match?tournamentKey=${tournamentKey}`,
      transformResponse: (response: { data: any }) => response.data,
    }),
    getAllPlayerAccordingToTeams: builder.query({
      query: ({
        teamIds,
        tournamentKey,
      }: {
        teamIds: string[];
        tournamentKey: string;
      }) =>
        `/player?team=${encodeURIComponent(
          JSON.stringify(teamIds),
        )}&tournament_key=${encodeURIComponent(tournamentKey)}`,
      transformResponse: (response: { data: any }) => response.data,
    }),
    getAllArchiveTournamentMatches: builder.query({
      query: () => `/tournament/archived/by-format`,
      transformResponse: (response: { data: any }) => response.data,
    }),
    getAllSeries: builder.query<
      any,
      { status: "upcoming" | "ongoing" | "completed" }
    >({
      query: ({ status }) =>
        `tournament?status=${encodeURIComponent(status)}`,
      transformResponse: (response: { data: any }) => response?.data,
    }),
    getAllMatchSchedules: builder.query<
      Record<string, unknown>[],
      { pageNo: number; limit?: number; category: string }
    >({
      query: ({ pageNo, limit = 12, category }) => {
        const page = Math.max(1, Math.floor(pageNo));
        return `match/schedules?page=${page}&limit=${limit}&category=${encodeURIComponent(
          category,
        )}`;
      },
      transformResponse: (response: unknown): Record<string, unknown>[] => {
        const root = response as { data?: unknown };
        const d = root?.data ?? response;
        if (Array.isArray(d)) return d as Record<string, unknown>[];
        if (d && typeof d === "object") {
          const o = d as Record<string, unknown>;
          const keys = [
            "matches",
            "list",
            "items",
            "records",
            "schedule",
            "data",
          ] as const;
          for (const k of keys) {
            const v = o[k];
            if (Array.isArray(v)) return v as Record<string, unknown>[];
          }
        }
        return [];
      },
    }),
    getTournamentDataByKey: builder.query({
      query: (tournamentKey: string) => `tournament/${tournamentKey}`,
      transformResponse: (response: any) =>
        response?.data?.tournament ||
        response?.data ||
        response?.item?.tournament ||
        response?.item ||
        null,
    }),

    getAllTeams: builder.query({
      query: () => `teams`,
      transformResponse: (response: { data: any }) => response?.data,
    }),
    browsePlayers: builder.query({
      query: (search: string) =>
        `player/browse?search=${encodeURIComponent(search)}`,
      transformResponse: (response: { data: any }) => response?.data?.players,
    }),
    getTrendingPlayers: builder.query({
      query: () => `player/trending`,
      transformResponse: (response: { data: any }) => response?.data,
    }),
    getAllMatchByTeamKey: builder.query({
      query: (teamKey: string) => `/teams/matches?teamKey=${teamKey}`,
      transformResponse: (response: { data: any }) => response.data,
    }),
    getAllVenueByTeamKey: builder.query({
      query: (teamKey: string) => `/teams/venues?teamKey=${teamKey}`,
      transformResponse: (response: { data: any }) => response.data,
    }),
    getTeamStats: builder.query<any, string>({
      query: (teamKey) => `/stats/team-player-stats?teamKey=${teamKey}`,
      transformResponse: (response: any) => response?.data,
    }),
    getTeamPlayers: builder.query<any, string>({
      query: (teamKey) =>
        `/player?team=${encodeURIComponent(JSON.stringify(teamKey))}`,
      transformResponse: (response: any) => response?.data || [],
    }),

    /** Same STEM path as web `Cricket_Gyan_Frontened` `playerApi.getPlayerById`. */
    getPlayerById: builder.query<unknown, string>({
      query: (playerKey) =>
        `player/details/${encodeURIComponent(playerKey)}`,
      transformResponse: (response: unknown) => {
        const r = response as { data?: unknown };
        return r?.data ?? response;
      },
    }),

    getMixedMatches: builder.query<any, void>({
      query: () => `match/mix-matches`,
      transformResponse: (response: any) => response?.data || [],
    }),


    getAllMatchPartnerships: builder.query({
      query: (matchKey: string) => `/stats/partnerships?matchKey=${matchKey}`,
      transformResponse: (response: { data: any }) => response.data,
    }),
    getAllMatchRunRate: builder.query({
      query: (matchKey: string) => `/stats/run-rate?matchKey=${matchKey}`,
      transformResponse: (response: { data: any }) => response.data,
    }),
      
    getAllMatchManhattan: builder.query({
      query: (matchKey: string) => `/stats/manhattan?matchKey=${matchKey}`,
      transformResponse: (response: { data: any }) => response.data,
    }),
  
    getAllMatchWorm: builder.query({
      query: (matchKey: string) => `/stats/worm?matchKey=${matchKey}`,
      transformResponse: (response: { data: any }) => response.data,
    }),
    getRanking: builder.query<
      any,
      { tab: string; format: string; gender: string }
    >({
      query: ({ tab, format, gender }) => {
        const f = format.trim().toLowerCase();
        /** UI chips use ODI/T20/TEST; rankings API expects `oneday` for one-day. */
        const formatForApi =
          f === "odi" ? "oneday" : f === "t20" ? "t20" : f === "test" ? "test" : f;
        const genderParam = gender.toLowerCase();

        if (tab === "Teams") {
          return `rankings/teams?format=${formatForApi}&gender=${genderParam}`;
        }

        const roleMap: Record<string, string> = {
          Batting: "batsman",
          Bowling: "bowler",
          "All Rounder": "all_rounder",
        };

        const role = roleMap[tab];
        return `rankings/players?format=${formatForApi}&gender=${genderParam}&role=${role}`;
      },

      transformResponse: (res: any) => res?.data,
    }),



    getAllTournaments: builder.query<any, void>({
      query: () => `tournament/all`,
      transformResponse: (response: { data: any }) => response.data,
    }),
  }),
});

export const {
  useGetMatchDataQuery,
  useGetMatchDataByIdQuery,
  useGetPlayersByTeamsQuery,
  useGetTournamentDataQuery,
  useGetTournamentsPointsTableDataQuery,
  useGetBallByBallQuery,
  useGetTournamentsStatsDataQuery,
  useGetVenuesByTournamentQuery,
  useGetScoreboardQuery,
  useGetTournamentListQuery,
  useGetAllTeamsByTournamentKeyQuery,
  useGetAllMatchByTournamentKeyQuery,
  useGetAllPlayerAccordingToTeamsQuery,
  useGetAllArchiveTournamentMatchesQuery,
  useGetAllSeriesQuery,
  useGetAllTeamsQuery,
  useBrowsePlayersQuery,
  useGetTrendingPlayersQuery,
  useGetTournamentDataByKeyQuery,
  useGetAllMatchByTeamKeyQuery,
  useGetAllVenueByTeamKeyQuery,
  useGetTeamStatsQuery,
  useGetTeamPlayersQuery,
  useGetPlayerByIdQuery,
  useGetMixedMatchesQuery,
  useGetRankingQuery,
  useGetAllMatchSchedulesQuery,
  useGetAllMatchPartnershipsQuery,
  useGetAllMatchRunRateQuery,
  useGetAllMatchManhattanQuery,
  useGetAllMatchWormQuery,
  useGetAllTournamentsQuery,
} = matchApi;
