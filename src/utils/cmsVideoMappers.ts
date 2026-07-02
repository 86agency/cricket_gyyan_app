import { REDUX_CONFIG } from "../redux/config";
import type { CmsVideoDto } from "../redux/photosNewsVideos/photosNewsVideosApi";
import type { GridVideo } from "../screens/DrawerScreens/Videos/components/VideoGridCard";
import { formatDuration } from "./formatVideoDuration";

export function resolveCmsVideoThumbnail(raw?: string | null): string {
  const u = (raw ?? "").trim();
  if (!u) return "";
  if (/^https?:\/\//i.test(u)) return u;
  if (u.startsWith("//")) return `https:${u}`;
  const base = String(REDUX_CONFIG.IMG_BASE_URL).replace(/\/$/, "");
  const path = u.startsWith("/") ? u : `/${u}`;
  return `${base}${path}`;
}

function excerpt(text: string, max: number): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (!t) return "";
  if (t.length <= max) return t;
  return `${t.slice(0, max).trim()}…`;
}

function timeAgoLabel(iso?: string): string | undefined {
  if (!iso?.trim()) return undefined;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return undefined;
  const diffMs = Date.now() - d.getTime();
  if (diffMs < 0) return undefined;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function cmsVideoToGridVideo(v: CmsVideoDto): GridVideo {
  const id = String(v._id ?? (v as { id?: string }).id ?? "").trim();
  return {
    id: id || `v-${Math.random().toString(36).slice(2)}`,
    title: String(v.title ?? "").trim() || "Video",
    duration: formatDuration(v.duration ?? v.duration_label ?? v.length),
    thumbnail: resolveCmsVideoThumbnail(
      v.thumbnail ?? v.videoImage ?? v.imageUrl ?? v.newsImage,
    ),
    tournament: String(v.category ?? v.series ?? "").trim() || undefined,
    timeAgo: timeAgoLabel(v.publishDate ?? v.createdAt),
    trending: Boolean(v.trending),
    subtitleHint:
      excerpt(String(v.description ?? v.content ?? "").trim(), 72) || undefined,
  };
}

export type InterviewListItem = {
  id: string;
  playerName: string;
  headline: string;
  description: string;
  imageUri: string;
};

export function cmsVideoToInterviewItem(v: CmsVideoDto): InterviewListItem {
  const tags = v.tags ?? [];
  const player = String(
    v.playerName ?? v.author ?? v.speaker ?? tags[0] ?? "Cricket Gyan",
  ).trim();
  const desc = String(v.description ?? v.content ?? "").trim();
  const id = String(v._id ?? (v as { id?: string }).id ?? "").trim();
  return {
    id: id || `iv-${Math.random().toString(36).slice(2)}`,
    playerName: player || "Cricket Gyan",
    headline: String(v.title ?? "").trim() || "Interview",
    description: excerpt(desc, 220),
    imageUri: resolveCmsVideoThumbnail(
      v.thumbnail ?? v.videoImage ?? v.imageUrl ?? v.newsImage,
    ),
  };
}
