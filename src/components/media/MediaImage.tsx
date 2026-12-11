"use client";

import Image, { type ImageProps } from "next/image";
import { isMagicFrameUrl, magicFrameLoader } from "@/lib/media";

/**
 * next/image that lets MagicFrame resize its own images (via a per-image loader) and leaves
 * every other src to next/image's default behaviour, exactly as before.
 */
export function MediaImage(props: ImageProps) {
  const { src } = props;
  if (typeof src === "string" && isMagicFrameUrl(src)) {
    return <Image loader={magicFrameLoader} {...props} />;
  }
  return <Image {...props} />;
}

export default MediaImage;
