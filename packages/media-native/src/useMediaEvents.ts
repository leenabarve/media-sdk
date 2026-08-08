import { useEffect } from "react";
import { MediaEventType, MediaEventPayload, MediaType } from "media-core";
import { useMediaClient } from "./MediaProvider";

// Same contract as media-react's useMediaEvents - see media-react/src/useMediaEvents.ts.

export function useMediaEvents(
  eventType: MediaEventType,
  callback: (event: MediaEventPayload) => void
): void {
  const client = useMediaClient();

  useEffect(() => {
    client.events.on(eventType, callback);
    return () => client.events.off(eventType, callback);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, eventType]);
}

export function useMediaTracking() {
  const client = useMediaClient();

  return {
    trackView: (mediaId: string, mediaType: MediaType) => client.trackView(mediaId, mediaType),
    trackDownload: (mediaId: string, mediaType: MediaType) => client.trackDownload(mediaId, mediaType),
  };
}
