import { createElement, type ReactNode } from "react";
import type { IconNode, IconSvgElement } from "@pikaicons/core-free";

/**
 * Pikaicons (https://pikaicons.com, MIT), the set the mobile app uses.
 * `@pikaicons/core-free` ships each icon as `[tag, attrs, children?]` nodes on a
 * 24x24 grid with React-ready attribute names; colour follows `currentColor`.
 */

export type PikaIconData = IconSvgElement;

function renderNode([tag, attrs, children]: IconNode, key: number): ReactNode {
  return createElement(tag, { key, ...attrs }, children?.map(renderNode));
}

export function PikaIcon({ icon, size = 20, className }: { icon: PikaIconData; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      {icon.map(renderNode)}
    </svg>
  );
}
