import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { REDUX_CONFIG } from "../config";

export const apiSlice = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({
    baseUrl: `${REDUX_CONFIG.STEM_BASE_URL}/`,
  }),
  tagTypes: [],
  endpoints: () => ({}),
});
