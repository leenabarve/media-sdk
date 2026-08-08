import React, { createContext, useContext, useMemo } from "react";
import { MediaClient, MediaSDKConfig } from "media-core";

// -----------------------------------------------------------------------------
// This is the ONLY file in media-react that imports media-core directly for
// instantiation. Everything else (hooks) reads the client from context.
// The wrapper's job here is purely adaptation: create one MediaClient per
// provider, configure it, expose it as React context. No business logic.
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

/** Access the underlying MediaClient directly (advanced use / escape hatch). */
export function useMediaClient(): MediaClient {
  const client = useContext(MediaClientContext);
  if (!client) {
    throw new Error("useMediaClient must be used within a <MediaProvider>");
  }
  return client;
}
