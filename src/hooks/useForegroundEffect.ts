import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useRef } from "react";
import { AppState, AppStateStatus } from "react-native";

/** When the screen is focused, and when the app returns from background (active). */
export function useForegroundEffect(
  callback: (reason: "focus" | "foreground") => void,
) {
  const appState = useRef<AppStateStatus>(AppState.currentState);

  useFocusEffect(
    useCallback(() => {
      const handleAppStateChange = (nextAppState: AppStateStatus) => {
        if (
          appState.current.match(/inactive|background/) &&
          nextAppState === "active"
        ) {
          callback("foreground");
        }
        appState.current = nextAppState;
      };

      const subscription = AppState.addEventListener(
        "change",
        handleAppStateChange,
      );

      callback("focus");

      return () => {
        subscription.remove();
      };
    }, [callback]),
  );
}
