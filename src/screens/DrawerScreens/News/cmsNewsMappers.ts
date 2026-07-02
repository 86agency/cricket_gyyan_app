import { REDUX_CONFIG } from "../../../redux/config";
import type { CompactNews } from "./components/SmallNewsItem";
import type { FeaturedNews } from "./components/FeaturedNewsCard";
import type { LargeNews, NewsTagKind } from "./components/LargeNewsCard";

export type CmsNewsArticle = {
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

const CMS_OBJECT_ID_RE = /^[a-f0-9]{24}$/i;

export function isCmsNewsArticleId(id: string): boolean {
  return CMS_OBJECT_ID_RE.test(String(id).trim());
}

/** Absolute image URL for list/detail; handles relative CMS paths. */
export function resolveCmsNewsImageUri(raw?: string | null): string {
  const u = (raw ?? "").trim();
  if (!u) return "";
  if (/^https?:\/\//i.test(u)) return u;
  if (u.startsWith("//")) return `https:${u}`;
  const base = String(REDUX_CONFIG.IMG_BASE_URL).replace(/\/$/, "");
  const path = u.startsWith("/") ? u : `/${u}`;
  return `${base}${path}`;
}

function titleCaseWords(s: string): string {
  return s
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

/** Badge copy from feedSlot, first tag, or category (matches your CMS shape). */
export function cmsBadgeLabel(n: CmsNewsArticle): string {
  const slot = (n.feedSlot ?? "").trim().toLowerCase();
  if (slot === "breaking") return "BREAKING";
  if (slot.length > 0) {
    return slot.replace(/-/g, " ").toUpperCase();
  }
  const tag0 = n.tags?.find((t) => String(t).trim());
  if (tag0) {
    return String(tag0)
      .trim()
      .replace(/-/g, " ")
      .toUpperCase();
  }
  const cat = (n.category ?? "").trim().replace(/-/g, " ");
  if (cat) return titleCaseWords(cat).toUpperCase();
  return "NEWS";
}

function tagsPreview(n: CmsNewsArticle, maxTags = 3): string | undefined {
  const list = (n.tags ?? [])
    .map((t) => String(t).trim())
    .filter(Boolean)
    .slice(0, maxTags);
  if (!list.length) return undefined;
  return list.join(" · ");
}

/** Featured footer: relative time (falls back to calendar date). */
function featuredMetaLine(n: CmsNewsArticle): string {
  const rel = formatNewsTimeAgo(n.publishDate);
  const cal = formatNewsDateLabel(n.publishDate);
  if (rel) return rel;
  if (cal) return cal;
  return "—";
}

export function excerptFromContent(content?: string, max = 140): string {
  const t = (content ?? "").replace(/\s+/g, " ").trim();
  if (!t) return "";
  if (t.length <= max) return t;
  return `${t.slice(0, max).trim()}…`;
}

export function formatNewsTimeAgo(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const diffMs = Date.now() - d.getTime();
  if (diffMs < 0) return formatNewsDateLabel(iso);
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return formatNewsDateLabel(iso);
}

export function formatNewsDateLabel(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function tagFromCategory(category: string): NewsTagKind {
  const c = (category || "").toLowerCase();
  if (c.includes("women") || c.includes("social")) return "social";
  if (c.includes("charity") || c.includes("off-field")) return "offField";
  return "match";
}

export function cmsArticleToFeatured(n: CmsNewsArticle): FeaturedNews {
  const img = resolveCmsNewsImageUri(n.newsImage);
  return {
    id: n._id,
    title: (n.title ?? "").trim(),
    excerpt: excerptFromContent(n.content, 160),
    imageUri: img,
    badgeLabel: cmsBadgeLabel(n),
    dateLabel: featuredMetaLine(n),
  };
}

export function cmsArticleToCompact(n: CmsNewsArticle): CompactNews {
  const img = resolveCmsNewsImageUri(n.newsImage);
  return {
    id: n._id,
    title: (n.title ?? "").trim(),
    source: "",
    timeAgo: formatNewsTimeAgo(n.publishDate) || formatNewsDateLabel(n.publishDate) || "—",
    thumbUri: img,
    tagsPreview: tagsPreview(n),
    badgeLabel: cmsBadgeLabel(n),
  };
}

export function cmsArticleToLarge(n: CmsNewsArticle): LargeNews {
  const img = resolveCmsNewsImageUri(n.newsImage);
  return {
    id: n._id,
    title: (n.title ?? "").trim(),
    excerpt: excerptFromContent(n.content, 160),
    imageUri: img,
    timeAgo: formatNewsTimeAgo(n.publishDate) || formatNewsDateLabel(n.publishDate) || "—",
    tag: tagFromCategory(n.category ?? ""),
    badgeLabel: cmsBadgeLabel(n),
  };
}

export type CmsMappedFeed = {
  featured: FeaturedNews;
  compact: CompactNews[];
  breaking: LargeNews[];
  trending: LargeNews[];
};

/** Map list → featured + 3 compact + split rest into breaking / trending. */
export function buildFeedFromCmsArticles(list: CmsNewsArticle[]): CmsMappedFeed | null {
  if (!list.length) return null;
  const featured = cmsArticleToFeatured(list[0]);
  const compact = list.slice(1, 4).map(cmsArticleToCompact);
  const rest = list.slice(4).map(cmsArticleToLarge);
  const mid = Math.max(1, Math.ceil(rest.length / 2));
  return {
    featured,
    compact,
    breaking: rest.slice(0, mid),
    trending: rest.slice(mid),
  };
}
