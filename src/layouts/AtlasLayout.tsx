import { useEffect, useMemo } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { useAppStore } from "../stores/atlasStore";
import CommandPalette from "../components/CommandPalette";
import DetailPanel from "../components/DetailPanel";
import SidebarDirectory from "../components/SidebarDirectory";
import AtmosphericParticles from "../components/AtmosphericParticles";
import LoadingScreen from "../components/LoadingScreen";

// ---------------------------------------------------------------------------
// Navigation items
// ---------------------------------------------------------------------------

const NAV_ITEMS = [
  { to: "/map", label: "Map" },
  { to: "/graph", label: "Graph" },
  { to: "/family", label: "Family" },
  { to: "/timeline", label: "Timeline" },
  { to: "/battles", label: "Battles" },
  { to: "/deaths", label: "Deaths" },
] as const;

// ---------------------------------------------------------------------------
// Platform detection for keyboard shortcut display
// ---------------------------------------------------------------------------

function useIsMac() {
  return useMemo(() => {
    if (typeof navigator === "undefined") return false;
    return /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent);
  }, []);
}

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------

export default function AtlasLayout() {
  const sidebarOpen = useAppStore((s) => s.sidebarOpen);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const toggleCommandPalette = useAppStore((s) => s.toggleCommandPalette);
  const loadAtlas = useAppStore((s) => s.loadAtlas);
  const loadEnrichedData = useAppStore((s) => s.loadEnrichedData);
  const spoiler = useAppStore((s) => s.spoiler);
  const atlasStatus = useAppStore((s) => s.atlasStatus);
  const isMac = useIsMac();

  // Bootstrap: load atlas data + enriched data on mount
  useEffect(() => {
    loadAtlas();
    loadEnrichedData();
  }, [loadAtlas, loadEnrichedData]);

  // Cmd+K / Ctrl+K for command palette
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        toggleCommandPalette();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleCommandPalette]);

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-[var(--bg-base)]">
      {/* Atmospheric background particles */}
      <AtmosphericParticles />

      {/* Loading screen overlay */}
      <LoadingScreen visible={atlasStatus !== "ready"} />

      {/* ----------------------------------------------------------------- */}
      {/* Header                                                            */}
      {/* ----------------------------------------------------------------- */}
      <header className="sticky top-0 z-50 flex items-center justify-between px-4 h-14 backdrop-blur-xl bg-[var(--bg-base)]/75 border-b border-[var(--border-subtle)] shrink-0">
        {/* Left: title + sidebar toggle */}
        <div className="flex items-center gap-3">
          <button
            onClick={toggleSidebar}
            className="p-1.5 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-colors"
            aria-label="Toggle sidebar"
            type="button"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <h1 className="font-[Cinzel] text-lg font-semibold text-[var(--text-primary)] tracking-wide">
            GOT Atlas
          </h1>
        </div>

        {/* Center: navigation */}
        <nav className="flex items-center gap-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `relative px-3 py-1.5 text-sm font-medium rounded transition-colors ${
                  isActive
                    ? "text-[var(--accent-primary)] bg-[var(--accent-primary)]/10"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-4 bg-[var(--accent-primary)] rounded-full" />
                  )}
                  {item.label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Right: command palette + spoiler display */}
        <div className="flex items-center gap-3">
          <span className="text-xs text-[var(--text-secondary)] tabular-nums">
            Spoiler: S{spoiler.maxSeason} E{spoiler.maxEpisode}
          </span>
          <button
            onClick={toggleCommandPalette}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs text-[var(--text-secondary)] rounded border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] transition-colors"
            type="button"
          >
            <kbd className="text-[10px] opacity-70">{isMac ? "\u2318" : "Ctrl+"}K</kbd>
            <span>Search</span>
          </button>
        </div>
      </header>

      {/* ----------------------------------------------------------------- */}
      {/* Body: sidebar + main + detail                                     */}
      {/* ----------------------------------------------------------------- */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside
          aria-label="Sidebar navigation"
          aria-hidden={!sidebarOpen}
          className={`shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden transition-all duration-200 ${
            sidebarOpen ? "w-72" : "w-0"
          }`}
        >
          {sidebarOpen && <SidebarDirectory />}
        </aside>

        {/* Main content */}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>

        {/* Detail panel (right) */}
        <DetailPanel />
      </div>

      {/* Command palette (Cmd+K) */}
      <CommandPalette />
    </div>
  );
}
