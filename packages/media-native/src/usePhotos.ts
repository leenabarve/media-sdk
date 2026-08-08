import { useCallback, useEffect, useRef, useState } from "react";
import { Photo, SearchResult, MediaSDKError } from "media-core";
import { useMediaClient } from "./MediaProvider";

// Same contract as media-react's usePhotos - no web-specific APIs involved,
// so the adaptation logic is identical. See media-react/src/usePhotos.ts.

interface UsePhotosState {
  items: Photo[];
  page: number;
  hasNextPage: boolean;
  isLoading: boolean;
  error: MediaSDKError | null;
}

interface UsePhotosResult extends UsePhotosState {
  loadMore: () => void;
  refresh: () => void;
}

export function usePhotos(query: string, perPage = 20): UsePhotosResult {
  const client = useMediaClient();
  const [state, setState] = useState<UsePhotosState>({
    items: [],
    page: 0,
    hasNextPage: true,
    isLoading: false,
    error: null,
  });

  const requestId = useRef(0);

  const fetchPage = useCallback(
    async (page: number, replace: boolean) => {
      const thisRequest = ++requestId.current;
      setState((s) => ({ ...s, isLoading: true, error: null }));

      try {
        const result: SearchResult<Photo> = query
          ? await client.searchPhotos(query, page, perPage)
          : await client.getCuratedPhotos(page, perPage);

        if (thisRequest !== requestId.current) return;

        setState((s) => ({
          items: replace ? result.items : [...s.items, ...result.items],
          page: result.page,
          hasNextPage: result.hasNextPage,
          isLoading: false,
          error: null,
        }));
      } catch (err) {
        if (thisRequest !== requestId.current) return;
        setState((s) => ({
          ...s,
          isLoading: false,
          error: err instanceof MediaSDKError ? err : new MediaSDKError("Failed to load photos"),
        }));
      }
    },
    [client, query, perPage]
  );

  useEffect(() => {
    setState({ items: [], page: 0, hasNextPage: true, isLoading: false, error: null });
    fetchPage(1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, perPage]);

  const loadMore = useCallback(() => {
    if (state.isLoading || !state.hasNextPage) return;
    fetchPage(state.page + 1, false);
  }, [fetchPage, state.isLoading, state.hasNextPage, state.page]);

  const refresh = useCallback(() => {
    fetchPage(1, true);
  }, [fetchPage]);

  return { ...state, loadMore, refresh };
}
