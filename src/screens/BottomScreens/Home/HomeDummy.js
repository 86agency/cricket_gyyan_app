/**
 * Home feed dummy data. Videos: tab id → list (see HOME_VIDEO_TABS).
 */

const img = (seed, w = 400, h = 600) =>
  `https://picsum.photos/seed/${seed}/${w}/${h}`;

/** Top strip — country codes matching ICC_FLAGS keys (one code per flag; LK = Sri Lanka, do not also list SL). */
export const HOME_FLAG_CODES = [
  "IN",
  "PK",
  "NED",
  "AU",
  "ZA",
  "LK",
  "BD",
  "AF",
  "GB",
  "NZ",
];

export const LIVE_MATCHES = [
  {
    id: "m1",
    live: true,
    matchInfo: "16th Match, Group B",
    teamA: { name: "India", short: "IND", score: "327/3", code: "IN" },
    teamB: { name: "Pakistan", short: "PAK", score: "27/9", code: "PK" },
    status: "Pakistan needs 300 runs in 3 balls",
  },
  {
    id: "m2",
    live: true,
    matchInfo: "Final, T20 Series",
    teamA: { name: "Australia", short: "AUS", score: "189/5", code: "AU" },
    teamB: { name: "England", short: "ENG", score: "178/8", code: "GB" },
    status: "Australia won by 11 runs",
  },
  {
    id: "m3",
    live: true,
    matchInfo: "3rd ODI",
    teamA: { name: "New Zealand", short: "NZ", score: "256/7", code: "NZ" },
    teamB: { name: "South Africa", short: "SA", score: "240", code: "ZA" },
    status: "NZ need 12 runs in 8 balls",
  },
];

export const TRENDING_NEWS_FEATURED = {
  id: "tnf1",
  category: "ICC Women's Team",
  title: "The Evolution of T20 Batting: A Statistical Deep Dive",
  imageUri: img("home-trend-feature", 900, 500),
};

/** Videos: tabs + per-tab lists (horizontal scroll) */
export const HOME_VIDEO_TABS = [
  { id: "latest", label: "Latest Videos" },
  { id: "highlights", label: "Match Highlights" },
  { id: "epic", label: "Epic Moments" },
];

export const homeVideosByTab = {
  latest: [
    {
      id: "lv1",
      title: "RCB Unbox Event 2025",
      subtitle: "Royal Challengers Bengaluru (RCB)",
      category: "NEWS IPL 2025",
      thumbUri: img("home-v-lv1", 400, 640),
    },
    {
      id: "lv2",
      title: "Captain’s Press Conference",
      subtitle: "India vs Australia",
      category: "PRESS",
      thumbUri: img("home-v-lv2", 400, 640),
    },
    {
      id: "lv3",
      title: "Training Day Highlights",
      subtitle: "National Cricket Academy",
      category: "TRAINING",
      thumbUri: img("home-v-lv3", 400, 640),
    },
  ],
  highlights: [
    {
      id: "hl1",
      title: "Last Over Thriller",
      subtitle: "World Cup 2023",
      category: "MATCH",
      thumbUri: img("home-v-hl1", 400, 640),
    },
    {
      id: "hl2",
      title: "Sixes in a Row",
      subtitle: "IPL Final",
      category: "HIGHLIGHTS",
      thumbUri: img("home-v-hl2", 400, 640),
    },
    {
      id: "hl3",
      title: "Hat-trick ball",
      subtitle: "T20I Series",
      category: "MATCH",
      thumbUri: img("home-v-hl3", 400, 640),
    },
  ],
  epic: [
    {
      id: "ep1",
      title: "Catch of the Decade",
      subtitle: "Slip cordon",
      category: "EPIC",
      thumbUri: img("home-v-ep1", 400, 640),
    },
    {
      id: "ep2",
      title: "Fastest 50",
      subtitle: "Powerplay carnage",
      category: "EPIC",
      thumbUri: img("home-v-ep2", 400, 640),
    },
    {
      id: "ep3",
      title: "Super Over Finish",
      subtitle: "Stadium eruption",
      category: "EPIC",
      thumbUri: img("home-v-ep3", 400, 640),
    },
  ],
};

export const IPL_2026_FEATURE = {
  id: "ipl26",
  title: "IPL 2026: What to expect from the next auction window",
  excerpt:
    "Franchises weigh retention strategies as star players eye fresh deals ahead of the mega auction.",
  imageUri: img("home-ipl26", 900, 480),
};

export const TRENDING_NEWS_COMPACT = [
  {
    id: "nc1",
    title: "Harry Brook named England's white-ball captain",
    thumbUri: img("home-nc1", 160, 160),
  },
  {
    id: "nc2",
    title: "Spinner ruled out for two weeks with finger strain",
    thumbUri: img("home-nc2", 160, 160),
  },
  {
    id: "nc3",
    title: "Venue inspection complete for upcoming Test series",
    thumbUri: img("home-nc3", 160, 160),
  },
];

/** ISO-style keys for live matches + home strip */
export const ICC_FLAGS = {
  IN: "https://flagcdn.com/w320/in.png",
  PK: "https://flagcdn.com/w320/pk.png",
  AU: "https://flagcdn.com/w320/au.png",
  GB: "https://flagcdn.com/w320/gb.png",
  /** Common cricket feed label for England (men’s / women’s). */
  ENG: "https://flagcdn.com/w320/gb.png",
  NZ: "https://flagcdn.com/w320/nz.png",
  ZA: "https://flagcdn.com/w320/za.png",
  LK: "https://flagcdn.com/w320/lk.png",
  /** Same flag as LK — kept for match data that uses `SL`. */
  SL: "https://flagcdn.com/w320/lk.png",
  NED: "https://flagcdn.com/w320/nl.png",
  BD: "https://flagcdn.com/w320/bd.png",
  AF: "https://flagcdn.com/w320/af.png",
  IE: "https://flagcdn.com/w320/ie.png",
  ZW: "https://flagcdn.com/w320/zw.png",
  NP: "https://flagcdn.com/w320/np.png",
  OM: "https://flagcdn.com/w320/om.png",
  KW: "https://flagcdn.com/w320/kw.png",
  QA: "https://flagcdn.com/w320/qa.png",
  US: "https://flagcdn.com/w320/us.png",
  AE: "https://flagcdn.com/w320/ae.png",
};


export function flagUrlForCode(code) {
  const key = String(code).toUpperCase();
  return ICC_FLAGS[key] ?? ICC_FLAGS.IN;
}

