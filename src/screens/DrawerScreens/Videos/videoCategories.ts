/** CMS `videos?category=` slugs — align with `VIDEO_TABS` ids in `VideoDummy.js`. */
export const INTERVIEWS_CMS_CATEGORY = "interviews";

/** Tab `id` → CMS category query (empty string = omit `category` = all). */
export const VIDEO_TAB_TO_CMS_CATEGORY: Record<string, string> = {
  other: "",
  "match-highlights": "match-highlights",
  "epic-moments": "epic-moments",
  "latest-videos": "latest-videos",
  highlights: "highlights",
  epicMoments: "epic-moments",
  interviews: "interviews",
  press: "press",
};

/** Home `HomeDummy` `HOME_VIDEO_TABS` id → CMS `videos?category=` slug (same as Videos screen). */
export const HOME_VIDEO_TAB_TO_CMS_CATEGORY: Record<string, string> = {
  latest: "latest-videos",
  highlights: "match-highlights",
  epic: "epic-moments",
};

export { formatDuration } from "../../../utils/formatVideoDuration";