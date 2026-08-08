import React, { createContext, useContext, useMemo } from "react";
import { MediaClient, MediaSDKConfig } from "media-core";

// -----------------------------------------------------------------------------
// Scope note: this file is nearly identical to media-react's MediaProvider.
// That's not an oversight - React context + useMemo have no web-specific
// dependency, so the SAME adaptation code is correct on both platforms. The
// "platform wrapper" boundary is about which layer is ALLOWED to import
// media-core, not about the two wrappers needing different logic here.
// Where React Native actually diverges (Grid/Lightbox/ReelSwiper - anything
// touching scroll views, gestures, or Modal) lives in media-ui-native instead.
// -----------------------------------------------------------------------------

const MediaClientContext = createContext<MediaClient | null>(null);

export interface MediaProviderProps extends MediaSDKConfig {
  children: React.ReactNode;
}

export function MediaProvider({ children, apiKey, cache }: MediaProviderProps) {
  const client = useMemo(() => {
    const instance = new MediaClient();
    instance.configure({ apiKey, cache });
    return instance;
  }, [apiKey, cache]);

  return (
    <MediaClientContext.Provider value={client}>{children}</MediaClientContext.Provider>
  );
}

export function useMediaClient(): MediaClient {
  const client = useContext(MediaClientContext);
  if (!client) {
    throw new Error("useMediaClient must be used within a <MediaProvider>");
  }
  return client;
}
