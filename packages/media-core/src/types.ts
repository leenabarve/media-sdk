// -----------------------------------------------------------------------------
// Core domain types. These mirror (a trimmed version of) Pexels API responses,
// but consumers of media-core never need to know the data came from Pexels.
// -----------------------------------------------------------------------------

export type MediaType = "photo" | "video";

export interface Photo {
  id: string;
  type: "photo";
  width: number;
  height: number;
  photographer: string;
  photographerUrl: string;
  src: {
    original: string;
    large: string;
    medium: string;
    small: string;
  };
  alt: string;
}

export interface VideoFile {
  quality: string; // e.g. "hd", "sd"
  width: number;
  height: number;
  url: string;
}

export interface Video {
  id: string;
  type: "video";
  width: number;
  height: number;
  duration: number; // seconds
  thumbnailUrl: string;
  videoFiles: VideoFile[];
  photographer: string;
}

export type MediaItem = Photo | Video;

export interface SearchResult<T> {
  items: T[];
  page: number;
  perPage: number;
  totalResults: number;
  hasNextPage: boolean;
}

export interface MediaSDKConfig {
  apiKey: string;
  /** Override the default cache TTL-less in-memory cache. Pass false to disable caching entirely. */
  cache?: boolean;
}
