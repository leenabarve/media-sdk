---
name: media-ui-react-using-components
description: How to correctly consume media-ui-react's headless components (Grid, Lightbox, Reel Swiper) - prop-getter usage, styling contract, and accessibility behavior. Use this whenever building or modifying UI that renders photo/video results.
---

# Using media-ui-react Components

`media-ui-react` ships **zero styles and zero markup opinions**. Every
component is a hook that returns state plus "prop-getter" functions you
spread onto YOUR OWN elements. If you're about to write a `<Grid>` JSX tag,
stop - these are hooks, not components you render directly.

## Core pattern: prop-getters

Every hook returns functions like `getGridProps()`, `getItemProps(item, index)`,
etc. Always spread their return value onto the actual DOM element - never
skip a getter or hand-write the props it provides, since that's how the
keyboard/focus/observer behavior stays wired up correctly.

```tsx
const grid = useGrid({ items, hasNextPage, isLoading, onLoadMore, getItemKey });

<ul {...grid.getGridProps()}>
  {grid.items.map((item, i) => (
    <li {...grid.getItemProps(item, i)}>
      <img src={item.src.medium} onClick={() => openLightbox(i)} />
    </li>
  ))}
</ul>
<div ref={grid.loadMoreRef} />  {/* required sentinel for infinite scroll */}
```

## useGrid

- Requires `getItemKey: (item, index) => string` - since components never
  assume item shape (no coupling to Photo/Video from media-core), YOU supply
  key extraction.
- The `loadMoreRef` sentinel element MUST be rendered at the end of the list
  (even as an empty `<div>`) or infinite scroll will never trigger.
- All grid layout/spacing/columns is your CSS - the hook only manages
  loading behavior, not visual layout.

## useLightbox

- You own the open/closed state and the "currently selected item" state -
  this hook only manages keyboard behavior and focus.
- Always spread `getContentProps()` onto the dialog box element - it carries
  the `ref` needed for the focus trap. Skipping it breaks keyboard
  accessibility.
- `onNext`/`onPrev` are optional - pass `undefined` (not a no-op function)
  when there's no next/prev item, so the returned button props correctly
  report `disabled: true`.
- Built-in keyboard behavior you get for free: `Escape` closes, `←`/`→`
  navigate, `Tab` is trapped inside the dialog. Don't re-implement any of
  this yourself.

```tsx
const lightbox = useLightbox({ isOpen, onClose, onNext, onPrev });

<div {...lightbox.getOverlayProps()}>
  <div {...lightbox.getContentProps()}>
    <img src={item.src.large} />
    <button {...lightbox.getCloseButtonProps()}>Close</button>
    <button {...lightbox.getNextButtonProps()}>Next</button>
  </div>
</div>
```

## useReelSwiper

- Vertical snap-scroll is CSS you write yourself
  (`scroll-snap-type` / `scroll-snap-align`) - the hook only tracks which
  item is active via IntersectionObserver, it doesn't apply any snap styles.
- `getItemProps(item, index)` returns a `ref` callback - it MUST be attached
  to each item wrapper or active-item detection silently stops working.
- Use `activeIndex` to conditionally autoplay/pause video (e.g.
  `autoPlay={index === reel.activeIndex}`) - don't build your own visibility
  detection.

## Styling contract (applies to all three)

- Never expect any default look - every color, spacing, and layout choice is
  yours.
- Never pass `className`/`style` INTO these hooks - they don't accept styling
  props by design. Apply styles directly on the elements you render.

## Accessibility checklist when using Lightbox

- Confirm `getContentProps()` is on the actual focusable dialog wrapper.
- Confirm close/next/prev buttons use their respective prop-getters (not
  plain `onClick` you wrote yourself) so keyboard and disabled-state stay
  correct.
