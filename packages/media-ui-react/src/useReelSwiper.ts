import { useEffect, useRef, useState } from "react";
import { GetItemKey } from "./types";

// -----------------------------------------------------------------------------
// Headless Reel Swiper: vertical, snap-paging list (like a short-video feed).
// "Active item" detection is done with IntersectionObserver watching each
// item wrapper - whichever item crosses the 60% visibility threshold becomes
// active. This avoids manual scroll-position math and works regardless of
// how the consumer sizes/styles each slide.
//
// The actual snap behavior (scroll-snap-type / scroll-snap-align) is a CSS
// concern, so this hook only tells the consumer *which* item is active and
// gives them the props to make it happen - it doesn't ship any CSS itself.
// -----------------------------------------------------------------------------

export interface UseReelSwiperOptions<T> {
  items: T[];
  getItemKey: GetItemKey<T>;
  /** Called whenever the active item changes (e.g. to pause/play video). */
  onActiveChange?: (item: T, index: number) => void;
}

export interface ReelItemProps {
  key: string;
  ref: (node: HTMLElement | null) => void;
}

export interface UseReelSwiperResult<T> {
  activeIndex: number;
  /** Spread onto the scrollable container. */
  getContainerProps: () => { style: { overflowY: "scroll"; scrollSnapType: "y mandatory" } };
  /** Spread onto each item wrapper - `ref` is required for active-item detection to work. */
  getItemProps: (item: T, index: number) => ReelItemProps;
}

export function useReelSwiper<T>({
  items,
  getItemKey,
  onActiveChange,
}: UseReelSwiperOptions<T>): UseReelSwiperResult<T> {
  const [activeIndex, setActiveIndex] = useState(0);
  const itemRefs = useRef<Map<number, HTMLElement>>(new Map());
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    observerRef.current = new IntersectionObserver(
      (entries) => {
        // Pick the entry with the highest intersection ratio that crosses
        // our threshold - handles fast scrolls where multiple items briefly overlap.
        let bestEntry: IntersectionObserverEntry | null = null;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (!bestEntry || entry.intersectionRatio > bestEntry.intersectionRatio) {
              bestEntry = entry;
            }
          }
        }
        if (bestEntry) {
          const indexAttr = (bestEntry.target as HTMLElement).dataset.reelIndex;
          if (indexAttr !== undefined) {
            const index = Number(indexAttr);
            setActiveIndex(index);
            onActiveChange?.(items[index], index);
          }
        }
      },
      { threshold: 0.6 }
    );

    itemRefs.current.forEach((node) => observerRef.current?.observe(node));

    return () => observerRef.current?.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);

  return {
    activeIndex,
    getContainerProps: () => ({
      style: { overflowY: "scroll", scrollSnapType: "y mandatory" },
    }),
    getItemProps: (item, index) => ({
      key: getItemKey(item, index),
      ref: (node: HTMLElement | null) => {
        if (node) {
          node.dataset.reelIndex = String(index);
          itemRefs.current.set(index, node);
          observerRef.current?.observe(node);
        } else {
          const existing = itemRefs.current.get(index);
          if (existing) observerRef.current?.unobserve(existing);
          itemRefs.current.delete(index);
        }
      },
    }),
  };
}
