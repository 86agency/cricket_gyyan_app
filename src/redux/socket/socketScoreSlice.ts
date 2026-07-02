import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import type { BallByBallData, CurrentScoreCardData } from "../../utils/types";

interface SocketScoreState {
  currentScoreCardData: Record<string, CurrentScoreCardData>;
  currentBallByBallData: Record<string, BallByBallData[]>;
}

const initialState: SocketScoreState = {
  currentScoreCardData: {},
  currentBallByBallData: {},
};

const socketScoreSlice = createSlice({
  name: "socketScore",
  initialState,
  reducers: {
    setCurrentScoreCardData: (
      state,
      action: PayloadAction<{ matchKey: string; data: CurrentScoreCardData }>,
    ) => {
      state.currentScoreCardData[action.payload.matchKey] =
        action.payload.data;
    },
    setCurrentBallByBallData: (
      state,
      action: PayloadAction<{ matchKey: string; data: BallByBallData[] }>,
    ) => {
      state.currentBallByBallData[action.payload.matchKey] =
        action.payload.data;
    },
    clearMatchSocketData: (
      state,
      action: PayloadAction<{ matchKey: string }>,
    ) => {
      const { matchKey } = action.payload;
      delete state.currentScoreCardData[matchKey];
      delete state.currentBallByBallData[matchKey];
    },
    clearAllSocketScoreData: (state) => {
      state.currentScoreCardData = {};
      state.currentBallByBallData = {};
    },
  },
});

export const {
  setCurrentScoreCardData,
  setCurrentBallByBallData,
  clearMatchSocketData,
  clearAllSocketScoreData,   
} = socketScoreSlice.actions;

export default socketScoreSlice.reducer;
