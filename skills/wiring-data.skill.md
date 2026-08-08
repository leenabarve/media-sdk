---
name: media-react-wiring-data
description: How to correctly wire up media-react (provider, hooks, auth, events) when building a UI on top of the media SDK. Use this whenever adding or modifying code that fetches photos/videos or reads SDK activity events.
---

# Wiring Data with media-react

`media-react` is the ONLY layer that talks to `media-core`. It never contains
business logic itself - it just adapts `media-core` into React idioms
(provider + hooks). Follow these rules exactly when wiring data.

## 1. Provider setup (auth)

Wrap your app once in `<MediaProvider>`. The API key comes from an env var,
never hardcoded:

```tsx
import { MediaProvider } from "media-react";

<MediaProvider apiKey={import.meta.env.VITE_PEXELS_API_KEY}>
  <App />
</MediaProvider>
```

- Do NOT instantiate `MediaClient` from `media-core` directly anywhere except
  inside `MediaProvider` itself. If you find yourself importing `media-core`
  in app code, stop - use the hooks instead.
- Do NOT read `import.meta.env.VITE_PEXELS_API_KEY` anywhere except where you
  render `<MediaProvider>`. The key should flow in exactly once.

## 2. Fetching data

Use `usePhotos(query, perPage?)` and `useVideos(query, perPage?)`. Both:
- Return `{ items, isLoading, hasNextPage, error, loadMore, refresh }`
- Auto-refetch from page 1 whenever `query` changes
- Accept an empty string query to get curated/popular results instead of search

```tsx
const { items, isLoading, hasNextPage, error, loadMore } = usePhotos(query);
```

**Never call `client.searchPhotos()` / `client.searchVideos()` etc. directly.**
Always go through the hook - it already handles pagination accumulation,
stale-request guarding, and error typing.

## 3. Loading and error states

Every screen that uses `usePhotos`/`useVideos` must handle three states
explicitly - don't skip any of them:
- `isLoading && items.length === 0` → show a loading indicator
- `error` (an instance of `MediaSDKError`, re-exported from `media-react`) → show `error.message`
- `!isLoading && items.length === 0` → show an empty state

## 4. Events (activity tracking)

Two ways to interact with SDK events, both from `media-react`:

- `useMediaTracking()` → returns `{ trackView, trackDownload }`. Call these
  when the user actually views (e.g. opens a lightbox) or downloads a media
  item. This is how the app REPORTS activity to the SDK.
- `useMediaEvents(eventType, callback)` → subscribes to `"view"` or
  `"download"` events for the lifetime of the component. This is how the app
  LISTENS to activity (e.g. for an analytics widget). It's independent of the
  SDK's own default console logger - both fire.

```tsx
const { trackView, trackDownload } = useMediaTracking();

// when a photo is opened in a lightbox:
trackView(photo.id, "photo");

// when a user downloads a photo:
trackDownload(photo.id, "photo");
```

## What NOT to do

- Never import `media-core` in app/component code - only `media-react` hooks.
- Never duplicate caching, pagination, or fetch logic in the app - it already
  lives in `media-core` and is exposed via the hooks.
- Never put UI markup or styling in this layer - that belongs in
  `media-ui-react` components, wired together in the app.
