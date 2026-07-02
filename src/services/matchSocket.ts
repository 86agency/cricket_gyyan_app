import { io, Socket } from "socket.io-client";
import { REDUX_CONFIG } from "../redux/config";
import type { AppDispatch } from "../redux/store/store";
import { store } from "../redux/store/store";
import {
  setCurrentBallByBallData,
  setCurrentScoreCardData,
} from "../redux/socket/socketScoreSlice";
import {
  extractBallArray,
  mergeBallByBallSocketData,
  toCurrentScoreCardData,
} from "../screens/BottomScreens/Home/LiveMatchDetails/matchMappers";

let sharedSocket: Socket | null = null;

function getSharedSocket(): Socket {
  if (!sharedSocket) {
    sharedSocket = io(REDUX_CONFIG.SOCKET_URL, {
      transports: ["websocket", "polling"],
      path: "/socket.io/",
      autoConnect: true,
      reconnection: true,
    });
  }
  return sharedSocket;
}

export function reconnectMatchSocket() {
  const socket = getSharedSocket();
  if (!socket.connected) {
    socket.connect();
  }
}

export function joinMatchSocketRoom(matchKey: string) {
  if (!matchKey) return;
  const socket = getSharedSocket();
  const joinPayload = { matchKey, match_key: matchKey };
  socket.emit("join_match", joinPayload);
  socket.emit("subscribe_match", matchKey);
}

function unwrapScorePayload(payload: unknown): unknown {
  if (!payload || typeof payload !== "object") return payload;
  const p = payload as Record<string, unknown>;
  return (
    p.scoreboard ??
    p.scoreborad ??
    p.match ??
    (Array.isArray(p.data) ? undefined : p.data) ??
    payload
  );
}

/** When present and mismatched, ignore (multi-match socket; aligns with web `useSocket`). */
function payloadMatchKey(payload: unknown): string | undefined {
  if (!payload || typeof payload !== "object") return undefined;
  const p = payload as Record<string, unknown>;
  const top = String(p.match_key ?? p.matchKey ?? p.key ?? "").trim();
  if (top) return top;
  const inner = unwrapScorePayload(payload);
  if (inner && typeof inner === "object" && !Array.isArray(inner)) {
    const o = inner as Record<string, unknown>;
    const mk = String(o.match_key ?? o.matchKey ?? "").trim();
    if (mk) return mk;
  }
  return undefined;
}

function appliesToMatch(payload: unknown, matchKey: string): boolean {
  const mk = payloadMatchKey(payload);
  if (!mk) return true;
  return mk === matchKey;
}

/**
 * Subscribe to live updates for a match (same events as web: `join_match` + `scoreboard` + `ballByBallUpdates`).
 */
export function subscribeMatchChannel(
  matchKey: string,
  dispatch: AppDispatch,
): () => void {
  const socket = getSharedSocket();

  const applyScore = (payload: unknown) => {
    if (!appliesToMatch(payload, matchKey)) return;
    const inner = unwrapScorePayload(payload);
    const data = toCurrentScoreCardData(matchKey, inner);
    if (data) {
      dispatch(setCurrentScoreCardData({ matchKey, data }));
    }
  };

  const applyBalls = (payload: unknown, _sourceTag: string) => {
    if (!appliesToMatch(payload, matchKey)) return;
    const list = extractBallArray(payload);
    if (!list?.length) return;

    const state = store.getState();
    const current = state.socketScore.currentBallByBallData[matchKey];
    const merged = mergeBallByBallSocketData(current, list);
    dispatch(setCurrentBallByBallData({ matchKey, data: merged }));
  };

  const scoreboard = (p: unknown) => {
    applyScore(p);
  };
  const scoreUpdate = (p: unknown) => {
    applyScore(p);
  };
  const liveScore = (p: unknown) => {
    applyScore(p);
  };
  const currentScore = (p: unknown) => {
    applyScore(p);
  };

  const ballByBall = (p: unknown) => {
    applyBalls(p, "ball_by_ball");
  };
  const ballUpdate = (p: unknown) => {
    applyBalls(p, "ball_update");
  };
  /** Web `Cricket_Gyan_Frontened` `useSocket.ts` */
  const ballByBallUpdates = (p: unknown) => {
    applyBalls(p, "ballByBallUpdates");
  };

  const onAnyLive = (payload: unknown) => {
    if (!payload || typeof payload !== "object") return;

    const p = payload as Record<string, unknown>;

    if (Array.isArray(p.ranks) || p.a || p.b || p.match_key) {
      applyScore(payload);
    }

    if (
      Array.isArray(p.balls) ||
      (p.data && Array.isArray((p.data as { balls?: unknown }).balls))
    ) {
      applyBalls(payload, "live_update→balls");
    }
  };

  /** Same join shape as web `socketManager.joinMatch`. */
  joinMatchSocketRoom(matchKey);

  socket.on("scoreboard", scoreboard);
  socket.on("score_update", scoreUpdate);
  socket.on("live_score", liveScore);
  socket.on("current_score", currentScore);
  socket.on("ball_by_ball", ballByBall);
  socket.on("ball_update", ballUpdate);
  socket.on("ballByBallUpdates", ballByBallUpdates);
  socket.on("live_update", onAnyLive);

  return () => {
    socket.off("scoreboard", scoreboard);
    socket.off("score_update", scoreUpdate);
    socket.off("live_score", liveScore);
    socket.off("current_score", currentScore);
    socket.off("ball_by_ball", ballByBall);
    socket.off("ball_update", ballUpdate);
    socket.off("ballByBallUpdates", ballByBallUpdates);
    socket.off("live_update", onAnyLive);

    const leavePayload = { match_key: matchKey, matchKey };
    socket.emit("leave_match", leavePayload);
  };
}
