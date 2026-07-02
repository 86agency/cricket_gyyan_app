import { useCallback, useEffect } from "react";
import { useDispatch } from "react-redux";
import type { AppDispatch } from "../../../../redux/store/store";
import { clearMatchSocketData } from "../../../../redux/socket/socketScoreSlice";
import {
  joinMatchSocketRoom,
  reconnectMatchSocket,
  subscribeMatchChannel,
} from "../../../../services/matchSocket";
import { useForegroundEffect } from "../../../../hooks/useForegroundEffect";

/**
 * Subscribes to Socket.IO when `shouldSubscribe` is true (in-play: list `live` flag,
 * `started` / `live` API status, etc. — same idea as web joining a match room).
 * Clears Redux `socketScore` for this `matchKey` on cleanup; does not tear down the
 * shared socket so other screens can stay connected.
 */
export function useMatchLiveSubscription(
  matchKey: string | undefined,
  shouldSubscribe: boolean,
) {
  const dispatch = useDispatch<AppDispatch>();
  const rejoinMatch = useCallback(() => {
    if (!matchKey || !shouldSubscribe) return;
    reconnectMatchSocket();
    joinMatchSocketRoom(matchKey);
  }, [matchKey, shouldSubscribe]);

  useForegroundEffect(
    useCallback(
      (reason) => {
        if (reason === "foreground") {
          rejoinMatch();
        }
      },
      [rejoinMatch],
    ),
  );

  useEffect(() => {
    if (!matchKey) {
      return;
    }

    if (!shouldSubscribe) {
      return () => {
        dispatch(clearMatchSocketData({ matchKey }));
      };
    }

    const unsubscribe = subscribeMatchChannel(matchKey, dispatch);

    return () => {
      unsubscribe();
      dispatch(clearMatchSocketData({ matchKey }));
    };
  }, [matchKey, shouldSubscribe, dispatch]);
}
