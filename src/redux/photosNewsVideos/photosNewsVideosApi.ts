import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { REDUX_CONFIG } from "../config";

export type CmsNewsArticleDto = {
  _id: string;
  title?: string;
  content?: string;
  author?: string;
  publishDate?: string;
  category?: string;
  newsImage?: string;
  feedSlot?: string;
  tags?: string[];
};

export type GetCmsNewsFeedArgs = {
  tabId: string;
  page?: number;
  limit?: number;
};

/** One page from CMS news list + pagination hint for infinite scroll. */
export type CmsNewsFeedResult = {
  articles: CmsNewsArticleDto[];
  page: number;
  limit: number;
  hasMore: boolean;
};

export type GetGalleryPhotosArgs = {
  page?: number;
  limit?: number;
};

export type GalleryPhotoDto = {
  _id: string;
  imageUrl?: string;
  caption?: string;
};

export type GalleryPhotosPage = {
  photos: GalleryPhotoDto[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

/** CMS video document (fields vary by backend — keep optional). */
export type CmsVideoDto = {
  _id: string;
  id?: string;
  title?: string;
  description?: string;
  content?: string;
  category?: string;
  thumbnail?: string;
  videoImage?: string;
  imageUrl?: string;
  newsImage?: string;
  videoUrl?: string;
  duration?: string | number;
  duration_label?: string;
  length?: string;
  author?: string;
  playerName?: string;
  speaker?: string;
  tags?: string[];
  publishDate?: string;
  createdAt?: string;
  series?: string;
  trending?: boolean;
};

export type GetCmsVideosArgs = {
  page?: number;
  limit?: number;
  /** CMS query param e.g. `interviews`, `highlights` */
  category?: string;
};

export type CmsVideosPage = {
  videos: CmsVideoDto[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

function categoryMatchesTab(tabId: string, categoryRaw: string): boolean {
  const c = (categoryRaw || "").toLowerCase();
  switch (tabId) {
    case "all":
      return true;
    case "latest":
    case "trending":
      // API already scopes by `category=`; accept rows so client filter does not drop valid items.
      return true;
    case "international":
      return c === "international";
    case "t20":
      return c.includes("t20");
    case "women":
      return c.includes("women");
    case "ipl":
      return c.includes("ipl") || c.includes("auction");
    case "domestic":
      return c.includes("domestic");
    default:
      return true;
  }
}

/** Maps UI tab to CMS `category` query param (omit for “all”). */
function tabIdToNewsCategoryParam(tabId: string): string | undefined {
  const t = (tabId || "").trim().toLowerCase();
  if (!t || t === "all") return undefined;
  return t;
}

function normalizeVideoRow(raw: Record<string, unknown>, index: number): CmsVideoDto {
  const _id = String(raw._id ?? raw.id ?? `cms-video-${index}`);
  return { ...raw, _id } as CmsVideoDto;
}

export const photosNewsVideosApi = createApi({
  reducerPath: "photosNewsVideosApi",
  baseQuery: fetchBaseQuery({
    baseUrl: `${REDUX_CONFIG.IMG_BASE_URL}/`,
  }),
  tagTypes: ["Media", "Video", "News", "Photo"],
  endpoints: (builder) => ({
    /** CMS: `data.photos`, `data.page`, `data.limit`, `data.total`, `data.totalPages` */
    getGalleryPhotos: builder.query<GalleryPhotosPage, GetGalleryPhotosArgs>({
      query: (raw) => {
        const { page = 1, limit = 10 } = raw ?? {};
        return `photos?page=${page}&limit=${limit}`;
      },
      transformResponse: (response: unknown): GalleryPhotosPage => {
        const r = response as {
          data?: {
            photos?: GalleryPhotoDto[];
            page?: number;
            limit?: number;
            total?: number;
            totalPages?: number;
          };
        };
        const d = r?.data;
        return {
          photos: Array.isArray(d?.photos) ? d.photos : [],
          page: d?.page ?? 1,
          limit: d?.limit ?? 10,
          total: d?.total ?? 0,
          totalPages: Math.max(1, d?.totalPages ?? 1),
        };
      },
    }),
   
    getCmsNewsFeed: builder.query<CmsNewsFeedResult, GetCmsNewsFeedArgs>({
      query: ({ tabId, page = 1, limit = 20 }) => {
        const p = Math.max(1, page);
        const l = Math.min(50, Math.max(1, limit));
        const cat = tabIdToNewsCategoryParam(tabId);
        let q = `news?page=${p}&limit=${l}&sort=publishDate&sortOrder=desc`;
        if (cat) q += `&category=${encodeURIComponent(cat)}`;
        return q;
      },
      transformResponse: (response: unknown, _meta, arg) => {
        const r = response as {
          data?: {
            news?: CmsNewsArticleDto[];
            page?: number;
            limit?: number;
            total?: number;
            totalPages?: number;
          };
        };
        const d = r?.data;
        const list = Array.isArray(d?.news) ? d.news! : [];
        const filtered = list.filter((n) =>
          categoryMatchesTab(arg.tabId, String(n.category ?? "")),
        );
        const page = Number(d?.page ?? arg.page ?? 1) || 1;
        const limit = Number(d?.limit ?? arg.limit ?? 20) || 20;
        const totalPages =
          typeof d?.totalPages === "number" && !Number.isNaN(d.totalPages)
            ? d.totalPages
            : undefined;
        const total =
          typeof d?.total === "number" && !Number.isNaN(d.total)
            ? d.total
            : undefined;

        let hasMore: boolean;
        if (totalPages != null && totalPages > 0) {
          hasMore = page < totalPages;
        } else if (total != null && total > 0) {
          hasMore = page * limit < total;
        } else {
          hasMore = filtered.length >= limit;
        }

        return { articles: filtered, page, limit, hasMore };
      },
    }),
    getAllNews: builder.query<any, void>({
      query: () => "news",
    }),
    /**
     * CMS: `GET /videos?page=&limit=&category=`
     * Example: `videos?page=1&limit=9&category=interviews`
     */
    getCmsVideosPage: builder.query<CmsVideosPage, GetCmsVideosArgs>({
      query: ({ page = 1, limit = 9, category }) => {
        const p = Math.max(1, page);
        const l = Math.min(50, Math.max(1, limit));
        const cat = category?.trim();
        const q = `page=${p}&limit=${l}`;
        const catQ = cat
          ? `&category=${encodeURIComponent(cat)}`
          : "";
        return `videos?${q}${catQ}`;
      },
      transformResponse: (response: unknown): CmsVideosPage => {
        const r = response as {
          data?: {
            videos?: unknown[];
            data?: unknown[];
            page?: number;
            limit?: number;
            total?: number;
            totalPages?: number;
          };
        };
        const d = r?.data;
        const rawList = Array.isArray(d?.videos)
          ? d!.videos!
          : Array.isArray(d?.data)
            ? d!.data!
            : [];
        const videos = rawList.map((row, i) =>
          normalizeVideoRow(row as Record<string, unknown>, i),
        );
        return {
          videos,
          page: d?.page ?? 1,
          limit: d?.limit ?? 9,
          total: d?.total ?? videos.length,
          totalPages: Math.max(1, d?.totalPages ?? 1),
        };
      },
    }),
    getVideoById: builder.query<unknown, string>({
      query: (id) => `videos/${id}`,
      transformResponse: (response: unknown) => {
        const r = response as { data?: unknown };
        const layer = r?.data;
        if (layer && typeof layer === "object" && layer !== null && "data" in layer) {
          return (layer as { data?: unknown }).data ?? layer;
        }
        return layer ?? response;
      },
    }),
    getNewsById: builder.query<CmsNewsArticleDto, string>({
      query: (id) => `news/${id}`,
      transformResponse: (response: unknown) => {
        const r = response as { data?: CmsNewsArticleDto };
        return r?.data as CmsNewsArticleDto;
      },
    }),
    getPhotoById: builder.query({
      query: (id) => `photos/${id}`,
      transformResponse: (response) => response?.data,
    }),

    getNewsByCategory: builder.query<any, string>({
      query: (category) => ({
        url: "news",
        params: { category },
      }),
    }),

    getTrendingPlayershomepage: builder.query<any, void>({
      query: () => "players/trending-players",
    }),
  }),
});

export const {
  useGetGalleryPhotosQuery,
  useGetCmsNewsFeedQuery,
  useGetAllNewsQuery,
  useGetCmsVideosPageQuery,
  useGetVideoByIdQuery,
  useGetNewsByIdQuery,
  useGetPhotoByIdQuery,
  useGetNewsByCategoryQuery,
  useGetTrendingPlayershomepageQuery,
} = photosNewsVideosApi;
