/**
 * News feed per category tab. Tag keys: match | social | offField
 */

const img = (seed, w = 800, h = 480) =>
  `https://picsum.photos/seed/${seed}/${w}/${h}`;

export const NEWS_TABS = [
  { id: "all", label: "All" },
  { id: "trending", label: "Trending News" },
  { id: "latest", label: "Latest News" },
 
 
];

/** @type {Record<string, 'match' | 'social' | 'offField'>} */
const TAG = {
  match: "match",
  social: "social",
  offField: "offField",
};

function feedForTab(tabId) {
  const scope =
    tabId === "all"
      ? ""
      : ` — ${NEWS_TABS.find((t) => t.id === tabId)?.label ?? ""}`;

  return {
    featured: {
      id: "feat",
      tag: TAG.match,
      title: `India Clinched Historic Test Series Win in Australia After 32 Years${scope}`,
      excerpt:
        "A memorable series sealed with discipline, pace, and batting depth across conditions away from home.",
      imageUri: img(`news-feat-${tabId}`),
      dateLabel: "31 Oct 2021",
    },
    compact: [
      {
        id: "c1",
        title: `Selectors name squad for next white-ball block${scope}`,
        source: "",
        timeAgo: "2 hours ago",
        thumbUri: img(`news-c1-${tabId}`, 200, 200),
      },
      {
        id: "c2",
        title: `Injury update: key pacer cleared to bowl${scope}`,
        source: "",
        timeAgo: "5 hours ago",
        thumbUri: img(`news-c2-${tabId}`, 200, 200),
      },
      {
        id: "c3",
        title: `Coach hails bench strength after tight finish${scope}`,
        source: "",
        timeAgo: "Yesterday",
        thumbUri: img(`news-c3-${tabId}`, 200, 200),
      },
    ],
    breaking: [
      {
        id: "b1",
        tag: TAG.match,
        title: `Stadium sell-out expected for decider${scope}`,
        excerpt:
          "Fans queue overnight as the city prepares for a capacity crowd and live entertainment.",
        imageUri: img(`news-b1-${tabId}`),
        timeAgo: "2 hours ago",
      },
      {
        id: "b2",
        tag: TAG.social,
        title: `Star batter’s post-match message to fans${scope}`,
        excerpt:
          "A heartfelt note thanking supporters after a gritty hundred under pressure.",
        imageUri: img(`news-b2-${tabId}`),
        timeAgo: "4 hours ago",
      },
      {
        id: "b3",
        tag: TAG.offField,
        title: `Charity drive nets record donations${scope}`,
        excerpt:
          "Players and franchises combine for community clinics and youth scholarships.",
        imageUri: img(`news-b3-${tabId}`),
        timeAgo: "6 hours ago",
      },
    ],
    trending: [
      {
        id: "t1",
        tag: TAG.match,
        title: `Last-ball thriller decides league table${scope}`,
        excerpt:
          "Two wickets in two balls flipped the chase as the lower order held nerve.",
        imageUri: img(`news-t1-${tabId}`),
        timeAgo: "1 hour ago",
      },
      {
        id: "t2",
        tag: TAG.social,
        title: `Rival captains share light moment at toss${scope}`,
        excerpt:
          "Mic’d-up chat wins fans online as both sides praise the surface and conditions.",
        imageUri: img(`news-t2-${tabId}`),
        timeAgo: "3 hours ago",
      },
      {
        id: "t3",
        tag: TAG.match,
        title: `Young opener stakes claim with maiden ton${scope}`,
        excerpt:
          "Patient start, explosive finish — the template coaches wanted to see.",
        imageUri: img(`news-t3-${tabId}`),
        timeAgo: "8 hours ago",
      },
    ],
  };
}

const cache = {};

export function getNewsFeedForTab(tabId) {
  if (!cache[tabId]) {
    cache[tabId] = feedForTab(tabId);
  }
  return cache[tabId];
}

/**
 * Resolve a single article for the detail screen (same ids as list cards per tab).
 * @returns {null | {
 *   id: string,
 *   tabId: string,
 *   title: string,
 *   subtitle: string,
 *   heroUri: string,
 *   categoryLabel: string,
 *   publishedLabel: string,
 *   readMinutes: number,
 *   bodyBlocks: Array<{ type: 'p' | 'h2' | 'quote', text: string }>,
 *   epicSection: { title: string, leftUri: string, rightUri: string },
 *   youMayAlsoLike: Array<{ id: string, category: string, title: string, imageUri: string }>,
 *   relatedStories: Array<{ id: string, category: string, title: string, thumbUri: string, timeAgo: string }>,
 *   trendingHeadlines: string[],
 *   cta: { title: string, buttonLabel: string },
 * }}
 */
