import { GetItemKey } from "./types";

// -----------------------------------------------------------------------------
// Scope decision (documented in README): media-ui-native is a minimal but
// real implementation of the same headless contract as media-ui-react, built
// with the time available. RN's FlatList already provides infinite-scroll
// and paging primitives natively, so instead of reimplementing them (like
// useGrid's IntersectionObserver on web), this hook's job is just to shape
// media-core's pagination state into the exact prop names FlatList expects.
// This file intentionally does NOT import "react-native" - it has no React
// hooks of its own to run, just prop shaping - so it stays a true peer
// dependency rather than a hard one.
// -----------------------------------------------------------------------------

export interface UseGridOptions<T> {
  items: T[];
  hasNextPage: boolean;
  isLoading: boolean;
  onLoadMore: () => void;
  getItemKey: GetItemKey<T>;
}

export interface UseGridResult<T> {
  items: T[];
  isLoading: boolean;
  hasNextPage: boolean;
  keyExtractor: (item: T, index: number) => string;
  /** Spread directly onto a <FlatList {...getFlatListProps()} /> */
  getFlatListProps: () => {
    onEndReached: () => void;
    onEndReachedThreshold: number;
  };
}

export function useGrid<T>({
  items,
  hasNextPage,
  isLoading,
  onLoadMore,
  getItemKey,
}: UseGridOptions<T>): UseGridResult<T> {
  return {
    items,
    isLoading,
    hasNextPage,
    keyExtractor: getItemKey,
    getFlatListProps: () => ({
      onEndReached: () => {
        if (hasNextPage && !isLoading) onLoadMore();
      },
      onEndReachedThreshold: 0.5,
    }),
  };
}
