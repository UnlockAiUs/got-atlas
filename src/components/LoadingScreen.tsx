import { useEffect, useState } from "react";

// ---------------------------------------------------------------------------
// Full-screen loading state shown while atlas data loads.
// Uses a two-phase visibility model so the CSS opacity transition
// actually plays before the element unmounts.
// ---------------------------------------------------------------------------

interface LoadingScreenProps {
  /** When true, the screen is visible. When it transitions to false, the
   *  screen fades out over 500ms and then unmounts. */
  visible: boolean;
}

export default function LoadingScreen({ visible }: LoadingScreenProps) {
  // `mounted` keeps the DOM node alive while the fade-out plays.
  const [mounted, setMounted] = useState(visible);

  useEffect(() => {
    if (visible) {
      setMounted(true);
    } else {
      // Wait for the CSS opacity transition (500ms) before unmounting.
      const timer = setTimeout(() => setMounted(false), 550);
      return () => clearTimeout(timer);
    }
  }, [visible]);

  if (!mounted) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[var(--bg-abyss)] transition-opacity duration-500"
      style={{ opacity: visible ? 1 : 0, pointerEvents: visible ? "auto" : "none" }}
      aria-live="polite"
      aria-label="Loading atlas data"
    >
      {/* Title */}
      <h1 className="heading-gold text-3xl md:text-4xl mb-6 select-none">
        GOT Atlas
      </h1>

      {/* Pulsing gold progress line */}
      <div className="w-48 h-px bg-[var(--bg-elevated)] rounded-full overflow-hidden mb-4">
        <div className="loading-bar-fill h-full bg-gradient-to-r from-[var(--gold-dim)] via-[var(--gold-primary)] to-[var(--gold-dim)] rounded-full" />
      </div>

      {/* Status text */}
      <p className="text-sm text-[var(--text-secondary)] animate-pulse select-none">
        Loading the realm...
      </p>
    </div>
  );
}
