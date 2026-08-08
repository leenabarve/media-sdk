import { useEffect, useRef } from "react";
import { GetItemKey } from "./types";

// -----------------------------------------------------------------------------
// Headless Grid: ships zero markup and zero CSS. It returns prop-getters the
// consumer spreads onto their own elements, plus a ref for the "load more"
// sentinel. Infinite scroll is implemented with IntersectionObserver rather
// than a scroll-position listener - fewer edge cases, no manual math, and the
// consumer's container can be styled however they like (grid, flex, etc.)
// without breaking the loading trigger.
// -----------------------------------------------------------------------------

export interface UseGridOptions<T> {
  items: T[];
  hasNextPage: boolean;
  isLoading: boolean;
  onLoadMore: () => void;
  getItemKey: GetItemKey<T>;
}

export interface GridItemProps {
  key: string;
  role: "listitem";
  tabIndex: 0;
}

export interface UseGridResult<T> {
  items: T[];
  isLoading: boolean;
  hasNextPage: boolean;
  /** Spread onto the container element wrapping all grid items. */
  getGridProps: () => { role: "list" };
  /** Spread onto each rendered item's wrapper element. */
  getItemProps: (item: T, index: number) => GridItemProps;
  /** Attach to a ref (typically an empty div at the end of the list) - triggers onLoadMore when scrolled into view. */
  loadMoreRef: React.RefObject<HTMLElement>;
}

export function useGrid<T>({
  items,
  hasNextPage,
  isLoading,
  onLoadMore,
  getItemKey,
}: UseGridOptions<T>): UseGridResult<T> {
  const loadMoreRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const node = loadMoreRef.current;
    if (!node || !hasNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !isLoading) {
          onLoadMore();
        }
      },
      { rootMargin: "200px" } // start loading a bit before the sentinel is fully visible
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasNextPage, isLoading, onLoadMore]);

  return {
    items,
    isLoading,
    hasNextPage,
    getGridProps: () => ({ role: "list" }),
    getItemProps: (item, index) => ({
      key: getItemKey(item, index),
      role: "listitem",
      tabIndex: 0,
    }),
    loadMoreRef,
  };
}
