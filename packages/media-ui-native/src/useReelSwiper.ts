import { useRef, useState } from "react";
import { GetItemKey } from "./types";

// -----------------------------------------------------------------------------
// RN's FlatList has a built-in viewability-tracking API
// (onViewableItemsChanged + viewabilityConfig) that does exactly what the web
// version hand-rolls with IntersectionObserver. This hook just wires that up
// and exposes the same activeIndex/getItemProps-shaped contract as the web
// package, using useRef so the callback identity stays stable across renders
// (FlatList requires this or it warns/misbehaves).
// -----------------------------------------------------------------------------

export interface UseReelSwiperOptions<T> {
  items: T[];
  getItemKey: GetItemKey<T>;
  onActiveChange?: (item: T, index: number) => void;
}

export interface UseReelSwiperResult<T> {
  activeIndex: number;
  keyExtractor: (item: T, index: number) => string;
  /** Spread onto a <FlatList pagingEnabled {...getFlatListProps()} /> */
  getFlatListProps: () => {
    onViewableItemsChanged: (info: { viewableItems: Array<{ index: number | null }> }) => void;
    viewabilityConfig: { itemVisiblePercentThreshold: number };
  };
}

export function useReelSwiper<T>({
  items,
  getItemKey,
  onActiveChange,
}: UseReelSwiperOptions<T>): UseReelSwiperResult<T> {
  const [activeIndex, setActiveIndex] = useState(0);

  const handleViewableItemsChanged = useRef(
    (info: { viewableItems: Array<{ index: number | null }> }) => {
      const first = info.viewableItems[0];
      if (first && first.index !== null) {
        setActiveIndex(first.index);
        onActiveChange?.(items[first.index], first.index);
      }
    }
  );

  return {
    activeIndex,
    keyExtractor: getItemKey,
    getFlatListProps: () => ({
      onViewableItemsChanged: handleViewableItemsChanged.current,
      viewabilityConfig: { itemVisiblePercentThreshold: 60 },
    }),
  };
}
