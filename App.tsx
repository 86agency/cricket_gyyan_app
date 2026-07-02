import { useEffect, useRef } from "react";
import {
  AppState,
  type AppStateStatus,
  StatusBar,
  useColorScheme,
} from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Provider } from "react-redux";
import Route from "./src/Route/Route";
import { store } from "./src/redux/store/store";

/* ---------------- MAIN APP ---------------- */
const App = () => {
  const isDarkMode = useColorScheme() === "dark";
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      const previousState = appStateRef.current;
      appStateRef.current = nextAppState;

      if (
        previousState.match(/inactive|background/) &&
        nextAppState === "active"
      ) {
        // App reopened. Screen/data refresh is handled by focused screens and RTK Query.
      }
    };

    const subscription = AppState.addEventListener(
      "change",
      handleAppStateChange,
    );

    return () => {
      subscription.remove();
    };
  }, []);

  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <StatusBar
          barStyle={isDarkMode ? "light-content" : "dark-content"}
          translucent
          backgroundColor="transparent"
        />
        <Route />
      </SafeAreaProvider>
    </Provider>
  );
};

export default App;
