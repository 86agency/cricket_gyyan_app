import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSelector } from "react-redux";
import type {
  BallByBallData,
  CurrentScoreCardData,
} from "../../../../../utils/types";
import type { RootState } from "../../../../../redux/store/store";
import type { LiveMatch } from "../../components/LiveMatchCard";
import { Colors } from "../../../../../Theme/colors";
import { inningLetterForInningsBlob, pickInningsForCrr } from "../matchMappers";
import { CustomScoreCard } from "./CustomScoreCard";
import { MobileBattingSection } from "./MobileBattingScoreTable";
import { SummaryBand } from "./SummaryBand";
import {
  battingRowToMobileBattingRow,
  bowlingRowToCricRow,
  fowRowsForTable,
  formatExtrasLine,
  formatInningsTotalLine,
  getBattingRowsForInnings,
  getBowlingRowsForInnings,
  getChronologicalInnings,
  getDidNotBatLabels,
  getFallOfWicketsRows,
  getInningsCaptainKeeperKeys,
  getPlaceholderMobileBattingRows,
  getPowerplayRows,
  getScoreBreakupRows,
  getTeamLabelForInnings,
  inningHasScorecardContent,
  sortBattingRowsByOrder,
  sortMobileRowsByOrder,
  matchDetailBattingToMobileRow,
  matchDetailFallRowsToFowTable,
  type MatchDetailFallEntry,
} from "./scorecardData";
import { SCOREBOARD_THEME } from "./scoreboardTheme";
import {
  scoreCardBreakupHeader,
  scoreCardBowlingHeader,
  scoreCardPowerplayHeader,
  scoreCardWicketHeader,
} from "./scorecardHeaders";

type Props = {
  /** Used to read live scorecard from Redux (socket + REST merge). */
  matchKey: string;
  scoreboardData: CurrentScoreCardData | undefined;
  scoreboardRaw: unknown;
  ballRows?: BallByBallData[];
  match: LiveMatch;
  matchDetailRecord: Record<string, unknown> | null;
  isLoading: boolean;
  isError: boolean;
};

type MatchDetailBowlingEntry = {
  id: string;
  bowler: string;
  overs: string;
  maidens: number;
  runs: number;
  wickets: number;
  economy: string;
};

const toOversBalls = (overs: unknown, balls: unknown): { overs: string; balls: number } => {
  if (Array.isArray(overs) && overs.length >= 2) {
    const full = Number(overs[0]);
    const rem = Number(overs[1]);
    if (Number.isFinite(full) && Number.isFinite(rem)) {
      const safeFull = Math.max(0, Math.floor(full));
      const safeRem = Math.max(0, Math.min(5, Math.floor(rem)));
      return { overs: `${safeFull}.${safeRem}`, balls: safeFull * 6 + safeRem };
    }
  }
  if (typeof overs === "number" && Number.isFinite(overs)) {
    const s = String(overs);
    const m = s.match(/^(\d+)(?:\.(\d+))?$/);
    if (m) {
      const full = Number(m[1] ?? 0);
      const rem = Number(m[2] ?? 0);
      const safeRem = Math.max(0, Math.min(5, rem));
      return { overs: s, balls: full * 6 + safeRem };
    }
    return { overs: s, balls: 0 };
  }
  const s = String(overs ?? "").trim();
  if (s) {
    const m = s.match(/^(\d+)(?:\.(\d+))?$/);
    if (m) {
      const full = Number(m[1] ?? 0);
      const rem = Number(m[2] ?? 0);
      const safeRem = Math.max(0, Math.min(5, rem));
      return { overs: s, balls: full * 6 + safeRem };
    }
    return { overs: s, balls: 0 };
  }
  const b = Number(balls ?? 0);
  if (Number.isFinite(b) && b >= 0) {
    const safeBalls = Math.floor(b);
    return {
      overs: `${Math.floor(safeBalls / 6)}.${safeBalls % 6}`,
      balls: safeBalls,
    };
  }
  return { overs: "0.0", balls: 0 };
};

