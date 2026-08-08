import { useEffect } from "react";
import { MediaEventType, MediaEventPayload, MediaType } from "media-core";
import { useMediaClient } from "./MediaProvider";

// -----------------------------------------------------------------------------
// Lets the app subscribe to SDK activity independently of the default
// console logger that media-core wires up internally. Pure adaptation:
// subscribes on mount, unsubscribes on unmount, via the client already
// exposed by MediaProvider.
// -----------------------------------------------------------------------------

/**
 * Subscribe to a media-core event ("download" | "view") for the lifetime of
 * the component. Example: track downloads in analytics.
 */
export function useMediaEvents(eventType: MediaEventType, callback: (event: MediaEventPayload) => void): void {
  const client = useMediaClient();

  useEffect(() => {
    client.events.on(eventType, callback);
    return () => client.events.off(eventType, callback);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, eventType]);
}

/**
 * Returns stable functions to report a view/download for a given media item.
 * Wired up by the app - e.g. call trackView() when the Lightbox opens.
 */
export function useMediaTracking() {
  const client = useMediaClient();

  return {
    trackView: (mediaId: string, mediaType: MediaType) => client.trackView(mediaId, mediaType),
    trackDownload: (mediaId: string, mediaType: MediaType) => client.trackDownload(mediaId, mediaType),
  };
}
