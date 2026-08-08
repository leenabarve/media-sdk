import { useEffect, useRef } from "react";

// -----------------------------------------------------------------------------
// Headless Lightbox: consumer controls open/closed state and passes the
// currently-active item in themselves (this hook doesn't hold item state).
// What this hook DOES own: keyboard behavior (Escape / arrow keys), a basic
// focus trap while open, and returning focus to whatever triggered the
// lightbox on close. That's the accessibility contract the task asks for -
// styling and markup are entirely up to the consumer.
//
// Scope decision: the focus trap here is a simple "Tab wraps within content"
// implementation using querySelectorAll for focusable elements, not a full
// third-party focus-trap library. That's enough to meet the a11y bar for
// this task without adding a dependency.
// -----------------------------------------------------------------------------

export interface UseLightboxOptions {
  isOpen: boolean;
  onClose: () => void;
  onNext?: () => void;
  onPrev?: () => void;
}

export interface UseLightboxResult {
  /** Spread onto the full-screen backdrop element. */
  getOverlayProps: () => {
    role: "presentation";
    onClick: (e: React.MouseEvent) => void;
  };
  /** Spread onto the dialog content wrapper (the box holding the media). */
  getContentProps: () => {
    role: "dialog";
    "aria-modal": true;
    tabIndex: -1;
    ref: React.RefObject<HTMLElement>;
    onClick: (e: React.MouseEvent) => void;
  };
  getCloseButtonProps: () => { onClick: () => void; "aria-label": string };
  getNextButtonProps: () => { onClick: () => void; "aria-label": string; disabled: boolean };
  getPrevButtonProps: () => { onClick: () => void; "aria-label": string; disabled: boolean };
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

export function useLightbox({
  isOpen,
  onClose,
  onNext,
  onPrev,
}: UseLightboxOptions): UseLightboxResult {
  const contentRef = useRef<HTMLElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  // Open/close focus management.
  useEffect(() => {
    if (isOpen) {
      previouslyFocused.current = document.activeElement as HTMLElement;
      contentRef.current?.focus();
    } else {
      previouslyFocused.current?.focus();
    }
  }, [isOpen]);

  // Keyboard: Escape closes, arrows navigate, Tab is trapped inside content.
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "ArrowRight" && onNext) {
        onNext();
        return;
      }
      if (e.key === "ArrowLeft" && onPrev) {
        onPrev();
        return;
      }
      if (e.key === "Tab" && contentRef.current) {
        const focusable = contentRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, onNext, onPrev]);

  return {
    getOverlayProps: () => ({
      role: "presentation",
      onClick: () => onClose(),
    }),
    getContentProps: () => ({
      role: "dialog",
      "aria-modal": true,
      tabIndex: -1,
      ref: contentRef,
      // Stop clicks inside the content from bubbling to the overlay's close handler.
      onClick: (e: React.MouseEvent) => e.stopPropagation(),
    }),
    getCloseButtonProps: () => ({
      onClick: onClose,
      "aria-label": "Close",
    }),
    getNextButtonProps: () => ({
      onClick: () => onNext?.(),
      "aria-label": "Next",
      disabled: !onNext,
    }),
    getPrevButtonProps: () => ({
      onClick: () => onPrev?.(),
      "aria-label": "Previous",
      disabled: !onPrev,
    }),
  };
}