export function getNewsDetailForArticle(tabId, articleId) {
  const feed = getNewsFeedForTab(tabId);
  const scope =
    tabId === "all"
      ? ""
      : ` — ${NEWS_TABS.find((t) => t.id === tabId)?.label ?? ""}`;

  let title = "";
  let subtitle = "";
  let heroUri = "";
  let categoryLabel = "NEWS";

  if (feed.featured.id === articleId) {
    title = feed.featured.title;
    subtitle = feed.featured.excerpt;
    heroUri = feed.featured.imageUri;
    categoryLabel = "MATCH NEWS";
  } else {
    const c = feed.compact.find((x) => x.id === articleId);
    if (c) {
      title = c.title;
      subtitle = c.timeAgo;
      heroUri = c.thumbUri;
      categoryLabel = "NEWS";
    } else {
      const b = [...feed.breaking, ...feed.trending].find(
        (x) => x.id === articleId,
      );
      if (b) {
        title = b.title;
        subtitle = b.excerpt;
        heroUri = b.imageUri;
        categoryLabel =
          b.tag === "match"
            ? "MATCH NEWS"
            : b.tag === "social"
              ? "SOCIAL NEWS"
              : "OFF-FIELD";
      }
    }
  }

  if (!title) return null;

  const p = (s) => s + scope;

  const bodyBlocks = [
    {
      type: "p",
      text: p(
        "The atmosphere was electric as both sides traded momentum through the middle overs. Fielders flew, reviews burned, and the crowd rode every boundary like a wave.",
      ),
    },
    {
      type: "h2",
      text: p("India's Power-Packed Innings"),
    },
    {
      type: "p",
      text: p(
        "The top order laid a platform before the finishers took over, targeting the shorter side and running hard between the wickets. Spinners were picked off in clusters as the run rate climbed steadily.",
      ),
    },
    {
      type: "h2",
      text: p("Pakistan's Valiant Chase"),
    },
    {
      type: "p",
      text: p(
        "The chase stayed in reach until the penultimate over, when a clutch over shifted pressure. Lower-order courage kept hopes alive until the final delivery decided it all.",
      ),
    },
    {
      type: "quote",
      text: p(
        "This is what India vs Pakistan cricket does to you — you forget the scorecard and remember the moments.",
      ),
    },
    {
      type: "p",
      text: p(
        "Coaches praised execution under noise, while analysts pointed to field placements and match-ups that swung key passages of play.",
      ),
    },
  ];

  return {
    id: articleId,
    tabId,
    title,
    subtitle,
    heroUri,
    categoryLabel,
    publishedLabel: feed.featured.dateLabel,
    readMinutes: 12,
    bodyBlocks,
    epicSection: {
      title: p("Epic Moments from the Match"),
      leftUri: img(`epic-l-${tabId}-${articleId}`, 400, 560),
      rightUri: img(`epic-r-${tabId}-${articleId}`, 400, 560),
    },
    youMayAlsoLike: [
      {
        articleId: feed.breaking[1]?.id ?? "b2",
        category: "MATCH REPORT",
        title: feed.breaking[1]?.title ?? p("CSK vs GT: All-Round Show Seals Victory"),
        imageUri: feed.breaking[1]?.imageUri ?? img(`ym1-${tabId}`, 640, 400),
      },
      {
        articleId: feed.trending[0]?.id ?? "t1",
        category: "NEWS",
        title: feed.trending[0]?.title ?? p("Playoff Picture: What Each Win Means"),
        imageUri: feed.trending[0]?.imageUri ?? img(`ym2-${tabId}`, 640, 400),
      },
    ],
    relatedStories: [
      {
        articleId: feed.compact[0]?.id ?? "c1",
        category: "PLAYER",
        title: feed.compact[0]?.title ?? p("What Makes Kohli's Form So Unstoppable This Season?"),
        thumbUri: feed.compact[0]?.thumbUri ?? img(`rs1-${tabId}`, 200, 200),
        timeAgo: feed.compact[0]?.timeAgo ?? "3 hrs ago",
      },
      {
        articleId: feed.breaking[2]?.id ?? "b3",
        category: "IPL NEWS",
        title: feed.breaking[2]?.title ?? p("Franchise Confirms Overseas Signing for Knockouts"),
        thumbUri: feed.breaking[2]?.imageUri ?? img(`rs2-${tabId}`, 200, 200),
        timeAgo: feed.breaking[2]?.timeAgo ?? "5 hrs ago",
      },
      {
        articleId: feed.trending[1]?.id ?? "t2",
        category: "FEATURE",
        title: feed.trending[1]?.title ?? p("How Venues Are Preparing for the Final Week"),
        thumbUri: feed.trending[1]?.imageUri ?? img(`rs3-${tabId}`, 200, 200),
        timeAgo: feed.trending[1]?.timeAgo ?? "Yesterday",
      },
    ],
    trendingHeadlines: [
      p("Last-over drama in derby clash"),
      p("Spinner's spell turns match on its head"),
      p("Injury cloud over key all-rounder"),
      p("Points table shuffle after thriller"),
      p("Young gun earns maiden call-up"),
    ],
    cta: {
      title: p("MATCH HIGHLIGHTS: Full Match Replay"),
      buttonLabel: "Watch Now",
    },
  };
}
