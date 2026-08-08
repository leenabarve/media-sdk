# Headless Media SDK + Component Library

A headless media SDK ecosystem built on the Pexels API: a framework-agnostic
core, thin per-platform wrappers (React / React Native), independent
headless UI component libraries per platform, and one web app that wires
data + display together.

## Architecture

```
apps/web-app
    │
    ├── imports media-react ──→ imports media-core
    └── imports media-ui-react   (no import of media-core or media-react)
```

- **`packages/media-core`** — pure TypeScript. Pexels API client (photos +
  videos, search/curated/popular, pagination, single-item fetch), auth via a
  `configure({ apiKey })` call, a `download`/`view` event emitter with a
  default console logger, and a minimal in-memory cache/request de-dupe. No
  React, no DOM, no React Native imports — it could power a CLI unchanged.
- **`packages/media-react`** / **`packages/media-native`** — thin wrappers.
  `MediaProvider` + hooks (`usePhotos`, `useVideos`, `useMediaEvents`,
  `useMediaTracking`). These are the _only_ layers that import `media-core`,
  and they contain no business logic of their own — they just turn
  `media-core`'s promises/events into React state.
- **`packages/media-ui-react`** / **`packages/media-ui-native`** — pure,
  headless UI. `useGrid`, `useLightbox`, `useReelSwiper` — hooks that return
  state + prop-getters. They ship zero styles and zero markup, and never
  import `media-core` or the wrappers. They're generic over the item type
  (the consumer supplies a `getItemKey` function), so they have no idea
  Pexels or the SDK exist.
- **`apps/web-app`** — the only place that imports both `media-react` (data)
  and `media-ui-react` (display) and wires them together. Search bar → Grid
  → tap opens Lightbox → Videos mode shows a Reels-style vertical swiper.
- **`skills/`** — two `SKILL.md` docs teaching an AI coding assistant how to
  correctly consume `media-react` + `media-ui-react`.

## Running the app

```bash
pnpm install
cp apps/web-app/.env.example apps/web-app/.env   # add your Pexels API key
cd apps/web-app
pnpm dev
```

Get a free Pexels API key at https://www.pexels.com/api/.

## Scoping decisions (judgment)

Given the ~8–12hr suggested effort, here's what was prioritized and cut:

- **Event emitter kept minimal** — a plain pub-sub with exactly the two event
  types the task asks for (`download`, `view`), instead of a generic
  wildcard/event-bus system. Two well-defined event types are easier to
  reason about and test than speculative generality the SDK doesn't need yet.
- **Caching has no TTL/invalidation** — an in-memory `Map` de-dupes
  in-flight/completed requests for the session, but doesn't expire entries.
  Fine for a demo SDK; a production version would need explicit invalidation.
- **Lightbox focus trap is hand-rolled, not a library** — a simple "Tab wraps
  within the dialog" implementation via `querySelectorAll`, rather than
  pulling in a focus-trap dependency. Enough to meet the a11y bar the task
  asks for without adding a dependency for this scope.
- **`media-native` / `media-ui-native` are real but intentionally minimal.**
  `media-native`'s hooks are logic-identical to `media-react`'s (no
  web-specific APIs are involved in `usePhotos`/`useVideos`/event
  subscription, so the same adaptation code is correct on both platforms).
  `media-ui-native` reimplements the same headless contract using RN's own
  primitives (`FlatList`'s `onEndReached` for Grid, `viewabilityConfig` for
  Reel Swiper's active-item detection, `Modal` for Lightbox) instead of
  duplicating web-specific logic like `IntersectionObserver`. These were not
  wired into a running RN app in this submission — that would be the next
  increment given more time.
- **App UI is plain/functional** — per the task, visual polish wasn't scored,
  so styling is minimal inline CSS, not a design pass.

## AI-assisted vs hand-written

This was built collaboratively with Claude (via claude.ai chat), used
throughout for: scaffolding each package, writing the initial
implementation of `media-core`'s client/cache/events, the headless hook
implementations in `media-ui-react`/`media-ui-native`, wiring `App.tsx`, and
drafting the two skill docs. Debugging (e.g. the Vite/pnpm-workspace
CJS/ESM resolution issue, missing build-script approval) was done
interactively, with fixes verified by running `tsc`/`pnpm dev` locally after
each change. Architectural decisions (dependency direction, event emitter
scope, prop-getter API shapes, what to cut given time) were reviewed and
confirmed at each step rather than accepted blindly.

## Skill docs — how they were used/tested

`skills/wiring-data.skill.md` and `skills/using-components.skill.md` were
written to capture the exact rules this codebase follows (e.g. "never import
media-core outside media-react", "always spread `getContentProps()` for the
focus trap to work"). They were used as the working reference while building
`apps/web-app/src/App.tsx` — the app's structure (provider setup, hook usage,
prop-getter spreading, loading/error state handling) follows them directly.

## Submission links

- GitHub repo: https://github.com/leenabarve/media-sdk
- Live app: https://media-sdk-web-app.vercel.app
- SDK docs: https://docs-sdk-eight.vercel.app
- Components docs: https://docs-components.vercel.app
- Chat link(s): https://claude.ai/share/cabefd2d-8020-467c-bc41-63ac0fffa305
