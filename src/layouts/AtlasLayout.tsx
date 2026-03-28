import { useCallback, useEffect, useMemo, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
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

// Primary bottom tabs (shown directly in tab bar)
const BOTTOM_TABS = [
  { to: "/map", label: "Map", key: "map" },
  { to: "/timeline", label: "Timeline", key: "timeline" },
  { to: "/family", label: "Houses", key: "houses" },
] as const;

// Overflow items (shown in "More" drawer)
const MORE_ITEMS = [
  { to: "/graph", label: "Graph" },
  { to: "/battles", label: "Battles" },
  { to: "/deaths", label: "Deaths" },
] as const;

// ---------------------------------------------------------------------------
// Inline SVG icons for bottom tabs
// ---------------------------------------------------------------------------

function CompassIcon({ className }: { className?: string }) {
  return (
    <svg className={className} width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" fill="currentColor" opacity="0.2" stroke="none" />
      <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
    </svg>
  );
}

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg className={className} width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

function ShieldIcon({ className }: { className?: string }) {
  return (
    <svg className={className} width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );
}

function DotsIcon({ className }: { className?: string }) {
  return (
    <svg className={className} width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="1.5" fill="currentColor" />
      <circle cx="12" cy="5" r="1.5" fill="currentColor" />
      <circle cx="12" cy="19" r="1.5" fill="currentColor" />
    </svg>
  );
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function HamburgerIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

// More-menu icons
function GraphIcon({ className }: { className?: string }) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="6" cy="6" r="2" />
      <circle cx="18" cy="6" r="2" />
      <circle cx="6" cy="18" r="2" />
      <circle cx="18" cy="18" r="2" />
      <line x1="8" y1="6" x2="16" y2="6" />
      <line x1="6" y1="8" x2="6" y2="16" />
      <line x1="18" y1="8" x2="18" y2="16" />
      <line x1="8" y1="18" x2="16" y2="18" />
    </svg>
  );
}

function SwordsIcon({ className }: { className?: string }) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14.5 17.5L3 6V3h3l11.5 11.5" />
      <path d="M13 19l6-6" />
      <path d="M16 16l4 4" />
      <path d="M19 21l2-2" />
    </svg>
  );
}

function SkullIcon({ className }: { className?: string }) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="10" r="7" />
      <circle cx="9" cy="9" r="1.5" fill="currentColor" />
      <circle cx="15" cy="9" r="1.5" fill="currentColor" />
      <path d="M9 17v4" />
      <path d="M12 17v4" />
      <path d="M15 17v4" />
    </svg>
  );
}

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
// Mobile hamburger overlay
// ---------------------------------------------------------------------------

