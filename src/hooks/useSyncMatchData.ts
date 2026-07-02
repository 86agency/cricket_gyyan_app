import { useCallback, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  useGetBallByBallQuery,
  useGetScoreboardQuery,
} from "../redux/match/matchApi";
import type { RootState } from "../redux/store/store";
import type { AppDispatch } from "../redux/store/store";
import {
  setCurrentBallByBallData,
  setCurrentScoreCardData,
} from "../redux/socket/socketScoreSlice";
import {
  extractBallArray,
  mergeBallByBallSocketData,
  toCurrentScoreCardData,
} from "../screens/BottomScreens/Home/LiveMatchDetails/matchMappers";
import { useForegroundEffect } from "./useForegroundEffect";

/**
 * Same data sources as cric_arabia_mobile_app: STEM `match/scoreboard?matchKey=`
 * and `match/ball-by-ball?matchKey=` → Redux `socketScore`, with API refresh on
 * screen focus / app foreground. While the match is live (`started` / `scorecard`),
 * polling does not replace an existing scorecard/ball list (Socket.IO can own it).
 */
export function useSyncMatchData(matchKey: string | undefined, status: string) {
  const dispatch = useDispatch<AppDispatch>();

  const shouldPoll = status === "started" || status === "scorecard"; // keep API only for non-live

  const {
    data: scoreboard,
    refetch: refetchScoreboard,
    isFetching: scoreLoading,
    isError: scoreError,
  } = useGetScoreboardQuery(matchKey ?? "", {
    skip: !matchKey,
    refetchOnMountOrArgChange: true,
    pollingInterval: shouldPoll ? 15000 : 0,
  });

 



  const { data: ballByBallAPIdata, refetch: refetchBallByBall } =
    useGetBallByBallQuery(matchKey ?? "", {
      skip: !matchKey,
      refetchOnMountOrArgChange: true,
      pollingInterval: shouldPoll ? 20000 : 0,
    });

  const currentScoreCardData = useSelector(
    (state: RootState) =>
      state.socketScore.currentScoreCardData[matchKey ?? ""] ?? undefined,
  );

  const currentBallByBallData = useSelector(
    (state: RootState) =>
      state.socketScore.currentBallByBallData[matchKey ?? ""] ?? undefined,
  );

  const ballSnapshotRef = useRef(currentBallByBallData);
  ballSnapshotRef.current = currentBallByBallData;
  const lastForegroundRefreshAtRef = useRef(0);

  useEffect(() => {
    if (!shouldPoll || !matchKey) return;
    refetchScoreboard();
    refetchBallByBall();
  }, [matchKey, shouldPoll, refetchScoreboard, refetchBallByBall]);

  const pushFromApiFull = useCallback(() => {
    if (!matchKey) return;
    if (scoreboard != null) {
      const card = toCurrentScoreCardData(matchKey, scoreboard);
      if (card) {
        dispatch(setCurrentScoreCardData({ matchKey, data: card }));
      }
    }
    const list = extractBallArray(ballByBallAPIdata);
    if (list?.length) {
      const merged = mergeBallByBallSocketData(
        ballSnapshotRef.current,
        list,
      );
      dispatch(setCurrentBallByBallData({ matchKey, data: merged }));
    }
  }, [matchKey, scoreboard, ballByBallAPIdata, dispatch]);

  useForegroundEffect(
    useCallback(
      (reason) => {
        if (matchKey) {
          const now = Date.now();
          const shouldForceRefresh =
            reason === "foreground" ||
            now - lastForegroundRefreshAtRef.current > 10_000;

          if (shouldForceRefresh) {
            lastForegroundRefreshAtRef.current = now;
            refetchScoreboard();
            refetchBallByBall();
          }
        }
        pushFromApiFull();
      },
      [matchKey, pushFromApiFull, refetchScoreboard, refetchBallByBall],
    ),
  );

  /** Live / scorecard: every polled `scoreboard` response updates Redux (no stale `score_str`). */
  useEffect(() => {
    if (!matchKey || !shouldPoll || scoreboard == null) return;
    const card = toCurrentScoreCardData(matchKey, scoreboard);
    if (card) {
      dispatch(setCurrentScoreCardData({ matchKey, data: card }));
    }
  }, [matchKey, scoreboard, shouldPoll, dispatch]);

  /** Not started / idle: hydrate once when Redux has no card yet. */
  useEffect(() => {
    if (!matchKey || shouldPoll || scoreboard == null) return;
    if (currentScoreCardData) return;
    const card = toCurrentScoreCardData(matchKey, scoreboard);
    if (card) {
      dispatch(setCurrentScoreCardData({ matchKey, data: card }));
    }
  }, [
    matchKey,
    scoreboard,
    shouldPoll,
    currentScoreCardData,
    dispatch,
  ]);

  useEffect(() => {
    if (!matchKey) return;
    const list = extractBallArray(ballByBallAPIdata);
    if (!list?.length) return;

    const cur = ballSnapshotRef.current;

    if (!shouldPoll) {
      /** Same as scorecard: avoid dispatch loops when not polling. */
      if (!cur?.length) {
        dispatch(setCurrentBallByBallData({ matchKey, data: list }));
      }
      return;
    }
    if (!cur?.length) {
      dispatch(setCurrentBallByBallData({ matchKey, data: list }));
      return;
    }
    dispatch(
      setCurrentBallByBallData({
        matchKey,
        data: mergeBallByBallSocketData(cur, list),
      }),
    );
  }, [matchKey, ballByBallAPIdata, shouldPoll, dispatch]);

  return {
    scoreboardRaw: scoreboard,
    scoreLoading,
    scoreError,
    ballByBallRaw: ballByBallAPIdata,
    refetchScoreboard,
    refetchBallByBall,
  };
}
