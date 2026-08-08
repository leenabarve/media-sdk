export { MediaProvider, useMediaClient } from "./MediaProvider";
export type { MediaProviderProps } from "./MediaProvider";

export { usePhotos } from "./usePhotos";
export { useVideos } from "./useVideos";
export { useMediaEvents, useMediaTracking } from "./useMediaEvents";

// Re-export the domain types consumers will need when using these hooks,
// so the app doesn't have to depend on media-core directly.
export { MediaSDKError } from "media-core";
export type { Photo, Video, MediaItem, MediaType } from "media-core";
