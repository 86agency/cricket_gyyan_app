import { configureStore, combineReducers } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { AppState, type AppStateStatus } from "react-native";

import { apiSlice } from "../api/apiSlice";
import { matchApi } from "../match/matchApi";
import { photosNewsVideosApi } from "../photosNewsVideos/photosNewsVideosApi";
import { authApi, authReducer } from "../Auth/Auth";
import scoreSlice from "../socket/socketScoreSlice";
import { creatorApi } from "../creatorapi/containCretore";
import { streamCreator } from "../creatorapi/streamCretor";

const rootReducer = combineReducers({
  [apiSlice.reducerPath]: apiSlice.reducer,
  [matchApi.reducerPath]: matchApi.reducer,
  [photosNewsVideosApi.reducerPath]: photosNewsVideosApi.reducer,
  [authApi.reducerPath]: authApi.reducer,
  [creatorApi.reducerPath]: creatorApi.reducer,
  [streamCreator.reducerPath]: streamCreator.reducer,

  auth: authReducer,
  socketScore: scoreSlice,
});

export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
      immutableCheck: false,
    }).concat(
      apiSlice.middleware,
      matchApi.middleware,
      photosNewsVideosApi.middleware,
      authApi.middleware,
      creatorApi.middleware,
      streamCreator.middleware,
    ),
});

setupListeners(store.dispatch, (dispatch, { onFocus, onFocusLost }) => {
  const handleAppStateChange = (nextAppState: AppStateStatus) => {
    if (nextAppState === "active") {
      dispatch(onFocus());
      return;
    }

    if (nextAppState === "background" || nextAppState === "inactive") {
      dispatch(onFocusLost());
    }
  };

  handleAppStateChange(AppState.currentState);

  const subscription = AppState.addEventListener("change", handleAppStateChange);

  return () => {
    subscription.remove();
  };
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
