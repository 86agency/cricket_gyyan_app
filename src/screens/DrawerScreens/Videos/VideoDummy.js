/**
 * Dummy video feed per category tab. Shapes match what VideosScreen + components expect.
 */

const thumb = (seed, w = 400, h = 225) =>
  `https://picsum.photos/seed/${seed}/${w}/${h}`;

const portrait = (seed) => `https://picsum.photos/seed/${seed}/300/420`;


export const VIDEO_TABS = [
  { id: "other", label: "All" },
  { id: "match-highlights", label: "Highlights" },
  { id: "epic-moments", label: "Epic Moments" },
  { id: "latest-videos", label: "latest Videos" }
];

const baseFeatured = {
  id: "feat-1",
  title: "India vs Australia Epic Final Match Highlights",
  duration: "12:45",
  thumbnail: thumb("stadium1", 800, 450),
  badge: "FEATURED",
};

const gridHighlights = [
  {
    id: "g1",
    title: "India vs Pakistan – Match",
    duration: "3:42",
    thumbnail: thumb("cricket1"),
    tournament: "World Cup 2023",
    timeAgo: "5 hours ago",
    trending: true,
  },
  {
    id: "g2",
    title: "Rohit Sharma 189*",
    duration: "8:12",
    thumbnail: thumb("cricket2"),
    tournament: "Border-Gavaskar",
    timeAgo: "1 day ago",
    trending: false,
  },
  {
    id: "g3",
    title: "Last Over Thriller",
    duration: "6:01",
    thumbnail: thumb("cricket3"),
    tournament: "IPL 2024",
    timeAgo: "2 days ago",
    trending: true,
  },
  {
    id: "g4",
    title: "Spin Masterclass",
    duration: "4:55",
    thumbnail: thumb("cricket4"),
    tournament: "Asia Cup",
    timeAgo: "3 days ago",
    trending: false,
  },
];

const worldCupItems = [
  {
    id: "wc1",
    title: "Final – Winning moment",
    duration: "9:20",
    thumbnail: thumb("trophy1", 320, 180),
    tournament: "World Cup 2023",
  },
  {
    id: "wc2",
    title: "Semi-final highlights",
    duration: "11:05",
    thumbnail: thumb("trophy2", 320, 180),
    tournament: "World Cup 2023",
  },
  {
    id: "wc3",
    title: "Group stage best",
    duration: "7:33",
    thumbnail: thumb("trophy3", 320, 180),
    tournament: "World Cup 2023",
  },
];

const epicItems = [
  {
    id: "e1",
    title: "Six out of the ground",
    duration: "0:45",
    thumbnail: portrait("epic1"),
  },
  {
    id: "e2",
    title: "Hat-trick ball",
    duration: "1:12",
    thumbnail: portrait("epic2"),
  },
  {
    id: "e3",
    title: "Diving catch",
    duration: "0:38",
    thumbnail: portrait("epic3"),
  },
  {
    id: "e4",
    title: "Super over finish",
    duration: "2:04",
    thumbnail: portrait("epic4"),
  },
];

const trendingItems = [
  {
    id: "t1",
    title: "Virat Kohli century",
    duration: "5:22",
    thumbnail: thumb("trend1"),
    tournament: "Test Series",
    timeAgo: "4 hours ago",
    trending: true,
  },
  {
    id: "t2",
    title: "Bumrah yorkers",
    duration: "3:10",
    thumbnail: thumb("trend2"),
    tournament: "ODI Series",
    timeAgo: "8 hours ago",
    trending: true,
  },
];

function chunkPairs(items) {
  const rows = [];
  for (let i = 0; i < items.length; i += 2) {
    rows.push({
      type: "gridRow",
      key: `gr-${items[i].id}-${items[i + 1]?.id ?? "x"}`,
      left: items[i],
      right: items[i + 1],
    });
  }
  return rows;
}

function buildFeed({
  featured,
  grid,
  worldCup,
  epic,
  trending,
  includeWorldCup = true,
  includeEpic = true,
  includeTrending = true,
}) {
  const rows = [];
  if (featured) {
    rows.push({
      type: "featured",
      key: "featured",
      data: featured,
    });
  }
  rows.push(...chunkPairs(grid));
  if (includeWorldCup && worldCup?.length) {
    rows.push({
      type: "section",
      key: "sec-wc",
      title: "World Cup Highlights",
      showTrendingIcon: false,
    });
    rows.push({
      type: "horizontal",
      key: "hor-wc",
      items: worldCup,
    });
  }
  if (includeEpic && epic?.length) {
    rows.push({
      type: "section",
      key: "sec-epic",
      title: "Epic Moments",
      showTrendingIcon: false,
    });
    rows.push(...chunkPairsEpic(epic));
  }
  if (includeTrending && trending?.length) {
    rows.push({
      type: "section",
      key: "sec-tr",
      title: "Trending in Cricket",
      showTrendingIcon: true,
    });
    rows.push(...chunkPairs(trending));
  }
  return rows;
}