const bowlingEntryToRow = (r: MatchDetailBowlingEntry): Record<string, string> => ({
  id: r.id,
  playerId: r.id,
  player: r.bowler,
  overs: r.overs,
  maiden_overs: String(r.maidens),
  runs: String(r.runs),
  wickets: String(r.wickets),
  economy: r.economy,
});

export const ScoreBoardAllComponents = ({
  matchKey,
  scoreboardData,
  scoreboardRaw,
  ballRows = [],
  match,
  matchDetailRecord,
  isLoading,
  isError,
}: Props) => {
  const [selectedInnings, setSelectedInnings] = useState<"first" | "second">(
    "first",
  );

  const scoreCardFromSocket = useSelector(
    (s: RootState) =>
      matchKey ? s.socketScore.currentScoreCardData[matchKey] : undefined,
  );

  console.log('ScoreBoardAllComponents - matchKey:', scoreCardFromSocket);
  console.log('ScoreBoardAllComponents:', scoreboardData);
  


      
  /** Prefer Redux socket/live updates; fall back to REST prop from parent. */
  const mergedScoreboardData = scoreCardFromSocket ?? scoreboardData;

  const chrono = useMemo(() => {
    if (!mergedScoreboardData) return null;
    return getChronologicalInnings(mergedScoreboardData);
  }, [mergedScoreboardData]);

  /** Match-detail batting / FOW / DNB aligned to scorecard innings (a/b). */
  const matchDetailByChrono = useMemo(() => {
    const empty = {
      firstBattingMobileMd: [] as Record<string, string>[],
      secondBattingMobileMd: [] as Record<string, string>[],
      firstFallMd: [] as MatchDetailFallEntry[],
      secondFallMd: [] as MatchDetailFallEntry[],
      firstDnbMd: [] as { playerName: string; playerId: string }[],
      secondDnbMd: [] as { playerName: string; playerId: string }[],
    };
    if (!matchDetailRecord || !chrono) return empty;

    const other = matchDetailRecord.otherInfo as
      | Record<string, unknown>
      | undefined;
    const playersss = other?.players as Record<string, any> | undefined;
    const teams = other?.teams as Record<string, any> | undefined;
    const squads = other?.squad as Record<string, any> | undefined;

    const getData = (teamKey: string) => {
      const arr: {
        id: string;
        batter: string;
        runs: number;
        balls: number;
        fours: number;
        sixes: number;
        strike_rate: number;
        status: string;
      }[] = [];
      Object.values(playersss || {}).forEach((p: any) => {
        Object.values(p.score || {}).forEach((inn: any) => {
          const bat = inn?.batting?.score;
          if (!bat?.innings_index?.startsWith(teamKey)) return;
          arr.push({
            id: String(p.player?.key ?? ""),
            batter: String(p.player?.name ?? "—"),
            runs: Number(bat?.runs ?? 0),
            balls: Number(bat?.balls ?? 0),
            fours: Number(bat?.fours ?? 0),
            sixes: Number(bat?.sixes ?? 0),
            strike_rate: Number(bat?.strike_rate ?? 0),
            status: String(inn?.batting?.dismissal?.msg ?? "not out"),
          });
        });
      });
      return arr;
    };
    

    const getFall = (teamKey: string): MatchDetailFallEntry[] => {
      const wickets: MatchDetailFallEntry[] = [];
      Object.values(playersss || {}).forEach((p: any) => {
        Object.values(p.score || {}).forEach((inn: any) => {
          const bat = inn?.batting?.score;
          if (!bat?.innings_index?.startsWith(teamKey)) return;
          const d = inn?.batting?.dismissal;
          if (d) {
            const o0 = d?.overs?.[0];
            const o1 = d?.overs?.[1];
            wickets.push({
              score: `${d.team_runs}/${d.wicket_number}`,
              player: String(p.player?.name ?? "—"),
              over: `${o0}.${o1}`,
              wicketNumber: Number(d.wicket_number ?? 0),
            });
          }
        });
      });
      return wickets.sort((a, b) => a.wicketNumber - b.wicketNumber);
    };

    const getDidNotBat = (teamKey: string) => {
      const teamObj = teams?.[teamKey];
      const squadTeamKey = teamObj?.key as string | undefined;
      if (!squadTeamKey || !squads?.[squadTeamKey]) return [];
      const playingXI: string[] = squads[squadTeamKey]?.playing_xi || [];
      const battedPlayerKeys = new Set<string>();
      Object.entries(playersss || {}).forEach(([key, p]: [string, any]) => {
        Object.values(p.score || {}).forEach((inn: any) => {
          const batIdx = inn?.batting?.score?.innings_index;
          if (batIdx?.startsWith(teamKey)) battedPlayerKeys.add(key);
        });
      });
      const didNotBatKeys = playingXI.filter((key) => !battedPlayerKeys.has(key));
      return didNotBatKeys.map((key) => {
        const p = playersss?.[key];
        const name = String(p?.player?.name ?? "").trim() || key;
        return { playerId: key, playerName: name };
      });
    };

    const L1 = chrono.firstLetter;
    const L2 = chrono.secondLetter;
    const order1 = (chrono.first as Record<string, unknown>)?.batting_order as string[] | undefined;
    const order2 = (chrono.second as Record<string, unknown>)?.batting_order as string[] | undefined;
    return {
      firstBattingMobileMd: sortMobileRowsByOrder(
        getData(L1).map((row, i) =>
          matchDetailBattingToMobileRow(row, i),
        ),
        order1,
      ),
      secondBattingMobileMd: sortMobileRowsByOrder(
        getData(L2).map((row, i) =>
          matchDetailBattingToMobileRow(row, i),
        ),
        order2,
      ),
      firstFallMd: getFall(L1),
      secondFallMd: getFall(L2),
      firstDnbMd: getDidNotBat(L1),
      secondDnbMd: getDidNotBat(L2),
    };
  }, [matchDetailRecord, chrono]);

  const players = useMemo(
    () => mergedScoreboardData?.players ?? [],
    [mergedScoreboardData],
  );

  const firstBattingRows = useMemo(() => {
    if (!chrono) return [];
    const rows = getBattingRowsForInnings(
      chrono.first,
      scoreboardRaw,
      mergedScoreboardData,
      chrono.firstLetter,
    );
    const order = (chrono.first as Record<string, unknown>)?.batting_order as string[] | undefined;
    return sortBattingRowsByOrder(rows, order);
  }, [chrono, scoreboardRaw, mergedScoreboardData]);

  const secondBattingRows = useMemo(() => {
    if (!chrono) return [];
    const rows = getBattingRowsForInnings(
      chrono.second,
      scoreboardRaw,
      mergedScoreboardData,
      chrono.secondLetter,
    );
    const order = (chrono.second as Record<string, unknown>)?.batting_order as string[] | undefined;
    return sortBattingRowsByOrder(rows, order);
  }, [chrono, scoreboardRaw, mergedScoreboardData]);

  const firstBattingMobile = useMemo(
    () => firstBattingRows.map((r, i) => battingRowToMobileBattingRow(r, i)),
    [firstBattingRows],
  );

  const secondBattingMobile = useMemo(
    () => secondBattingRows.map((r, i) => battingRowToMobileBattingRow(r, i)),
    [secondBattingRows],
  );

  const firstMobileDisplay = useMemo(() => {
    if (matchDetailByChrono.firstBattingMobileMd.length > 0) {
      return matchDetailByChrono.firstBattingMobileMd;
    }
    if (firstBattingMobile.length > 0) return firstBattingMobile;
    return getPlaceholderMobileBattingRows();
  }, [matchDetailByChrono.firstBattingMobileMd, firstBattingMobile]);

  const secondMobileDisplay = useMemo(() => {
    if (matchDetailByChrono.secondBattingMobileMd.length > 0) {
      return matchDetailByChrono.secondBattingMobileMd;
    }
    if (secondBattingMobile.length > 0) return secondBattingMobile;
    return getPlaceholderMobileBattingRows();
  }, [matchDetailByChrono.secondBattingMobileMd, secondBattingMobile]);

  const bowlingRowsFromOrderFirst = useMemo(() => {
    if (!scoreboardRaw || typeof scoreboardRaw !== "object" || !chrono) return [];
    const root = scoreboardRaw as Record<string, unknown>;
    const inningsBlob =
      chrono.firstLetter === "a"
        ? (root.a as Record<string, unknown> | undefined)
        : (root.b as Record<string, unknown> | undefined);
    if (!inningsBlob || typeof inningsBlob !== "object") return [];
    const order = Array.isArray(inningsBlob.bowling_order)
      ? (inningsBlob.bowling_order as unknown[])
      : [];
    if (!order.length) return [];

    const playersMap = root.players as Record<string, unknown> | undefined;
    if (!playersMap || typeof playersMap !== "object") return [];

    const inningsIndexRaw = String(
      inningsBlob.innings_index ?? inningsBlob.index ?? `${chrono.firstLetter}_1`,
    ).trim();
    const inningsIndexNorm = inningsIndexRaw.toLowerCase();

    return order
      .map((k) => String(k ?? "").trim())
      .filter(Boolean)
      .map((key): MatchDetailBowlingEntry | null => {
        const p = playersMap[key] as Record<string, unknown> | undefined;
        if (!p || typeof p !== "object") return null;
        const player = (p.player ?? {}) as Record<string, unknown>;
        const scores = p.score as Record<string, unknown> | undefined;
        if (!scores || typeof scores !== "object") return null;

        const candidates: Array<{ rank: number; balls: number; row: MatchDetailBowlingEntry }> =
          [];
        Object.values(scores).forEach((innRaw) => {
          const inn = innRaw as Record<string, unknown>;
          const bowl = (inn?.bowling as Record<string, unknown> | undefined)?.score as
            | Record<string, unknown>
            | undefined;
          if (!bowl || typeof bowl !== "object") return;
          const bowlIndexNorm = String(
            bowl.innings_index ?? inn.innings_index ?? inn.inning_index ?? "",
          )
            .trim()
            .toLowerCase();
          const { overs, balls } = toOversBalls(bowl.overs, bowl.balls);
          const rank = bowlIndexNorm && bowlIndexNorm === inningsIndexNorm ? 2 : 1;
          candidates.push({
            rank,
            balls,
            row: {
              id: key,
              bowler: String(player.name ?? player.full_name ?? key),
              overs,
              maidens: Number(bowl.maiden_overs ?? bowl.maidens ?? bowl.M ?? 0),
              runs: Number(bowl.runs ?? 0),
              wickets: Number(bowl.wickets ?? 0),
              economy: String(
                bowl.economy ?? bowl.econ ?? bowl.eco ?? bowl.economy_rate ?? "—",
              ),
            },
          });
        });
        if (!candidates.length) return null;
        candidates.sort((a, b) => b.rank - a.rank || b.balls - a.balls);
        return candidates[0]!.row;
      })
      .filter((x): x is MatchDetailBowlingEntry => x != null)
      .map(bowlingEntryToRow);
  }, [scoreboardRaw, chrono]);

  const bowlingRowsFromOrderSecond = useMemo(() => {
    if (!scoreboardRaw || typeof scoreboardRaw !== "object" || !chrono) return [];
    const root = scoreboardRaw as Record<string, unknown>;
    const inningsBlob =
      chrono.secondLetter === "a"
        ? (root.a as Record<string, unknown> | undefined)
        : (root.b as Record<string, unknown> | undefined);
    if (!inningsBlob || typeof inningsBlob !== "object") return [];
    const order = Array.isArray(inningsBlob.bowling_order)
      ? (inningsBlob.bowling_order as unknown[])
      : [];
    if (!order.length) return [];

    const playersMap = root.players as Record<string, unknown> | undefined;
    if (!playersMap || typeof playersMap !== "object") return [];

    const inningsIndexRaw = String(
      inningsBlob.innings_index ?? inningsBlob.index ?? `${chrono.secondLetter}_1`,
    ).trim();
    const inningsIndexNorm = inningsIndexRaw.toLowerCase();

    return order
      .map((k) => String(k ?? "").trim())
      .filter(Boolean)
      .map((key): MatchDetailBowlingEntry | null => {
        const p = playersMap[key] as Record<string, unknown> | undefined;
        if (!p || typeof p !== "object") return null;
        const player = (p.player ?? {}) as Record<string, unknown>;
        const scores = p.score as Record<string, unknown> | undefined;
        if (!scores || typeof scores !== "object") return null;

        const candidates: Array<{ rank: number; balls: number; row: MatchDetailBowlingEntry }> =
          [];
        Object.values(scores).forEach((innRaw) => {
          const inn = innRaw as Record<string, unknown>;
          const bowl = (inn?.bowling as Record<string, unknown> | undefined)?.score as
            | Record<string, unknown>
            | undefined;
          if (!bowl || typeof bowl !== "object") return;
          const bowlIndexNorm = String(
            bowl.innings_index ?? inn.innings_index ?? inn.inning_index ?? "",
          )
            .trim()
            .toLowerCase();
          const { overs, balls } = toOversBalls(bowl.overs, bowl.balls);
          const rank = bowlIndexNorm && bowlIndexNorm === inningsIndexNorm ? 2 : 1;
          candidates.push({
            rank,
            balls,
            row: {
              id: key,
              bowler: String(player.name ?? player.full_name ?? key),
              overs,
              maidens: Number(bowl.maiden_overs ?? bowl.maidens ?? bowl.M ?? 0),
              runs: Number(bowl.runs ?? 0),
              wickets: Number(bowl.wickets ?? 0),
              economy: String(
                bowl.economy ?? bowl.econ ?? bowl.eco ?? bowl.economy_rate ?? "—",
              ),
            },
          });
        });
        if (!candidates.length) return null;
        candidates.sort((a, b) => b.rank - a.rank || b.balls - a.balls);
        return candidates[0]!.row;
      })
      .filter((x): x is MatchDetailBowlingEntry => x != null)
      .map(bowlingEntryToRow);
  }, [scoreboardRaw, chrono]);

  const firstBowling = useMemo(() => {
    if (bowlingRowsFromOrderFirst.length > 0) return bowlingRowsFromOrderFirst;
    if (!chrono) return [];
    return getBowlingRowsForInnings(
      chrono.first,
      scoreboardRaw,
      chrono.firstLetter,
    ).map((r, i) => bowlingRowToCricRow(r, i));
  }, [chrono, scoreboardRaw, bowlingRowsFromOrderFirst]);



  const secondBowling = useMemo(() => {
    if (bowlingRowsFromOrderSecond.length > 0) return bowlingRowsFromOrderSecond;
    if (!chrono) return [];
    return getBowlingRowsForInnings(
      chrono.second,
      scoreboardRaw,
      chrono.secondLetter,
    ).map((r, i) => bowlingRowToCricRow(r, i));
  }, [chrono, scoreboardRaw, bowlingRowsFromOrderSecond]);


  const firstFow = useMemo(() => {
    const md = matchDetailFallRowsToFowTable(
      matchDetailByChrono.firstFallMd,
      players,
    );
    if (md.length > 0) return md;
    return fowRowsForTable(getFallOfWicketsRows(chrono?.first), players);
  }, [matchDetailByChrono.firstFallMd, chrono?.first, players]);

  const secondFow = useMemo(() => {
    const md = matchDetailFallRowsToFowTable(
      matchDetailByChrono.secondFallMd,
      players,
    );
    if (md.length > 0) return md;
    return fowRowsForTable(getFallOfWicketsRows(chrono?.second), players);
  }, [matchDetailByChrono.secondFallMd, chrono?.second, players]);

  const firstPp = useMemo(
    () => (chrono ? getPowerplayRows(chrono.first) : []),
    [chrono],
  );

  const secondPp = useMemo(
    () => (chrono ? getPowerplayRows(chrono.second) : []),
    [chrono],
  );

  const firstScoreBreakupRows = useMemo(
    () => getScoreBreakupRows(chrono?.first),
    [chrono?.first],
  );

  const secondScoreBreakupRows = useMemo(
    () => getScoreBreakupRows(chrono?.second),
    [chrono?.second],
  );

  const firstDidNot = useMemo(() => {
    if (matchDetailByChrono.firstDnbMd.length > 0) {
      return matchDetailByChrono.firstDnbMd;
    }
    return chrono ? getDidNotBatLabels(chrono.first, players) : [];
  }, [matchDetailByChrono.firstDnbMd, chrono, players]);

  const secondDidNot = useMemo(() => {
    if (matchDetailByChrono.secondDnbMd.length > 0) {
      return matchDetailByChrono.secondDnbMd;
    }
    return chrono ? getDidNotBatLabels(chrono.second, players) : [];
  }, [matchDetailByChrono.secondDnbMd, chrono, players]);

  const cap1 = useMemo(
    () => getInningsCaptainKeeperKeys(chrono?.first),
    [chrono?.first],
  );
  const cap2 = useMemo(
    () => getInningsCaptainKeeperKeys(chrono?.second),
    [chrono?.second],
  );

  const showSecondInnings = useMemo(() => {
    if (!chrono || !mergedScoreboardData) return false;
    const targetRuns = mergedScoreboardData.target?.runs ?? 0;
    if (targetRuns > 0) return true;
    return inningHasScorecardContent(chrono.second);
  }, [chrono, mergedScoreboardData]);

  const currentScorecardInnings = useMemo<"first" | "second">(() => {
    if (!chrono || !showSecondInnings || !mergedScoreboardData) return "first";
    const liveInnings = pickInningsForCrr(mergedScoreboardData, ballRows);
    const liveLetter = liveInnings
      ? inningLetterForInningsBlob(mergedScoreboardData, liveInnings)
      : null;

    if (liveLetter === chrono.firstLetter) return "first";
    if (liveLetter === chrono.secondLetter) return "second";

    return inningHasScorecardContent(chrono.second) ? "second" : "first";
  }, [ballRows, chrono, mergedScoreboardData, showSecondInnings]);

  useEffect(() => {
    setSelectedInnings(currentScorecardInnings);
  }, [matchKey, currentScorecardInnings]);

  if (isLoading && !mergedScoreboardData) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    );
  }

  if (isError && !mergedScoreboardData) {
    return (
      <View style={styles.padded}>
        <Text style={styles.err}>Score data unavailable.</Text>
      </View>
    );
  }

  if (!chrono || !mergedScoreboardData) {
    return (
      <View style={styles.padded}>
        <Text style={styles.muted}>Waiting for live scorecard…</Text>
      </View>
    );
  }

  const teamFirst = getTeamLabelForInnings(chrono.first, match);
  const teamSecond = getTeamLabelForInnings(chrono.second, match);

  const firstPpRows = firstPp.map((r, i) => ({
    id: `pp1-${i}`,
    label: r.label,
    overs: r.overs,
    runs: r.runs,
  }));
  const secondPpRows = secondPp.map((r, i) => ({
    id: `pp2-${i}`,
    label: r.label,
    overs: r.overs,
    runs: r.runs,
  }));



  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {mergedScoreboardData.result?.msg ? (
        <Text style={styles.result}>{mergedScoreboardData.result.msg}</Text>
      ) : null}

      {showSecondInnings ? (
        <View style={styles.chipRow}>
          <Pressable
            onPress={() => setSelectedInnings("first")}
            style={({ pressed }) => [
              styles.inningsChip,
              selectedInnings === "first" && styles.inningsChipSelected,
              pressed && styles.inningsChipPressed,
            ]}
          >
            <Text
              style={[
                styles.inningsChipTeam,
                selectedInnings === "first" && styles.inningsChipTextSelected,
              ]}
              numberOfLines={1}
            >
              {teamFirst} (1st Inn)
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setSelectedInnings("second")}
            style={({ pressed }) => [
              styles.inningsChip,
              selectedInnings === "second" && styles.inningsChipSelected,
              pressed && styles.inningsChipPressed,
            ]}
          >
            <Text
              style={[
                styles.inningsChipTeam,
                selectedInnings === "second" && styles.inningsChipTextSelected,
              ]}
              numberOfLines={1}
            >
              {teamSecond} (2nd Inn)
            </Text>
          </Pressable>
        </View>
      ) : null}

      {(!showSecondInnings || selectedInnings === "first") ? (
        <View style={styles.block}>
          <MobileBattingSection
            tableData={firstMobileDisplay}
            captainKey={cap1.captain}
            keeperKey={cap1.keeper}
            extrasLine={formatExtrasLine(chrono.first)}
            totalLine={formatInningsTotalLine(chrono?.first)}
          />
          <SummaryBand title="Did not bat" arrayContent={firstDidNot} />
          <CustomScoreCard
            headers={scoreCardBowlingHeader}
            tableData={firstBowling}
            variant="bowling"
          />
          <CustomScoreCard
            headers={scoreCardWicketHeader}
            tableData={firstFow}
            variant="fow"
          />
          {firstScoreBreakupRows.length > 0 ? (
            <CustomScoreCard
              headers={scoreCardBreakupHeader}
              tableData={firstScoreBreakupRows}
              variant="breakup"
            />
          ) : null}
          {firstPpRows.length > 0 ? (
            <CustomScoreCard
              headers={scoreCardPowerplayHeader}
              tableData={firstPpRows}
              variant="powerplay"
            />
          ) : null}
        </View>
      ) : null}

      {showSecondInnings && selectedInnings === "second" ? (
        <View style={[styles.block, styles.secondInningsPanel]}>
          <MobileBattingSection
            tableData={secondMobileDisplay}
            captainKey={cap2.captain}
            keeperKey={cap2.keeper}
            extrasLine={formatExtrasLine(chrono.second)}
            totalLine={formatInningsTotalLine(chrono.second)}
          />
          <SummaryBand title="Did not bat" arrayContent={secondDidNot} />
          <CustomScoreCard
            headers={scoreCardBowlingHeader}
            tableData={secondBowling}
            variant="bowling"
          />
          <CustomScoreCard
            headers={scoreCardWicketHeader}
            tableData={secondFow}
            variant="fow"
          />
          {secondScoreBreakupRows.length > 0 ? (
            <CustomScoreCard
              headers={scoreCardBreakupHeader}
              tableData={secondScoreBreakupRows}
              variant="breakup"
            />
          ) : null}
          {secondPpRows.length > 0 ? (
            <CustomScoreCard
              headers={scoreCardPowerplayHeader}
              tableData={secondPpRows}
              variant="powerplay"
            />
          ) : null}
        </View>
      ) : null}
    </ScrollView>
  );
};
const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  block: {
    backgroundColor: Colors.white,
  },
  secondInningsPanel: {
    marginTop: 4,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 8,
  },
  inningsChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: SCOREBOARD_THEME.border,
    backgroundColor: "#f1f5f9",
    minWidth: 0,
  },
  inningsChipSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  inningsChipPressed: {
    opacity: 0.9,
  },
  inningsChipTeam: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0f172a",
    maxWidth: 180,
  },
  inningsChipTextSelected: {
    color: Colors.white,
  },
  result: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 4,
    fontSize: 13,
    fontWeight: "600",
    color: "#2563eb",
  },
  centered: {
    flex: 1,
    paddingVertical: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  padded: {
    padding: 24,
  },
  err: {
    color: Colors.trendingRed,
    textAlign: "center",
    fontSize: 14,
  },
  muted: {
    color: Colors.textMuted,
    textAlign: "center",
    fontSize: 14,
  },
});

