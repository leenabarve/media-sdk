import { MediaSDKConfig, Photo, Video, SearchResult } from "./types";
import { MediaSDKError } from "./errors";
import { SimpleCache } from "./cache";
import { MediaEventEmitter, createDefaultLogger } from "./events";

const PEXELS_BASE_URL = "https://api.pexels.com/v1";
const PEXELS_VIDEO_BASE_URL = "https://api.pexels.com/videos";

// -----------------------------------------------------------------------------
// MediaClient is the single entry point for media-core.
//
// Auth design: the API key is captured in `configure()` and stored as a
// private field on the instance. It never leaves this file - request headers
// are built internally, and nothing else in the SDK (cache, events, types)
// ever sees or needs the key. Consumers (wrappers, app) only ever call
// `configure({ apiKey })` once and then use the client's methods.
// -----------------------------------------------------------------------------

export class MediaClient {
  private apiKey: string | null = null;
  private photoCache = new SimpleCache<SearchResult<Photo>>();
  private videoCache = new SimpleCache<SearchResult<Video>>();
  public readonly events = new MediaEventEmitter();

  constructor() {
    // Default listener so every event is at least logged out of the box.
    // Consumers (the app) can subscribe independently via `client.events.on(...)`.
    this.events.on("download", createDefaultLogger());
    this.events.on("view", createDefaultLogger());
  }

  configure(config: MediaSDKConfig): void {
    if (!config.apiKey) {
      throw new MediaSDKError("MediaClient.configure requires an apiKey");
    }
    this.apiKey = config.apiKey;
    if (config.cache === false) {
      this.photoCache = new SimpleCache<SearchResult<Photo>>(false);
      this.videoCache = new SimpleCache<SearchResult<Video>>(false);
    }
  }

  private assertConfigured(): void {
    if (!this.apiKey) {
      throw new MediaSDKError(
        "MediaClient is not configured. Call configure({ apiKey }) before making requests."
      );
    }
  }

  private async request<T>(url: string): Promise<T> {
    this.assertConfigured();
    let res: Response;
    try {
      res = await fetch(url, {
        headers: { Authorization: this.apiKey as string },
      });
    } catch (err) {
      throw new MediaSDKError(`Network error while requesting ${url}`);
    }

    if (!res.ok) {
      throw new MediaSDKError(`Pexels API request failed: ${res.statusText}`, res.status);
    }

    return res.json() as Promise<T>;
  }

  // ---- Photos --------------------------------------------------------------

  async searchPhotos(query: string, page = 1, perPage = 20): Promise<SearchResult<Photo>> {
    const cacheKey = `search:${query}:${page}:${perPage}`;
    return this.photoCache.dedupe(cacheKey, async () => {
      const url = `${PEXELS_BASE_URL}/search?query=${encodeURIComponent(
        query
      )}&page=${page}&per_page=${perPage}`;
      const data = await this.request<any>(url);
      return mapPhotoSearchResult(data);
    });
  }

  async getCuratedPhotos(page = 1, perPage = 20): Promise<SearchResult<Photo>> {
    const cacheKey = `curated:${page}:${perPage}`;
    return this.photoCache.dedupe(cacheKey, async () => {
      const url = `${PEXELS_BASE_URL}/curated?page=${page}&per_page=${perPage}`;
      const data = await this.request<any>(url);
      return mapPhotoSearchResult(data);
    });
  }

  async getPhoto(id: string): Promise<Photo> {
    const url = `${PEXELS_BASE_URL}/photos/${id}`;
    const data = await this.request<any>(url);
    return mapPhoto(data);
  }

  // ---- Videos ---------------------------------------------------------------

  async searchVideos(query: string, page = 1, perPage = 20): Promise<SearchResult<Video>> {
    const cacheKey = `search:${query}:${page}:${perPage}`;
    return this.videoCache.dedupe(cacheKey, async () => {
      const url = `${PEXELS_VIDEO_BASE_URL}/search?query=${encodeURIComponent(
        query
      )}&page=${page}&per_page=${perPage}`;
      const data = await this.request<any>(url);
      return mapVideoSearchResult(data);
    });
  }

  async getPopularVideos(page = 1, perPage = 20): Promise<SearchResult<Video>> {
    const cacheKey = `popular:${page}:${perPage}`;
    return this.videoCache.dedupe(cacheKey, async () => {
      const url = `${PEXELS_VIDEO_BASE_URL}/popular?page=${page}&per_page=${perPage}`;
      const data = await this.request<any>(url);
      return mapVideoSearchResult(data);
    });
  }

  async getVideo(id: string): Promise<Video> {
    const url = `${PEXELS_VIDEO_BASE_URL}/videos/${id}`;
    const data = await this.request<any>(url);
    return mapVideo(data);
  }

  // ---- Activity tracking ------------------------------------------------

  /** Call when a user views a media item (e.g. opens the lightbox). */
  trackView(mediaId: string, mediaType: "photo" | "video"): void {
    this.events.emit("view", mediaId, mediaType);
  }

  /** Call when a user downloads/saves a media item. */
  trackDownload(mediaId: string, mediaType: "photo" | "video"): void {
    this.events.emit("download", mediaId, mediaType);
  }
}

// -----------------------------------------------------------------------------
// Mappers: translate raw Pexels JSON shape into our own typed domain models.
// Keeping this separate means if we ever swapped Pexels for Unsplash, only
// these mapper functions + the request URLs would need to change.
// -----------------------------------------------------------------------------

function mapPhoto(raw: any): Photo {
  return {
    id: String(raw.id),
    type: "photo",
    width: raw.width,
    height: raw.height,
    photographer: raw.photographer,
    photographerUrl: raw.photographer_url,
    src: {
      original: raw.src.original,
      large: raw.src.large,
      medium: raw.src.medium,
      small: raw.src.small,
    },
    alt: raw.alt || "",
  };
}

function mapPhotoSearchResult(raw: any): SearchResult<Photo> {
  return {
    items: (raw.photos || []).map(mapPhoto),
    page: raw.page,
    perPage: raw.per_page,
    totalResults: raw.total_results,
    hasNextPage: Boolean(raw.next_page),
  };
}

function mapVideo(raw: any): Video {
  return {
    id: String(raw.id),
    type: "video",
    width: raw.width,
    height: raw.height,
    duration: raw.duration,
    thumbnailUrl: raw.image,
    photographer: raw.user?.name || "Unknown",
    videoFiles: (raw.video_files || []).map((f: any) => ({
      quality: f.quality,
      width: f.width,
      height: f.height,
      url: f.link,
    })),
  };
}

function mapVideoSearchResult(raw: any): SearchResult<Video> {
  return {
    items: (raw.videos || []).map(mapVideo),
    page: raw.page,
    perPage: raw.per_page,
    totalResults: raw.total_results,
    hasNextPage: Boolean(raw.next_page),
  };
}
