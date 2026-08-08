import { useCallback, useEffect, useRef, useState } from "react";
import { Video, SearchResult, MediaSDKError } from "media-core";
import { useMediaClient } from "./MediaProvider";

// Same contract as media-react's useVideos - see media-react/src/useVideos.ts.

interface UseVideosState {
  items: Video[];
  page: number;
  hasNextPage: boolean;
  isLoading: boolean;
  error: MediaSDKError | null;
}

interface UseVideosResult extends UseVideosState {
  loadMore: () => void;
  refresh: () => void;
}

export function useVideos(query: string, perPage = 20): UseVideosResult {
  const client = useMediaClient();
  const [state, setState] = useState<UseVideosState>({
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
        const result: SearchResult<Video> = query
          ? await client.searchVideos(query, page, perPage)
          : await client.getPopularVideos(page, perPage);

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
          error: err instanceof MediaSDKError ? err : new MediaSDKError("Failed to load videos"),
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
