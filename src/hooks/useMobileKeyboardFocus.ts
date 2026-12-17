import { useEffect, useRef } from 'react';
import { computeKeyboardInsetPx, isTextInputElement } from '../domain/keyboardScroll';

const LAYOUT_KEYBOARD_THRESHOLD_PX = 140;

function resolveScrollContainerTarget(el: HTMLElement): HTMLElement {
  const label = el.closest('label');
  return label instanceof HTMLElement ? label : el;
}

function getScrollBehavior(): ScrollBehavior {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return 'auto';
    }
  }
  return 'smooth';
}

/**
 * Tracks soft-keyboard opening via VisualViewport + layout resize deltas, updates
 * `--keyboard-inset` / `data-keyboard-open` on `<html>`, and scrolls focused fields
 * cleanly into view after the Android keyboard animation settles.
 */
export function useMobileKeyboardFocus(): void {
  const maxLayoutHeightRef = useRef<number>(
    typeof window !== 'undefined' ? window.innerHeight : 0
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return undefined;
    }

    const root = document.documentElement;
    maxLayoutHeightRef.current = window.innerHeight;
    const timers: Array<ReturnType<typeof setTimeout>> = [];

    const clearPendingTimers = () => {
      while (timers.length > 0) {
        const t = timers.pop();
        if (t !== undefined) clearTimeout(t);
      }
    };

    const getFocusedTextInput = (): HTMLElement | null => {
      const active = document.activeElement;
      if (!(active instanceof HTMLElement)) return null;
      return isTextInputElement({
        tagName: active.tagName,
        type: active instanceof HTMLInputElement ? active.type : undefined,
      })
        ? active
        : null;
    };

    const updateKeyboardState = () => {
      const focusedInput = getFocusedTextInput();
      if (!focusedInput && window.innerHeight > maxLayoutHeightRef.current) {
        maxLayoutHeightRef.current = window.innerHeight;
      }

      const vv = window.visualViewport;
      const vvResult = vv
        ? computeKeyboardInsetPx({
            layoutHeight: window.innerHeight,
            visualViewportHeight: vv.height,
            visualViewportOffsetTop: vv.offsetTop,
          })
        : { insetPx: 0, isKeyboardOpen: false };

      const layoutShrunk =
        Boolean(focusedInput) &&
        maxLayoutHeightRef.current - window.innerHeight >= LAYOUT_KEYBOARD_THRESHOLD_PX;

      const isOpen = vvResult.isKeyboardOpen || layoutShrunk;

      root.style.setProperty('--keyboard-inset', `${vvResult.insetPx}px`);
      if (isOpen) {
        root.setAttribute('data-keyboard-open', 'true');
      } else {
        root.removeAttribute('data-keyboard-open');
      }
    };

    const scrollActiveFieldIntoView = (target: HTMLElement) => {
      const scrollEl = resolveScrollContainerTarget(target);
      try {
        scrollEl.scrollIntoView({
          block: 'center',
          inline: 'nearest',
          behavior: getScrollBehavior(),
        });
      } catch {
        // Fallback for older WebViews
        scrollEl.scrollIntoView(false);
      }
    };

    const scheduleFocusRecenter = (target: HTMLElement) => {
      clearPendingTimers();
      const behaviorRun = () => {
        if (document.activeElement === target) {
          scrollActiveFieldIntoView(target);
        }
      };
      timers.push(setTimeout(behaviorRun, 60));
      timers.push(setTimeout(behaviorRun, 280));
    };

    const handleFocusIn = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      if (
        !isTextInputElement({
          tagName: target.tagName,
          type: target instanceof HTMLInputElement ? target.type : undefined,
        })
      ) {
        return;
      }
      updateKeyboardState();
      scheduleFocusRecenter(target);
    };

    const handleFocusOut = () => {
      const t = setTimeout(() => {
        updateKeyboardState();
      }, 120);
      timers.push(t);
    };

    const handleViewportChange = () => {
      updateKeyboardState();
      const focused = getFocusedTextInput();
      if (focused) {
        scrollActiveFieldIntoView(focused);
      }
    };

    const vv = window.visualViewport;
    vv?.addEventListener('resize', handleViewportChange);
    vv?.addEventListener('scroll', updateKeyboardState);
    window.addEventListener('resize', handleViewportChange);
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);

    updateKeyboardState();

    return () => {
      clearPendingTimers();
      vv?.removeEventListener('resize', handleViewportChange);
      vv?.removeEventListener('scroll', updateKeyboardState);
      window.removeEventListener('resize', handleViewportChange);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
      root.style.removeProperty('--keyboard-inset');
      root.removeAttribute('data-keyboard-open');
    };
  }, []);
}
