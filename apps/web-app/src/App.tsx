import { useState } from "react";
import {
  MediaProvider,
  usePhotos,
  useVideos,
  useMediaTracking,
  Photo,
  Video,
} from "media-react";
import { useGrid, useLightbox, useReelSwiper } from "media-ui-react";
import "./styles.css";

// -----------------------------------------------------------------------------
// This file is intentionally the ONLY place in the repo that imports both
// media-react (data/auth/events) and media-ui-react (display). It wires one
// to the other: media-react's hooks feed data + callbacks as plain props into
// media-ui-react's headless hooks, and this file supplies all the actual
// markup/styling (the UI library ships none).
// -----------------------------------------------------------------------------

type Mode = "photos" | "videos";

export function App() {
  const apiKey = import.meta.env.VITE_PEXELS_API_KEY;

  if (!apiKey) {
    return (
      <div className="status">
        Missing VITE_PEXELS_API_KEY. Copy .env.example to .env and add your
        Pexels key.
      </div>
    );
  }

  return (
    <MediaProvider apiKey={apiKey}>
      <MediaApp />
    </MediaProvider>
  );
}

function MediaApp() {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<Mode>("photos");
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const photos = usePhotos(query);
  const videos = useVideos(query);
  const { trackView, trackDownload } = useMediaTracking();

  return (
    <div>
      <div className="toolbar">
        <input
          placeholder={
            mode === "photos" ? "Search photos..." : "Search videos..."
          }
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button
          data-active={mode === "photos"}
          onClick={() => setMode("photos")}
        >
          Photos
        </button>
        <button
          data-active={mode === "videos"}
          onClick={() => setMode("videos")}
        >
          Videos
        </button>
      </div>

      {mode === "photos" ? (
        <PhotoGrid
          items={photos.items}
          isLoading={photos.isLoading}
          hasNextPage={photos.hasNextPage}
          error={photos.error}
          onLoadMore={photos.loadMore}
          selectedIndex={selectedIndex}
          onSelect={(index) => {
            setSelectedIndex(index);
            trackView(photos.items[index].id, "photo");
          }}
          onCloseLightbox={() => setSelectedIndex(null)}
          onDownload={(photo) => trackDownload(photo.id, "photo")}
        />
      ) : (
        <VideoReels
          items={videos.items}
          isLoading={videos.isLoading}
          error={videos.error}
          onActiveChange={(video) => trackView(video.id, "video")}
        />
      )}
    </div>
  );
}

// -----------------------------------------------------------------------------
// Photos: Grid (media-ui-react) + Lightbox (media-ui-react), fed by usePhotos (media-react).
// -----------------------------------------------------------------------------
async function handlePhotoDownload(
  photo: Photo,
  onDownload: (photo: Photo) => void,
) {
  onDownload(photo);
  try {
    const response = await fetch(photo.src.original);
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `pexels-${photo.id}.jpg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  } catch (err) {
    console.error("Download failed:", err);
  }
}
interface PhotoGridProps {
  items: Photo[];
  isLoading: boolean;
  hasNextPage: boolean;
  error: unknown;
  onLoadMore: () => void;
  selectedIndex: number | null;
  onSelect: (index: number) => void;
  onCloseLightbox: () => void;
  onDownload: (photo: Photo) => void;
}

function PhotoGrid({
  items,
  isLoading,
  hasNextPage,
  error,
  onLoadMore,
  selectedIndex,
  onSelect,
  onCloseLightbox,
  onDownload,
}: PhotoGridProps) {
  const grid = useGrid({
    items,
    hasNextPage,
    isLoading,
    onLoadMore,
    getItemKey: (photo) => photo.id,
  });

  const selectedPhoto = selectedIndex !== null ? items[selectedIndex] : null;

  const lightbox = useLightbox({
    isOpen: selectedPhoto !== null,
    onClose: onCloseLightbox,
    onNext:
      selectedIndex !== null && selectedIndex < items.length - 1
        ? () => onSelect(selectedIndex + 1)
        : undefined,
    onPrev:
      selectedIndex !== null && selectedIndex > 0
        ? () => onSelect(selectedIndex - 1)
        : undefined,
  });

  return (
    <>
      <ul className="grid" {...grid.getGridProps()}>
        {grid.items.map((photo, index) => (
          <li {...grid.getItemProps(photo, index)}>
            <img
              src={photo.src.medium}
              alt={photo.alt}
              onClick={() => onSelect(index)}
            />
          </li>
        ))}
      </ul>
      <div
        className="load-more-sentinel"
        ref={grid.loadMoreRef as React.RefObject<HTMLDivElement>}
      />

      {isLoading && <div className="status">Loading...</div>}
      {error instanceof Error && (
        <div className="status">Error: {error.message}</div>
      )}
      {!isLoading && items.length === 0 && (
        <div className="status">No photos found.</div>
      )}

      {selectedPhoto && (
        <div className="lightbox-overlay" {...lightbox.getOverlayProps()}>
          <div className="lightbox-content" {...lightbox.getContentProps()}>
            <img src={selectedPhoto.src.large} alt={selectedPhoto.alt} />
            <div className="lightbox-controls">
              <button {...lightbox.getPrevButtonProps()}>← Prev</button>
              <button
                onClick={() => handlePhotoDownload(selectedPhoto, onDownload)}
              >
                Download
              </button>
              <button {...lightbox.getCloseButtonProps()}>Close</button>
              <button {...lightbox.getNextButtonProps()}>Next →</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// -----------------------------------------------------------------------------
// Videos: Reel Swiper (media-ui-react), fed by useVideos (media-react).
// -----------------------------------------------------------------------------

interface VideoReelsProps {
  items: Video[];
  isLoading: boolean;
  error: unknown;
  onActiveChange: (video: Video) => void;
}

function VideoReels({
  items,
  isLoading,
  error,
  onActiveChange,
}: VideoReelsProps) {
  const reel = useReelSwiper({
    items,
    getItemKey: (video) => video.id,
    onActiveChange,
  });

  if (isLoading && items.length === 0)
    return <div className="status">Loading...</div>;
  if (error instanceof Error)
    return <div className="status">Error: {error.message}</div>;
  if (items.length === 0) return <div className="status">No videos found.</div>;

  return (
    <div className="reel-container" {...reel.getContainerProps()}>
      {items.map((video, index) => {
        const file =
          video.videoFiles.find((f) => f.quality === "sd") ||
          video.videoFiles[0];
        return (
          <div className="reel-item" {...reel.getItemProps(video, index)}>
            <video
              src={file?.url}
              controls
              loop
              muted
              autoPlay={index === reel.activeIndex}
            />
          </div>
        );
      })}
    </div>
  );
}
