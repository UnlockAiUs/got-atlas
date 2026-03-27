import { useState, useEffect } from "react";

const MOBILE_BREAKPOINT = "(max-width: 767px)";

/**
 * Returns `true` when the viewport is below 768px (mobile).
 * Uses `window.matchMedia` so the value updates on resize/orientation change.
 */
export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia(MOBILE_BREAKPOINT).matches
      : false,
  );

  useEffect(() => {
    const mql = window.matchMedia(MOBILE_BREAKPOINT);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mql.addEventListener("change", handler);
    // Sync in case SSR initial value was wrong
    setIsMobile(mql.matches);
    return () => mql.removeEventListener("change", handler);
  }, []);

  return isMobile;
}
