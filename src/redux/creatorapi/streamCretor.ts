import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { REDUX_CONFIG } from "../config";

export const streamCreator = createApi({
  reducerPath: "streamCreator",
  baseQuery: fetchBaseQuery({
    baseUrl: `${REDUX_CONFIG.STEM_BASE_URL}/`,
  }),
  tagTypes: ["Stream"],
  endpoints: () => ({}),
});
