import type { BallByBallData } from "../utils/types";

/** Reserved for optional future tracing; does not emit to console. */
export const FORCE_MATCH_LIVE_DEBUG_LOGS = false;
export const LOG_ALL_INBOUND_SOCKET_IO_EVENTS = false;

export function isMatchSocketDebugEnabled(): boolean {
  return false;
}

function truncate(s: string, max: number): string {
  if (s.length <= max) return s;
  return `${s.slice(0, max)}…[truncated len=${s.length}]`;
}

export function serializeForDebugLog(value: unknown, maxChars: number): string {
  if (value === undefined) return "undefined";
  if (value === null) return "null";
  const t = typeof value;
  if (t === "string" || t === "number" || t === "boolean") return String(value);
  if (typeof value === "bigint") return `${value}n`;
  if (typeof value === "function") return `[function ${value.name || "anonymous"}]`;
  try {
    return truncate(JSON.stringify(value), maxChars);
  } catch {
    try {
      const o = value as object;
      const keys = Object.keys(o ?? {});
      return `[non-JSON keys: ${truncate(keys.join(","), 2000)}]`;
    } catch {
      return "[unserializable]";
    }
  }
}

export function logMatchSocketInbound(
  _matchKey: string,
  _event: string,
  _payload: unknown,
): void {}

export function logSocketIoAnyInbound(_event: string, _args: unknown[]): void {}

export function logBallByBallSocketTrace(
  _matchKey: string,
  _source: string,
  _payload: unknown,
  _extracted: BallByBallData[] | null,
): void {}

export type CommentaryLogRow = {
  id: string;
  over?: string;
  type?: string;
  bowler?: string;
  text?: string;
  innings?: number;
  runSummary?: string;
};

export function logCommentaryFeed(
  _matchKey: string,
  _mergedBallRowsCount: number,
  _items: CommentaryLogRow[],
): void {}
