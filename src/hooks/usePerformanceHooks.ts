import { useEffect, useState, type RefObject } from 'react';

/**
 * Tracks browser tab visibility so WebGL scenes pause automatically when hidden.
 */
export function useTabVisible(): boolean {
  const [visible, setVisible] = useState<boolean>(() =>
    typeof document !== 'undefined' ? !document.hidden : true
  );

  useEffect(() => {
    const onVisChange = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisChange);
    return () => document.removeEventListener('visibilitychange', onVisChange);
  }, []);

  return visible;
}

/**
 * Adaptive quality tier that samples real frame timing on active 3D screens and
 * reduces DPR / particle detail automatically if frame rate drops below 45fps.
 */
export function useAdaptiveQuality(active: boolean): 'high' | 'balanced' {
  const [tier, setTier] = useState<'high' | 'balanced'>('high');

  useEffect(() => {
    if (!active || typeof window === 'undefined') return;
    let frames = 0;
    let windowStart = performance.now();
    let lowWindows = 0;
    let rafId = 0;

    const sample = (now: number) => {
      frames++;
      const elapsed = now - windowStart;
      if (elapsed >= 1200) {
        const fps = (frames * 1000) / elapsed;
        if (fps < 45) {
          lowWindows++;
          if (lowWindows >= 2) {
            setTier('balanced');
            return;
          }
        } else {
          lowWindows = 0;
        }
        frames = 0;
        windowStart = now;
      }
      rafId = requestAnimationFrame(sample);
    };

    rafId = requestAnimationFrame(sample);
    return () => cancelAnimationFrame(rafId);
  }, [active]);

  return tier;
}

/**
 * Traps keyboard Tab navigation inside modal dialogs and restores prior focus on close.
 */
export function useFocusTrap(
  open: boolean,
  containerRef: RefObject<HTMLElement | null>
): void {
  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    const prevFocused = document.activeElement as HTMLElement | null;

    const getFocusable = (): HTMLElement[] => {
      const root = containerRef.current;
      if (!root) return [];
      return Array.from(
        root.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null || el === document.activeElement);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const items = getFocusable();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first || !containerRef.current?.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last || !containerRef.current?.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (prevFocused && typeof prevFocused.focus === 'function') {
        prevFocused.focus();
      }
    };
  }, [open, containerRef]);
}