function chunkPairsEpic(items) {
  const rows = [];
  for (let i = 0; i < items.length; i += 2) {
    rows.push({
      type: "epicRow",
      key: `er-${items[i].id}-${items[i + 1]?.id ?? "x"}`,
      left: items[i],
      right: items[i + 1],
    });
  }
  return rows;
}

/** Highlights – full layout */
const highlightsFeed = buildFeed({
  featured: baseFeatured,
  grid: gridHighlights,
  worldCup: worldCupItems,
  epic: epicItems,
  trending: trendingItems,
});

/** Epic Moments tab – different copy + focus on epic + grid */
const epicMomentsFeed = buildFeed({
  featured: {
    ...baseFeatured,
    id: "feat-epic",
    title: "Greatest Epic Moments – Compilation",
    duration: "18:30",
    thumbnail: thumb("epicfeat", 800, 450),
    badge: "FEATURED",
  },
  grid: gridHighlights.map((v, i) => ({
    ...v,
    id: `em-${v.id}`,
    title: `Epic: ${v.title}`,
  })),
  worldCup: worldCupItems.map((v) => ({ ...v, id: `wc-em-${v.id}` })),
  epic: epicItems.map((v) => ({
    ...v,
    title: `Classic: ${v.title}`,
  })),
  trending: trendingItems.map((v) => ({ ...v, id: `tr-em-${v.id}` })),
});

/** Interviews – featured + grid + fewer sections */
const interviewsFeed = buildFeed({
  featured: {
    id: "feat-int",
    title: "Exclusive: Captain’s Corner – Full Interview",
    duration: "24:10",
    thumbnail: thumb("interview1", 800, 450),
    badge: "FEATURED",
  },
  grid: [
    {
      id: "i1",
      title: "Post-match presser",
      duration: "12:03",
      thumbnail: thumb("int1"),
      tournament: "Press room",
      timeAgo: "6 hours ago",
      trending: false,
    },
    {
      id: "i2",
      title: "Young star speaks",
      duration: "8:44",
      thumbnail: thumb("int2"),
      tournament: "Studio",
      timeAgo: "1 day ago",
      trending: true,
    },
    {
      id: "i3",
      title: "Coach analysis",
      duration: "15:20",
      thumbnail: thumb("int3"),
      tournament: "Analysis desk",
      timeAgo: "2 days ago",
      trending: false,
    },
    {
      id: "i4",
      title: "Legends roundtable",
      duration: "22:01",
      thumbnail: thumb("int4"),
      tournament: "Special",
      timeAgo: "3 days ago",
      trending: false,
    },
  ],
  worldCup: worldCupItems.slice(0, 2).map((v) => ({
    ...v,
    id: `int-${v.id}`,
    title: `Interview: ${v.title}`,
  })),
  epic: epicItems.slice(0, 2),
  trending: trendingItems,
  includeEpic: true,
});

/** Press – minimal: featured + grid only */
const pressFeed = [
  {
    type: "featured",
    key: "featured",
    data: {
      id: "feat-press",
      title: "ICC Press Conference – Tournament Draw",
      duration: "45:00",
      thumbnail: thumb("press1", 800, 450),
      badge: "LIVE",
    },
  },
  ...chunkPairs([
    {
      id: "p1",
      title: "Media briefing",
      duration: "18:22",
      thumbnail: thumb("press2"),
      tournament: "ICC HQ",
      timeAgo: "Today",
      trending: false,
    },
    {
      id: "p2",
      title: "Selection committee",
      duration: "9:55",
      thumbnail: thumb("press3"),
      tournament: "Announcement",
      timeAgo: "Yesterday",
      trending: false,
    },
    {
      id: "p3",
      title: "Player availability",
      duration: "6:40",
      thumbnail: thumb("press4"),
      tournament: "Update",
      timeAgo: "2 days ago",
      trending: true,
    },
    {
      id: "p4",
      title: "Venue inspection",
      duration: "4:12",
      thumbnail: thumb("press5"),
      tournament: "Tour",
      timeAgo: "3 days ago",
      trending: false,
    },
  ]),
];

export const videoFeedByTab = {
  highlights: highlightsFeed,
  epicMoments: epicMomentsFeed,
  interviews: interviewsFeed,
  press: pressFeed,
};

export function getVideoFeedForTab(tabId) {
  return videoFeedByTab[tabId] ?? highlightsFeed;
}
