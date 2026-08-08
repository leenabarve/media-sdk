import { MediaType } from "./types";

// -----------------------------------------------------------------------------
// Scope decision: kept to a plain pub-sub emitter with exactly the two event
// types the SDK needs right now ("download", "view"), rather than a generic
// wildcard/event-bus system. That kind of generic system is easy to reach for
// but adds indirection this SDK doesn't need yet - two well-defined event
// types are simpler to reason about, test, and document.
// -----------------------------------------------------------------------------

export type MediaEventType = "download" | "view";

export interface MediaEventPayload {
  type: MediaEventType;
  mediaId: string;
  mediaType: MediaType;
  timestamp: number;
}

type Listener = (event: MediaEventPayload) => void;

export class MediaEventEmitter {
  private listeners: Record<MediaEventType, Set<Listener>> = {
    download: new Set(),
    view: new Set(),
  };

  on(eventType: MediaEventType, listener: Listener): void {
    this.listeners[eventType].add(listener);
  }

  off(eventType: MediaEventType, listener: Listener): void {
    this.listeners[eventType].delete(listener);
  }

  emit(eventType: MediaEventType, mediaId: string, mediaType: MediaType): void {
    const payload: MediaEventPayload = {
      type: eventType,
      mediaId,
      mediaType,
      timestamp: Date.now(),
    };
    this.listeners[eventType].forEach((listener) => listener(payload));
  }
}

/** Default listener the SDK wires up automatically so every event is at least logged. */
export function createDefaultLogger(): Listener {
  return (event) => {
    console.log(`[media-core] ${event.type}:`, event.mediaId, `(${event.mediaType})`);
  };
}