function MobileMenuOverlay({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const spoiler = useAppStore((s) => s.spoiler);
  const setSpoiler = useAppStore((s) => s.setSpoiler);
  const navigate = useNavigate();

  const handleNav = useCallback(
    (to: string) => {
      navigate(to);
      onClose();
    },
    [navigate, onClose],
  );

  // Lock body scroll when open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-[var(--bg-base)]/95 backdrop-blur-2xl md:hidden animate-in fade-in duration-200">
      {/* Menu header */}
      <div className="flex items-center justify-between px-4 h-12 shrink-0 border-b border-[var(--border-subtle)]">
        <h2 className="font-[Cinzel] text-base font-semibold text-[var(--text-primary)]">
          Menu
        </h2>
        <button
          onClick={onClose}
          className="p-1.5 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-colors"
          aria-label="Close menu"
          type="button"
        >
          <CloseIcon />
        </button>
      </div>

      {/* Navigation links */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <p className="text-[10px] uppercase tracking-widest text-[var(--text-secondary)] mb-2 px-2">
          Navigation
        </p>
        <nav className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.to}
              onClick={() => handleNav(item.to)}
              className="flex items-center gap-3 px-3 py-3 text-sm font-medium text-[var(--text-primary)] rounded-lg hover:bg-[var(--bg-elevated)] active:bg-[var(--bg-elevated)] transition-colors text-left"
              type="button"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Spoiler control */}
        <div className="mt-6 pt-4 border-t border-[var(--border-subtle)]">
          <p className="text-[10px] uppercase tracking-widest text-[var(--text-secondary)] mb-3 px-2">
            Spoiler Control
          </p>
          <div className="px-2 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm text-[var(--text-secondary)]">
                Max Season
              </label>
              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    setSpoiler(spoiler.maxSeason - 1, spoiler.maxEpisode)
                  }
                  disabled={spoiler.maxSeason <= 1}
                  className="w-8 h-8 flex items-center justify-center rounded bg-[var(--bg-elevated)] text-[var(--text-primary)] disabled:opacity-30 transition-colors"
                  type="button"
                >
                  -
                </button>
                <span className="text-sm text-[var(--text-primary)] tabular-nums w-6 text-center">
                  {spoiler.maxSeason}
                </span>
                <button
                  onClick={() =>
                    setSpoiler(spoiler.maxSeason + 1, spoiler.maxEpisode)
                  }
                  disabled={spoiler.maxSeason >= 8}
                  className="w-8 h-8 flex items-center justify-center rounded bg-[var(--bg-elevated)] text-[var(--text-primary)] disabled:opacity-30 transition-colors"
                  type="button"
                >
                  +
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <label className="text-sm text-[var(--text-secondary)]">
                Max Episode
              </label>
              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    setSpoiler(spoiler.maxSeason, spoiler.maxEpisode - 1)
                  }
                  disabled={spoiler.maxEpisode <= 1}
                  className="w-8 h-8 flex items-center justify-center rounded bg-[var(--bg-elevated)] text-[var(--text-primary)] disabled:opacity-30 transition-colors"
                  type="button"
                >
                  -
                </button>
                <span className="text-sm text-[var(--text-primary)] tabular-nums w-6 text-center">
                  {spoiler.maxEpisode}
                </span>
                <button
                  onClick={() =>
                    setSpoiler(spoiler.maxSeason, spoiler.maxEpisode + 1)
                  }
                  disabled={
                    spoiler.maxEpisode >=
                    (spoiler.maxSeason === 8
                      ? 6
                      : spoiler.maxSeason === 7
                        ? 7
                        : 10)
                  }
                  className="w-8 h-8 flex items-center justify-center rounded bg-[var(--bg-elevated)] text-[var(--text-primary)] disabled:opacity-30 transition-colors"
                  type="button"
                >
                  +
                </button>
              </div>
            </div>
            <p className="text-xs text-[var(--text-secondary)] opacity-70">
              Content beyond S{spoiler.maxSeason} E{spoiler.maxEpisode} will be
              hidden.
            </p>
          </div>
        </div>

        {/* Sidebar directory (full mobile browsing) */}
        <div className="mt-6 pt-4 border-t border-[var(--border-subtle)]">
          <p className="text-[10px] uppercase tracking-widest text-[var(--text-secondary)] mb-3 px-2">
            Browse
          </p>
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden max-h-[50vh] overflow-y-auto">
            <SidebarDirectory />
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Mobile "More" drawer (overflow nav items)
// ---------------------------------------------------------------------------

function MobileMoreDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();

  const handleNav = useCallback(
    (to: string) => {
      navigate(to);
      onClose();
    },
    [navigate, onClose],
  );

  if (!open) return null;

  const moreIcons: Record<string, React.ReactNode> = {
    "/graph": <GraphIcon />,
    "/battles": <SwordsIcon />,
    "/deaths": <SkullIcon />,
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-[55] bg-black/50 md:hidden"
        onClick={onClose}
      />
      {/* Drawer (rises from bottom, sits above tab bar) */}
      <div className="fixed left-0 right-0 bottom-[calc(56px+env(safe-area-inset-bottom))] z-[56] md:hidden animate-in slide-in-from-bottom duration-200">
        <div className="mx-3 mb-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] backdrop-blur-xl overflow-hidden shadow-xl">
          <div className="px-4 pt-3 pb-1">
            <p className="text-[10px] uppercase tracking-widest text-[var(--text-secondary)]">
              More
            </p>
          </div>
          {MORE_ITEMS.map((item) => (
            <button
              key={item.to}
              onClick={() => handleNav(item.to)}
              className="flex items-center gap-3 w-full px-4 py-3 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] active:bg-[var(--bg-elevated)] transition-colors text-left"
              type="button"
            >
              <span className="text-[var(--text-secondary)]">
                {moreIcons[item.to]}
              </span>
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Mobile bottom tab bar
// ---------------------------------------------------------------------------

function MobileBottomTabs() {
  const location = useLocation();
  const navigate = useNavigate();
  const [moreOpen, setMoreOpen] = useState(false);

  const pathname = location.pathname;

  // Determine if a "More" route is active
  const isMoreActive = MORE_ITEMS.some((item) =>
    pathname.startsWith(item.to),
  );

  const tabIcons: Record<string, (props: { className?: string }) => React.ReactNode> = {
    map: CompassIcon,
    timeline: ClockIcon,
    houses: ShieldIcon,
  };

  return (
    <>
      <MobileMoreDrawer open={moreOpen} onClose={() => setMoreOpen(false)} />

      {/* Tab bar */}
      <nav
        className="flex md:hidden shrink-0 items-end justify-around border-t border-[var(--border-subtle)] backdrop-blur-xl bg-[var(--bg-base)]/80 relative z-40"
        style={{
          height: "calc(56px + env(safe-area-inset-bottom))",
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
        aria-label="Mobile navigation"
      >
        {BOTTOM_TABS.map((tab) => {
          const isActive = pathname.startsWith(tab.to);
          const Icon = tabIcons[tab.key];
          return (
            <button
              key={tab.key}
              onClick={() => {
                setMoreOpen(false);
                navigate(tab.to);
              }}
              className={`flex flex-col items-center justify-center gap-0.5 flex-1 h-14 transition-colors ${
                isActive
                  ? "text-[var(--accent-primary)]"
                  : "text-[var(--text-secondary)]"
              }`}
              type="button"
              aria-label={tab.label}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon />
              <span className="text-[10px] font-medium leading-tight">
                {tab.label}
              </span>
              {isActive && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-0.5 bg-[var(--accent-primary)] rounded-full" />
              )}
            </button>
          );
        })}

        {/* More tab */}
        <button
          onClick={() => setMoreOpen((v) => !v)}
          className={`flex flex-col items-center justify-center gap-0.5 flex-1 h-14 transition-colors ${
            isMoreActive || moreOpen
              ? "text-[var(--accent-primary)]"
              : "text-[var(--text-secondary)]"
          }`}
          type="button"
          aria-label="More navigation options"
          aria-expanded={moreOpen}
        >
          <DotsIcon />
          <span className="text-[10px] font-medium leading-tight">More</span>
        </button>
      </nav>
    </>
  );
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

  // Mobile-only UI state
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
    <div className="flex flex-col h-screen overflow-hidden bg-[var(--bg-base)]" style={{ overflowX: "hidden" }}>
      {/* Atmospheric background particles */}
      <AtmosphericParticles />

      {/* Loading screen overlay */}
      <LoadingScreen visible={atlasStatus !== "ready"} />

      {/* ----------------------------------------------------------------- */}
      {/* DESKTOP Header (md and above) — unchanged                         */}
      {/* ----------------------------------------------------------------- */}
      <header className="hidden md:flex sticky top-0 z-50 items-center justify-between px-4 h-14 backdrop-blur-xl bg-[var(--bg-base)]/75 border-b border-[var(--border-subtle)] shrink-0">
        {/* Left: title + sidebar toggle */}
        <div className="flex items-center gap-3">
          <button
            onClick={toggleSidebar}
            className="p-1.5 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-colors"
            aria-label="Toggle sidebar"
            type="button"
          >
            <HamburgerIcon />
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
            <kbd className="text-[10px] opacity-70">
              {isMac ? "\u2318" : "Ctrl+"}K
            </kbd>
            <span>Search</span>
          </button>
        </div>
      </header>

      {/* ----------------------------------------------------------------- */}
      {/* MOBILE Header (below md) — simplified                             */}
      {/* ----------------------------------------------------------------- */}
      <header className="flex md:hidden sticky top-0 z-50 items-center justify-between px-3 h-12 backdrop-blur-xl bg-[var(--bg-base)]/80 border-b border-[var(--border-subtle)] shrink-0">
        {/* Left: app title */}
        <h1 className="font-[Cinzel] text-base font-semibold text-[var(--text-primary)] tracking-wide">
          GOT Atlas
        </h1>

        {/* Right: search + hamburger */}
        <div className="flex items-center gap-1">
          <button
            onClick={toggleCommandPalette}
            className="p-2 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-colors"
            aria-label="Search"
            type="button"
          >
            <SearchIcon />
          </button>
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-colors"
            aria-label="Open menu"
            type="button"
          >
            <HamburgerIcon />
          </button>
        </div>
      </header>

      {/* Mobile full-screen menu overlay */}
      <MobileMenuOverlay
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      {/* ----------------------------------------------------------------- */}
      {/* Body: sidebar + main + detail                                     */}
      {/* ----------------------------------------------------------------- */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar — desktop only */}
        <aside
          aria-label="Sidebar navigation"
          aria-hidden={!sidebarOpen}
          className={`hidden md:block shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden transition-all duration-200 ${
            sidebarOpen ? "md:w-72" : "w-0"
          }`}
        >
          {sidebarOpen && <SidebarDirectory />}
        </aside>

        {/* Main content — full width on mobile */}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>

        {/* Detail panel (right) — hidden on mobile via its own classes */}
        <DetailPanel />
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* Mobile bottom tab bar                                             */}
      {/* ----------------------------------------------------------------- */}
      <MobileBottomTabs />

      {/* Command palette (Cmd+K) */}
      <CommandPalette />
    </div>
  );
}
