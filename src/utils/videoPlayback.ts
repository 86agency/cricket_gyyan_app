/**
 * Resolve a playable URL / YouTube link from CMS video detail payloads.
 */

export function asVideoDetailRecord(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  return {};
}

export function pickVideoStreamUrl(d: Record<string, unknown>): string | null {
  const tryKeys = [
    "videoUrl",
    "video_url",
    "url",
    "streamUrl",
    "stream_url",
    "hlsUrl",
    "hls_url",
    "mp4Url",
    "mp4_url",
    "fileUrl",
    "file_url",
    "src",
    "video",
    "playbackUrl",
  ];
  for (const k of tryKeys) {
    const v = d[k];
    if (typeof v === "string" && /^https?:\/\//i.test(v.trim())) {
      return v.trim();
    }
  }
  const media = d.media ?? d.video_file ?? d.file;
  if (media && typeof media === "object" && !Array.isArray(media)) {
    const nested = pickVideoStreamUrl(media as Record<string, unknown>);
    if (nested) return nested;
  }
  return null;
}

export function youtubeVideoIdFromUrl(input: string): string | null {
  const s = input.trim();
  if (!s) return null;
  try {
    const u = new URL(s);
    const host = u.hostname.toLowerCase();
    if (host === "youtu.be" || host.endsWith(".youtu.be")) {
      const id = u.pathname.replace(/^\//, "").split("/")[0];
      return id || null;
    }
    if (host.includes("youtube.com")) {
      const v = u.searchParams.get("v");
      if (v) return v;
      const m = u.pathname.match(/\/embed\/([^/?]+)/);
      if (m?.[1]) return m[1];
      const m2 = u.pathname.match(/\/shorts\/([^/?]+)/);
      if (m2?.[1]) return m2[1];
    }
  } catch {
    /* ignore */
  }
  return null;
}

export function isYoutubeUrl(url: string): boolean {
  return /youtube\.com|youtu\.be/i.test(url);
}

export function youtubeEmbedHtml(videoId: string): string {
  const id = encodeURIComponent(videoId);
  return `<!DOCTYPE html>
<html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
<style>html,body{margin:0;padding:0;height:100%;background:#000;}</style>
</head><body>
<iframe
  width="100%"
  height="100%"
  style="position:absolute;top:0;left:0;border:0"
  src="https://www.youtube.com/embed/${id}?playsinline=1&rel=0"
  allowfullscreen
  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
></iframe>
</body></html>`;
}
