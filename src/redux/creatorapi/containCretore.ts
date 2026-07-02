import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { REDUX_CONFIG } from "../config";

export const creatorApi = createApi({
  reducerPath: "creatorApi",
  baseQuery: fetchBaseQuery({
    baseUrl: `${REDUX_CONFIG.STEM_BASE_URL}/`,
  }),
  tagTypes: ["Creator"],
  endpoints: () => ({}),
});
