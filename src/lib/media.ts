// Helpers for media served by MagicFrame, our self-hosted media service.
//
// Images:        https://frame.magicwebs.ai/img/<slug>/[<transforms>/]<img_id>[.ext]
// Video posters: https://frame.magicwebs.ai/img/<slug>/[<transforms>/]<vid_id>[.jpg]
// Video:         https://media.magicwebs.ai/p/<prj>/<vid_id>/.../hls/master.m3u8 (or original.mp4
//                until processing finishes). Playback URLs are not predictable; use them as given.
//
// Every other URL (legacy backend files, Cloudinary, dicebear, Instagram, brand logos, ...) is
// passed through unchanged. No API key is involved: delivery URLs are public.

const MAGICFRAME_HOSTS = new Set(["frame.magicwebs.ai", "media.magicwebs.ai"]);

const DEFAULT_IMAGE_BASE = "https://frame.magicwebs.ai/img/richyreach";

const ASSET_ID_RE = /(img|vid|fil)_[a-z0-9]{16}/;

// /img/<slug>/[<transforms>/]<id>[.ext]
const IMAGE_PATH_RE = /^\/img\/([^/]+)\/(?:[^/]+\/)?((?:img|vid|fil)_[a-z0-9]{16})(?:\.[a-z0-9]+)?$/i;

export type ImageOptions = {
  w?: number;
  h?: number;
  /** MagicFrame crop mode: fill (default), fit, limit, ... */
  crop?: string;
  /** Gravity for crop=fill. Default auto. */
  gravity?: string;
  dpr?: number;
  /** 1-100; defaults to q_auto. */
  quality?: number;
};

function imageBase(): string {
  return (process.env.NEXT_PUBLIC_MAGICFRAME_IMAGE_BASE ?? DEFAULT_IMAGE_BASE).replace(/\/+$/, "");
}

function parse(url: string | null | undefined): URL | null {
  if (!url || typeof url !== "string") return null;
  try {
    return new URL(url);
  } catch {
    return null;
  }
}

function hostOf(base: string): string | null {
  return parse(base)?.hostname ?? null;
}

export function isMagicFrameUrl(url: string | null | undefined): boolean {
  const u = parse(url);
  if (!u) return false;
  return MAGICFRAME_HOSTS.has(u.hostname) || u.hostname === hostOf(imageBase());
}

/** The MagicFrame asset id (img_/vid_/fil_ + 16 chars) in a URL, whatever the host. */
export function magicFrameAssetId(url: string | null | undefined): string | null {
  if (!url) return null;
  return url.match(ASSET_ID_RE)?.[0] ?? null;
}

function transforms(opts: ImageOptions): string {
  const { w, h, crop = "fill", gravity = "auto", dpr, quality } = opts;
  const parts: string[] = [];
  if (w) parts.push(`w_${Math.round(w)}`);
  if (h) parts.push(`h_${Math.round(h)}`);
  if (w || h) {
    parts.push(`c_${crop}`);
    if (crop === "fill" && gravity) parts.push(`g_${gravity}`);
  }
  parts.push("f_auto", quality ? `q_${Math.round(quality)}` : "q_auto");
  if (dpr && dpr !== 1) parts.push(`dpr_${dpr}`);
  return parts.join(",");
}

/**
 * Sized, auto-format URL for a MagicFrame image. Any other URL comes back unchanged
 * (empty input comes back as-is too, so callers can keep their own fallbacks).
 */
export function imageUrl<T extends string | null | undefined>(url: T, opts: ImageOptions = {}): T {
  const u = parse(url);
  if (!u || !isMagicFrameUrl(url)) return url;
  const m = u.pathname.match(IMAGE_PATH_RE);
  if (!m) return url;
  const [, slug, id] = m;
  return `${u.origin}/img/${slug}/${transforms(opts)}/${id}` as T;
}

/** Poster image for a MagicFrame video URL (.m3u8 or .mp4), else null. */
export function videoPosterUrl(videoUrl: string | null | undefined, opts: ImageOptions = {}): string | null {
  if (!isMagicFrameUrl(videoUrl)) return null;
  const id = magicFrameAssetId(videoUrl);
  if (!id || !id.startsWith("vid_")) return null;
  return `${imageBase()}/${transforms(opts)}/${id}`;
}

/** True when the URL points at an HLS playlist (query string ignored). */
export function isHlsUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return url.split(/[?#]/)[0].toLowerCase().endsWith(".m3u8");
}

/** next/image loader for MagicFrame image URLs. Only pass it for URLs where isMagicFrameUrl is true. */
export function magicFrameLoader({ src, width, quality }: { src: string; width: number; quality?: number }): string {
  return imageUrl(src, { w: width, crop: "limit", quality });
}
