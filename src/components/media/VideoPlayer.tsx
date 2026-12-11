"use client";

import React, { useEffect, useRef } from "react";
import type Hls from "hls.js";
import { isHlsUrl, videoPosterUrl } from "@/lib/media";

type VideoPlayerProps = Omit<React.VideoHTMLAttributes<HTMLVideoElement>, "src" | "poster"> & {
  src: string;
  /** Defaults to the MagicFrame poster for MagicFrame videos. Pass null for no poster. */
  poster?: string | null;
};

/**
 * Plays MagicFrame HLS (.m3u8) videos natively on Safari and through hls.js elsewhere;
 * any other source (the original .mp4 before processing, legacy URLs) is set directly.
 */
export function VideoPlayer({ src, poster, ...rest }: VideoPlayerProps) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video || !src) return;

    let hls: Hls | null = null;
    let cancelled = false;

    if (isHlsUrl(src) && !video.canPlayType("application/vnd.apple.mpegurl")) {
      import("hls.js").then(({ default: HlsClass }) => {
        if (cancelled) return;
        if (HlsClass.isSupported()) {
          hls = new HlsClass();
          hls.loadSource(src);
          hls.attachMedia(video);
        } else {
          video.src = src;
        }
      });
    } else {
      video.src = src;
    }

    return () => {
      cancelled = true;
      if (hls) {
        hls.destroy();
        hls = null;
      }
      video.removeAttribute("src");
      video.load();
    };
  }, [src]);

  const posterSrc = poster === null ? undefined : poster || videoPosterUrl(src, { w: 720 }) || undefined;

  return <video ref={ref} poster={posterSrc} {...rest} />;
}

export default VideoPlayer;
