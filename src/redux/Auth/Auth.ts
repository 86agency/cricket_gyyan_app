import { createSlice } from "@reduxjs/toolkit";
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { REDUX_CONFIG } from "../config";

export const authApi = createApi({
  reducerPath: "authApi",
  baseQuery: fetchBaseQuery({
    baseUrl: `${REDUX_CONFIG.STEM_BASE_URL}/`,
  }),
  tagTypes: ["Auth"],
  endpoints: () => ({}),
});

const authSlice = createSlice({
  name: "auth",
  initialState: {
    token: null as string | null,
    user: null as unknown,
  },
  reducers: {
    clearAuth: (state) => {
      state.token = null;
      state.user = null;
    },
  },
});

export const { clearAuth } = authSlice.actions;
export const authReducer = authSlice.reducer;
