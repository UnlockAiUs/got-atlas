import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAppStore } from "../stores/atlasStore";
import type { TimelineEvent } from "../lib/enrichedData";

// ---------------------------------------------------------------------------
// Constants & Types
// ---------------------------------------------------------------------------

const EPISODES_PER_SEASON: Record<number, number> = {
  1: 10, 2: 10, 3: 10, 4: 10, 5: 10, 6: 10, 7: 7, 8: 6,
};
const SEASON_COUNT = 8;

/** Event type to visual config */
const EVENT_TYPE_CONFIG: Record<string, { color: string; icon: string; label: string }> = {
  death:        { color: "#C62828", icon: "\u2620",  label: "Deaths" },
  battle:       { color: "#546E7A", icon: "\u2694",  label: "Battles" },
  political:    { color: "#C5A53A", icon: "\u265A",  label: "Political" },
  coronation:   { color: "#C5A53A", icon: "\u265A",  label: "Political" },
  dragon:       { color: "#D4620B", icon: "\uD83D\uDC32", label: "Dragons" },
  white_walker: { color: "#4FC1E9", icon: "\u2744",  label: "White Walkers" },
  betrayal:     { color: "#7B1FA2", icon: "\uD83D\uDDE1", label: "Betrayals" },
  marriage:     { color: "#90A4AE", icon: "\uD83D\uDD17", label: "Marriages" },
  revelation:   { color: "#B8860B", icon: "\uD83D\uDC41", label: "Revelations" },
  escape:       { color: "#5D7B6F", icon: "\uD83C\uDFC3", label: "Other" },
  arrival:      { color: "#5D7B6F", icon: "\uD83D\uDEA9", label: "Other" },
};

function getEventConfig(type: string) {
  return EVENT_TYPE_CONFIG[type] ?? { color: "#5D7B6F", icon: "\u26A1", label: "Other" };
}

/** Season band color gradients (warm gold S1-2 -> neutral S3-4 -> dark S5-6 -> icy blue S7-8) */
const SEASON_COLORS: Record<number, { bg: string; accent: string }> = {
  1: { bg: "rgba(200, 169, 81, 0.06)", accent: "#C8A951" },
  2: { bg: "rgba(186, 152, 60, 0.06)", accent: "#BA983C" },
  3: { bg: "rgba(139, 69, 19, 0.07)",  accent: "#C62828" },
  4: { bg: "rgba(76, 86, 106, 0.07)",  accent: "#546E7A" },
  5: { bg: "rgba(123, 31, 162, 0.05)", accent: "#7B1FA2" },
  6: { bg: "rgba(90, 70, 50, 0.06)",   accent: "#8D6E63" },
  7: { bg: "rgba(79, 193, 233, 0.05)", accent: "#4FC1E9" },
  8: { bg: "rgba(79, 193, 233, 0.07)", accent: "#39A0C4" },
};

/** Category filter chips */
const FILTER_CATEGORIES = [
  { key: "all",          label: "All",           icon: "\u2726", color: "#C8A951" },
  { key: "death",        label: "Deaths",        icon: "\u2620", color: "#C62828" },
  { key: "battle",       label: "Battles",       icon: "\u2694", color: "#546E7A" },
  { key: "political",    label: "Political",     icon: "\u265A", color: "#C5A53A" },
  { key: "dragon",       label: "Dragons",       icon: "\uD83D\uDC32", color: "#D4620B" },
  { key: "white_walker", label: "White Walkers", icon: "\u2744", color: "#4FC1E9" },
  { key: "betrayal",     label: "Betrayals",     icon: "\uD83D\uDDE1", color: "#7B1FA2" },
  { key: "marriage",     label: "Marriages",     icon: "\uD83D\uDD17", color: "#90A4AE" },
  { key: "revelation",   label: "Revelations",   icon: "\uD83D\uDC41", color: "#B8860B" },
] as const;

/** Narrative threads */
const NARRATIVE_THREADS: Array<{
  key: string;
  label: string;
  color: string;
  eventIds: string[];
}> = [
  {
    key: "war-five-kings",
    label: "War of Five Kings",
    color: "#C62828",
    eventIds: [
      "event_013", "event_017", "event_018", "event_019", "event_020",
      "event_021", "event_023", "event_024", "event_026", "event_030",
      "event_031", "event_033", "event_034", "event_037", "event_038",
      "event_039", "event_040", "event_041", "event_042",
    ],
  },
  {
    key: "daenerys-rise",
    label: "Daenerys's Rise",
    color: "#D4620B",
    eventIds: [
      "event_003", "event_010", "event_014", "event_015", "event_022",
      "event_029", "event_045", "event_046", "event_056", "event_063",
      "event_068", "event_072", "event_074", "event_081", "event_087",
      "event_097", "event_104", "event_105", "event_109", "event_113",
    ],
  },
  {
    key: "white-walker-threat",
    label: "White Walker Threat",
    color: "#4FC1E9",
    eventIds: [
      "event_001", "event_025", "event_036", "event_052", "event_076",
      "event_079", "event_080", "event_090", "event_098", "event_099",
      "event_100", "event_101", "event_110",
    ],
  },
  {
    key: "stark-return",
    label: "Stark Diaspora & Return",
    color: "#5D7B6F",
    eventIds: [
      "event_002", "event_004", "event_012", "event_013", "event_009",
      "event_044", "event_048", "event_051", "event_057", "event_059",
      "event_063", "event_064", "event_067", "event_069", "event_070",
      "event_077", "event_082",
    ],
  },
  {
    key: "cersei-power",
    label: "Cersei's Power Grab",
    color: "#7B1FA2",
    eventIds: [
      "event_007", "event_008", "event_050", "event_055", "event_065",
      "event_066", "event_067", "event_086", "event_088",
    ],
  },
  {
    key: "jon-identity",
    label: "Jon Snow's Identity",
    color: "#90A4AE",
    eventIds: [
      "event_009", "event_025", "event_057", "event_059", "event_060",
      "event_073", "event_080", "event_089", "event_091",
    ],
  },
  {
    key: "arya-vengeance",
    label: "Arya's Vengeance",
    color: "#B8860B",
    eventIds: [
      "event_033", "event_046", "event_058", "event_069", "event_070",
      "event_082",
    ],
  },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function isWithinSpoiler(
  season: number,
  episode: number,
  maxSeason: number,
  maxEpisode: number,
): boolean {
  if (season < maxSeason) return true;
  if (season === maxSeason && episode <= maxEpisode) return true;
  return false;
}

function clampedSpoilerEpisode(maxSeason: number, maxEpisode: number): number {
  const seasonEps = EPISODES_PER_SEASON[maxSeason] ?? 10;
  return Math.min(maxEpisode, seasonEps);
}

function truncate(str: string, max: number): string {
  return str.length > max ? str.slice(0, max - 1) + "\u2026" : str;
}

/** Matches an event type to filter key, handling aliases like coronation -> political */
function matchesCategory(eventType: string, category: string): boolean {
  if (category === "all") return true;
  if (eventType === category) return true;
  if (category === "political" && eventType === "coronation") return true;
  return false;
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

/** Single event card on the timeline */
function EventCard({
  event,
  isSelected,
  isHighlighted,
  isFaded,
  isSpoilered,
  onClick,
}: {
  event: TimelineEvent;
  isSelected: boolean;
  isHighlighted: boolean;
  isFaded: boolean;
  isSpoilered: boolean;
  onClick: () => void;
}) {
  const config = getEventConfig(event.type);
  const isImportant = event.importance >= 8;

  if (isSpoilered) {
    return (
      <div
        className="timeline-card timeline-card--spoiler"
        style={{
          borderColor: "rgba(100, 100, 120, 0.3)",
        }}
      >
        <div className="timeline-card__icon" style={{ color: "#555" }}>?</div>
        <div className="timeline-card__name" style={{ color: "#555" }}>
          ???
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "timeline-card",
        isSelected && "timeline-card--selected",
        isImportant && "timeline-card--important",
        isFaded && "timeline-card--faded",
        isHighlighted && "timeline-card--highlighted",
      ]
        .filter(Boolean)
        .join(" ")}
      style={{
        "--card-accent": config.color,
        borderColor: isSelected
          ? "#FFD700"
          : isImportant
          ? "rgba(255, 215, 0, 0.5)"
          : "rgba(200, 169, 81, 0.15)",
      } as React.CSSProperties}
      title={`${event.name}\nS${event.season}E${event.episode} — ${event.episodeTitle}\n${event.description}`}
    >
      <div className="timeline-card__icon" style={{ color: config.color }}>
        {config.icon}
      </div>
      <div className="timeline-card__body">
        <div className="timeline-card__name">
          {truncate(event.name, 32)}
        </div>
        <div className="timeline-card__meta">
          {event.locationName}
        </div>
      </div>
      {isImportant && <div className="timeline-card__importance-dot" />}
    </button>
  );
}

/** Season tab button */
function SeasonTab({
  season,
  isActive,
  onClick,
}: {
  season: number;
  isActive: boolean;
  onClick: () => void;
}) {
  const colors = SEASON_COLORS[season];
  return (
    <button
      type="button"
      onClick={onClick}
      className={`timeline-season-tab ${isActive ? "timeline-season-tab--active" : ""}`}
      style={{
        "--tab-accent": colors.accent,
      } as React.CSSProperties}
    >
      S{season}
    </button>
  );
}

/** Filter chip */
function FilterChip({
  label,
  icon,
  color,
  isActive,
  onClick,
}: {
  label: string;
  icon: string;
  color: string;
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`timeline-filter-chip ${isActive ? "timeline-filter-chip--active" : ""}`}
      style={{
        "--chip-color": color,
      } as React.CSSProperties}
    >
      <span className="timeline-filter-chip__icon">{icon}</span>
      {label}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Main TimelineView
// ---------------------------------------------------------------------------

export default function TimelineView() {
  const enrichedData = useAppStore((s) => s.enrichedData);
  const enrichedStatus = useAppStore((s) => s.enrichedStatus);
  const loadEnrichedData = useAppStore((s) => s.loadEnrichedData);
  const spoiler = useAppStore((s) => s.spoiler);
  const setSpoiler = useAppStore((s) => s.setSpoiler);
  const selectedEventId = useAppStore((s) => s.selectedEventId);
  const selectEvent = useAppStore((s) => s.selectEvent);

  // Local state
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [majorOnly, setMajorOnly] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeThread, setActiveThread] = useState<string | null>(null);
  const [visibleSeason, setVisibleSeason] = useState(1);
  const [showThreads, setShowThreads] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Refs for scroll
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const seasonRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  // Load enriched data on mount
  useEffect(() => {
    if (enrichedStatus === "idle") {
      loadEnrichedData();
    }
  }, [enrichedStatus, loadEnrichedData]);

  // Spoiler values
  const clampedMaxEp = clampedSpoilerEpisode(spoiler.maxSeason, spoiler.maxEpisode);

  // All events, sorted
  const allEvents = useMemo(() => {
    if (!enrichedData) return [];
    return [...enrichedData.events].sort(
      (a, b) => a.season - b.season || a.episode - b.episode,
    );
  }, [enrichedData]);

  // Events grouped by season
  const eventsBySeason = useMemo(() => {
    const map = new Map<number, TimelineEvent[]>();
    for (let s = 1; s <= SEASON_COUNT; s++) {
      map.set(s, []);
    }
    for (const ev of allEvents) {
      const arr = map.get(ev.season);
      if (arr) arr.push(ev);
    }
    return map;
  }, [allEvents]);

  // Search matching
  const searchMatches = useMemo(() => {
    if (!searchQuery.trim()) return null;
    const terms = searchQuery.toLowerCase().split(/\s+/);
    const matchIds = new Set<string>();
    for (const ev of allEvents) {
      const haystack = [
        ev.name,
        ev.description,
        ev.locationName,
        ev.type,
        ev.episodeTitle,
        ...ev.involvedCharacters,
        ...ev.involvedHouses,
      ]
        .join(" ")
        .toLowerCase();
      if (terms.every((t) => haystack.includes(t))) {
        matchIds.add(ev.id);
      }
    }
    return matchIds;
  }, [searchQuery, allEvents]);

  // Thread matching
  const threadEventIds = useMemo(() => {
    if (!activeThread) return null;
    const thread = NARRATIVE_THREADS.find((t) => t.key === activeThread);
    return thread ? new Set(thread.eventIds) : null;
  }, [activeThread]);

  // Determine whether an event is faded, highlighted, or visible
  const getEventVisibility = useCallback(
    (ev: TimelineEvent) => {
      const withinSpoiler = isWithinSpoiler(
        ev.season,
        ev.episode,
        spoiler.maxSeason,
        clampedMaxEp,
      );
      const isSpoilered = !withinSpoiler;

      // Importance filter
      if (majorOnly && ev.importance < 7 && !isSpoilered) {
        return { visible: false, faded: true, highlighted: false, isSpoilered };
      }

      // Category filter
      const categoryMatch =
        activeCategory === "all" || matchesCategory(ev.type, activeCategory);

      // Search filter
      const searchMatch = searchMatches === null || searchMatches.has(ev.id);

      // Thread filter
      const threadMatch = threadEventIds === null || threadEventIds.has(ev.id);

      const isActive = categoryMatch && searchMatch && threadMatch;

      return {
        visible: true,
        faded: !isActive,
        highlighted: searchMatches !== null && searchMatches.has(ev.id),
        isSpoilered,
      };
    },
    [spoiler, clampedMaxEp, activeCategory, majorOnly, searchMatches, threadEventIds],
  );

  // Scroll to a season
  const scrollToSeason = useCallback((season: number) => {
    const el = seasonRefs.current.get(season);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", inline: "start", block: "nearest" });
    }
  }, []);

  // Detect visible season on scroll
  const handleScroll = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const scrollLeft = container.scrollLeft;
    const containerWidth = container.clientWidth;
    const center = scrollLeft + containerWidth / 2;

    let closestSeason = 1;
    let closestDist = Infinity;

    for (const [season, el] of seasonRefs.current) {
      const elCenter = el.offsetLeft + el.offsetWidth / 2;
      const dist = Math.abs(elCenter - center);
      if (dist < closestDist) {
        closestDist = dist;
        closestSeason = season;
      }
    }

    setVisibleSeason(closestSeason);
  }, []);

  // Handle event click
  const handleEventClick = useCallback(
    (ev: TimelineEvent) => {
      if (selectedEventId === ev.id) {
        selectEvent(null);
      } else {
        selectEvent(ev.id, ev.name);
      }
    },
    [selectedEventId, selectEvent],
  );

  // ---------------------------------------------------------------------------
  // Loading / error
  // ---------------------------------------------------------------------------

  if (enrichedStatus === "loading" || enrichedStatus === "idle") {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="timeline-loading-spinner" />
          <p
            style={{
              fontFamily: "'Cinzel', serif",
              color: "var(--text-gold, #E8D08C)",
              fontSize: 14,
              marginTop: 16,
            }}
          >
            Unfurling the scrolls of history...
          </p>
        </div>
      </div>
    );
  }

  if (enrichedStatus === "error" || !enrichedData) {
    return (
      <div className="flex items-center justify-center h-full">
        <p style={{ color: "var(--blood-bright, #E05A4A)" }}>
          Failed to load timeline data.
        </p>
      </div>
    );
  }

  // Count visible events
  const totalVisible = allEvents.filter(
    (ev) => getEventVisibility(ev).visible && !getEventVisibility(ev).isSpoilered,
  ).length;

  return (
    <div className="timeline-view">
      {/* ---- TOP CONTROLS ---- */}
      <div className="timeline-controls">
        {/* Season tabs — horizontal scrollable on mobile */}
        <div className="timeline-season-tabs">
          {Array.from({ length: SEASON_COUNT }, (_, i) => i + 1).map((s) => (
            <SeasonTab
              key={s}
              season={s}
              isActive={visibleSeason === s}
              onClick={() => scrollToSeason(s)}
            />
          ))}
        </div>

        {/* Search + mobile filter toggle row */}
        <div className="timeline-search-row">
          <div className="timeline-search">
            <span className="timeline-search__icon">{"\uD83D\uDD0D"}</span>
            <input
              type="text"
              placeholder="Search events, characters, locations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="timeline-search__input"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="timeline-search__clear"
              >
                \u2715
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowMobileFilters((v) => !v)}
            className="timeline-mobile-filter-toggle"
            aria-label="Toggle filters"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
            </svg>
            {activeCategory !== "all" || activeThread !== null ? (
              <span className="timeline-mobile-filter-toggle__dot" />
            ) : null}
          </button>
        </div>

        {/* Filter chips — horizontal scrollable on mobile, collapsible */}
        <div className={`timeline-filters ${showMobileFilters ? "timeline-filters--mobile-open" : ""}`}>
          {FILTER_CATEGORIES.map((cat) => (
            <FilterChip
              key={cat.key}
              label={cat.label}
              icon={cat.icon}
              color={cat.color}
              isActive={activeCategory === cat.key}
              onClick={() =>
                setActiveCategory((prev) =>
                  prev === cat.key ? "all" : cat.key,
                )
              }
            />
          ))}
        </div>

        {/* Second row: importance toggle + spoiler + narrative threads */}
        <div className={`timeline-controls__row2 ${showMobileFilters ? "timeline-controls__row2--mobile-open" : ""}`}>
          {/* Importance toggle */}
          <button
            type="button"
            onClick={() => setMajorOnly((prev) => !prev)}
            className={`timeline-importance-toggle ${
              majorOnly ? "timeline-importance-toggle--active" : ""
            }`}
          >
            {majorOnly ? "\u2605 Major Events Only" : "\u2606 Show All Events"}
            <span className="timeline-importance-toggle__count">
              {totalVisible}
            </span>
          </button>

          {/* Spoiler control */}
          <div className="timeline-spoiler-control">
            <label className="timeline-spoiler-control__label">
              Spoiler Limit:
              <span className="timeline-spoiler-control__value">
                S{spoiler.maxSeason}
              </span>
            </label>
            <input
              type="range"
              min={1}
              max={8}
              value={spoiler.maxSeason}
              onChange={(e) => {
                const s = Number(e.target.value);
                setSpoiler(s, EPISODES_PER_SEASON[s] ?? 10);
              }}
              className="timeline-spoiler-control__slider"
            />
          </div>

          {/* Narrative threads — behind toggle on mobile */}
          <button
            type="button"
            onClick={() => setShowThreads((prev) => !prev)}
            className="timeline-threads-toggle"
          >
            Threads {activeThread ? "(1)" : ""}
            <span className="timeline-threads-toggle__chevron">{showThreads ? "\u25B4" : "\u25BE"}</span>
          </button>
          <div className={`timeline-threads ${showThreads ? "timeline-threads--open" : ""}`}>
            <span className="timeline-threads__label">Threads:</span>
            {NARRATIVE_THREADS.map((thread) => (
              <button
                key={thread.key}
                type="button"
                onClick={() =>
                  setActiveThread((prev) =>
                    prev === thread.key ? null : thread.key,
                  )
                }
                className={`timeline-thread-chip ${
                  activeThread === thread.key
                    ? "timeline-thread-chip--active"
                    : ""
                }`}
                style={{
                  "--thread-color": thread.color,
                } as React.CSSProperties}
              >
                {thread.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ---- HORIZONTAL SCROLLABLE TIMELINE ---- */}
      <div
        ref={scrollContainerRef}
        className="timeline-scroll-container"
        onScroll={handleScroll}
        style={{ touchAction: "pan-y" }}
      >
        <div className="timeline-track">
          {/* Season bands */}
          {Array.from({ length: SEASON_COUNT }, (_, i) => i + 1).map(
            (season) => {
              const seasonEvents = eventsBySeason.get(season) ?? [];
              const colors = SEASON_COLORS[season];

              // Group events by episode
              const episodeGroups = new Map<number, TimelineEvent[]>();
              for (const ev of seasonEvents) {
                const arr = episodeGroups.get(ev.episode) ?? [];
                arr.push(ev);
                episodeGroups.set(ev.episode, arr);
              }

              const episodeCount = EPISODES_PER_SEASON[season] ?? 10;
              const episodes = Array.from(
                { length: episodeCount },
                (_, i) => i + 1,
              );

              return (
                <div
                  key={season}
                  ref={(el) => {
                    if (el) {
                      seasonRefs.current.set(season, el);
                    } else {
                      seasonRefs.current.delete(season);
                    }
                  }}
                  className="timeline-season-band"
                  style={{
                    background: colors.bg,
                    borderColor: colors.accent,
                  }}
                >
                  {/* Season header */}
                  <div
                    className="timeline-season-band__header"
                    style={{ color: colors.accent }}
                  >
                    <span className="timeline-season-band__title">
                      Season {season}
                    </span>
                    <span className="timeline-season-band__count">
                      {seasonEvents.length} events
                    </span>
                  </div>

                  {/* Episode columns */}
                  <div className="timeline-episodes">
                    {episodes.map((ep) => {
                      const epEvents = episodeGroups.get(ep) ?? [];
                      const withinSpoiler = isWithinSpoiler(
                        season,
                        ep,
                        spoiler.maxSeason,
                        clampedMaxEp,
                      );

                      return (
                        <div
                          key={ep}
                          className={`timeline-episode-col ${
                            !withinSpoiler
                              ? "timeline-episode-col--spoilered"
                              : ""
                          }`}
                        >
                          {/* Episode marker */}
                          <div className="timeline-episode-marker">
                            <div className="timeline-episode-marker__dot" />
                            <div className="timeline-episode-marker__label">
                              E{ep}
                            </div>
                          </div>

                          {/* Stacked event cards */}
                          <div className="timeline-episode-cards">
                            {epEvents.map((ev) => {
                              const vis = getEventVisibility(ev);
                              if (!vis.visible && !vis.isSpoilered) return null;

                              return (
                                <EventCard
                                  key={ev.id}
                                  event={ev}
                                  isSelected={selectedEventId === ev.id}
                                  isHighlighted={vis.highlighted}
                                  isFaded={vis.faded}
                                  isSpoilered={vis.isSpoilered}
                                  onClick={() => handleEventClick(ev)}
                                />
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Thread connecting line */}
                  {activeThread && (
                    <div
                      className="timeline-season-band__thread-line"
                      style={{
                        background:
                          NARRATIVE_THREADS.find(
                            (t) => t.key === activeThread,
                          )?.color ?? "#C8A951",
                      }}
                    />
                  )}
                </div>
              );
            },
          )}
        </div>
      </div>

      {/* ---- MINIMAP ---- */}
      <div className="timeline-minimap">
        {Array.from({ length: SEASON_COUNT }, (_, i) => i + 1).map((s) => {
          const count = (eventsBySeason.get(s) ?? []).length;
          const maxCount = Math.max(
            ...Array.from(eventsBySeason.values()).map((arr) => arr.length),
            1,
          );
          const height = Math.max(4, (count / maxCount) * 24);
          const colors = SEASON_COLORS[s];

          return (
            <button
              key={s}
              type="button"
              onClick={() => scrollToSeason(s)}
              className={`timeline-minimap__bar ${
                visibleSeason === s ? "timeline-minimap__bar--active" : ""
              }`}
              title={`Season ${s}: ${count} events`}
            >
              <div
                className="timeline-minimap__fill"
                style={{
                  height,
                  background: colors.accent,
                }}
              />
              <span className="timeline-minimap__label">S{s}</span>
            </button>
          );
        })}
      </div>

      {/* ---- INLINE STYLES ---- */}
      <style>{timelineStyles}</style>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Styles (CSS-in-JS string for scoped timeline styling)
// ---------------------------------------------------------------------------

const timelineStyles = /* css */ `
/* ---- VIEW CONTAINER ---- */
.timeline-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  overflow: hidden;
  background: transparent;
  position: relative;
}

/* ---- LOADING SPINNER ---- */
.timeline-loading-spinner {
  width: 32px;
  height: 32px;
  border: 2px solid rgba(200, 169, 81, 0.2);
  border-top-color: #C8A951;
  border-radius: 50%;
  animation: timeline-spin 0.8s linear infinite;
  margin: 0 auto;
}
@keyframes timeline-spin {
  to { transform: rotate(360deg); }
}

/* ---- TOP CONTROLS ---- */
.timeline-controls {
  flex-shrink: 0;
  padding: 12px 16px 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  background: rgba(17, 17, 22, 0.85);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-bottom: 1px solid rgba(200, 169, 81, 0.1);
  z-index: 10;
}

/* Season tabs */
.timeline-season-tabs {
  display: flex;
  gap: 4px;
}

.timeline-season-tab {
  padding: 4px 12px;
  font-family: 'Cinzel', serif;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.5px;
  color: var(--text-secondary, #A8A5A0);
  background: rgba(34, 34, 44, 0.6);
  border: 1px solid rgba(200, 169, 81, 0.1);
  border-radius: 6px;
  cursor: pointer;
  transition: all 200ms ease;
}
.timeline-season-tab:hover {
  background: rgba(200, 169, 81, 0.1);
  border-color: rgba(200, 169, 81, 0.3);
  color: var(--text-primary, #E8E6E1);
}
.timeline-season-tab--active {
  background: rgba(200, 169, 81, 0.15);
  border-color: var(--tab-accent, #C8A951);
  color: var(--tab-accent, #C8A951);
  box-shadow: 0 0 8px rgba(200, 169, 81, 0.15);
}

/* Search row (search + mobile filter toggle) */
.timeline-search-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

/* Mobile filter toggle button */
.timeline-mobile-filter-toggle {
  display: none; /* hidden on desktop */
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  border-radius: 8px;
  border: 1px solid rgba(200, 169, 81, 0.15);
  background: rgba(34, 34, 44, 0.6);
  color: var(--text-secondary, #A8A5A0);
  cursor: pointer;
  transition: all 200ms;
  position: relative;
}
.timeline-mobile-filter-toggle:hover,
.timeline-mobile-filter-toggle:active {
  background: rgba(200, 169, 81, 0.1);
  color: var(--text-gold, #E8D08C);
  border-color: rgba(200, 169, 81, 0.3);
}
.timeline-mobile-filter-toggle__dot {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--gold-primary, #C8A951);
}

/* Search */
.timeline-search {
  position: relative;
  display: flex;
  align-items: center;
  flex: 1;
}
.timeline-search__icon {
  position: absolute;
  left: 10px;
  font-size: 13px;
  opacity: 0.5;
  pointer-events: none;
}
.timeline-search__input {
  width: 100%;
  padding: 6px 30px 6px 32px;
  font-family: 'Inter', sans-serif;
  font-size: 12px;
  color: var(--text-primary, #E8E6E1);
  background: rgba(34, 34, 44, 0.6);
  border: 1px solid rgba(200, 169, 81, 0.12);
  border-radius: 8px;
  outline: none;
  transition: border-color 200ms, box-shadow 200ms;
}
.timeline-search__input::placeholder {
  color: var(--text-tertiary, #8A8784);
}
.timeline-search__input:focus {
  border-color: rgba(200, 169, 81, 0.4);
  box-shadow: 0 0 0 2px rgba(200, 169, 81, 0.08);
}
.timeline-search__clear {
  position: absolute;
  right: 8px;
  font-size: 11px;
  color: var(--text-tertiary, #8A8784);
  background: none;
  border: none;
  cursor: pointer;
  padding: 2px 4px;
}
.timeline-search__clear:hover {
  color: var(--text-primary, #E8E6E1);
}

/* Filter chips */
.timeline-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.timeline-filter-chip {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  font-family: 'Inter', sans-serif;
  font-size: 11px;
  font-weight: 500;
  color: var(--text-secondary, #A8A5A0);
  background: rgba(34, 34, 44, 0.6);
  border: 1px solid rgba(200, 169, 81, 0.08);
  border-radius: 20px;
  cursor: pointer;
  transition: all 200ms ease;
}
.timeline-filter-chip:hover {
  background: rgba(200, 169, 81, 0.08);
  border-color: var(--chip-color, #C8A951);
}
.timeline-filter-chip--active {
  background: color-mix(in srgb, var(--chip-color, #C8A951) 15%, transparent);
  border-color: var(--chip-color, #C8A951);
  color: var(--chip-color, #C8A951);
  box-shadow: 0 0 6px color-mix(in srgb, var(--chip-color, #C8A951) 20%, transparent);
}
.timeline-filter-chip__icon {
  font-size: 12px;
}

/* Controls row 2 */
.timeline-controls__row2 {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

/* Importance toggle */
.timeline-importance-toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  font-family: 'Inter', sans-serif;
  font-size: 11px;
  font-weight: 500;
  color: var(--text-secondary, #A8A5A0);
  background: rgba(34, 34, 44, 0.6);
  border: 1px solid rgba(200, 169, 81, 0.1);
  border-radius: 6px;
  cursor: pointer;
  transition: all 200ms;
  white-space: nowrap;
}
.timeline-importance-toggle:hover {
  background: rgba(200, 169, 81, 0.08);
}
.timeline-importance-toggle--active {
  border-color: rgba(255, 215, 0, 0.4);
  color: #FFD700;
}
.timeline-importance-toggle__count {
  font-size: 10px;
  padding: 1px 6px;
  background: rgba(200, 169, 81, 0.15);
  border-radius: 10px;
  color: var(--text-gold, #E8D08C);
}

/* Spoiler control */
.timeline-spoiler-control {
  display: flex;
  align-items: center;
  gap: 8px;
}
.timeline-spoiler-control__label {
  font-family: 'Inter', sans-serif;
  font-size: 11px;
  color: var(--text-secondary, #A8A5A0);
  white-space: nowrap;
  display: flex;
  gap: 4px;
}
.timeline-spoiler-control__value {
  color: var(--text-gold, #E8D08C);
  font-weight: 600;
}
.timeline-spoiler-control__slider {
  width: 80px;
  accent-color: #C8A951;
  cursor: pointer;
}

/* Narrative threads */
.timeline-threads {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}
.timeline-threads__label {
  font-family: 'Inter', sans-serif;
  font-size: 10px;
  color: var(--text-tertiary, #8A8784);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-right: 2px;
}

.timeline-thread-chip {
  padding: 2px 8px;
  font-family: 'Inter', sans-serif;
  font-size: 10px;
  color: var(--text-secondary, #A8A5A0);
  background: rgba(34, 34, 44, 0.5);
  border: 1px solid rgba(200, 169, 81, 0.08);
  border-radius: 12px;
  cursor: pointer;
  transition: all 200ms;
  white-space: nowrap;
}
.timeline-thread-chip:hover {
  border-color: var(--thread-color, #C8A951);
  color: var(--thread-color, #C8A951);
}
.timeline-thread-chip--active {
  background: color-mix(in srgb, var(--thread-color, #C8A951) 15%, transparent);
  border-color: var(--thread-color, #C8A951);
  color: var(--thread-color, #C8A951);
  box-shadow: 0 0 8px color-mix(in srgb, var(--thread-color, #C8A951) 20%, transparent);
}

/* ---- SCROLLABLE TIMELINE TRACK ---- */
.timeline-scroll-container {
  flex: 1;
  overflow-x: auto;
  overflow-y: auto;
  scroll-behavior: smooth;
  scrollbar-width: thin;
  scrollbar-color: rgba(200, 169, 81, 0.2) transparent;
}
.timeline-scroll-container::-webkit-scrollbar {
  height: 6px;
  width: 6px;
}
.timeline-scroll-container::-webkit-scrollbar-track {
  background: transparent;
}
.timeline-scroll-container::-webkit-scrollbar-thumb {
  background: rgba(200, 169, 81, 0.2);
  border-radius: 3px;
}
.timeline-scroll-container::-webkit-scrollbar-thumb:hover {
  background: rgba(200, 169, 81, 0.35);
}

.timeline-track {
  display: flex;
  gap: 0;
  padding: 12px 16px 16px;
  min-height: 100%;
}

/* ---- SEASON BAND ---- */
.timeline-season-band {
  flex-shrink: 0;
  min-width: 200px;
  padding: 8px 6px 12px;
  border-left: 2px solid;
  position: relative;
  display: flex;
  flex-direction: column;
}
.timeline-season-band:first-child {
  border-left: none;
}

.timeline-season-band__header {
  display: flex;
  align-items: baseline;
  gap: 8px;
  padding: 0 6px 8px;
  margin-bottom: 4px;
}
.timeline-season-band__title {
  font-family: 'Cinzel', serif;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.5px;
}
.timeline-season-band__count {
  font-family: 'Inter', sans-serif;
  font-size: 10px;
  opacity: 0.5;
}

.timeline-season-band__thread-line {
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 2px;
  opacity: 0.3;
  pointer-events: none;
}

/* ---- EPISODE COLUMNS ---- */
.timeline-episodes {
  display: flex;
  gap: 2px;
  flex: 1;
}

.timeline-episode-col {
  flex-shrink: 0;
  min-width: 140px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.timeline-episode-col--spoilered {
  opacity: 0.25;
  pointer-events: none;
}

/* Episode marker */
.timeline-episode-marker {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
}
.timeline-episode-marker__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgba(200, 169, 81, 0.3);
  flex-shrink: 0;
}
.timeline-episode-marker__label {
  font-family: 'Inter', sans-serif;
  font-size: 9px;
  color: var(--text-tertiary, #8A8784);
  letter-spacing: 0.5px;
}

/* ---- EVENT CARDS ---- */
.timeline-episode-cards {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.timeline-card {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  padding: 6px 8px;
  background: rgba(26, 26, 34, 0.85);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid;
  border-radius: 8px;
  cursor: pointer;
  transition: all 200ms ease;
  text-align: left;
  width: 100%;
  position: relative;
  font-family: 'Inter', sans-serif;
}
.timeline-card:hover {
  background: rgba(34, 34, 44, 0.95);
  transform: translateY(-1px);
  box-shadow:
    0 2px 8px rgba(0, 0, 0, 0.3),
    0 0 0 1px color-mix(in srgb, var(--card-accent, #C8A951) 30%, transparent);
}

.timeline-card--selected {
  border-color: #FFD700 !important;
  box-shadow:
    0 0 12px rgba(255, 215, 0, 0.2),
    0 0 0 1px rgba(255, 215, 0, 0.4);
  background: rgba(255, 215, 0, 0.06);
}

.timeline-card--important {
  border-color: rgba(255, 215, 0, 0.5);
}

.timeline-card--faded {
  opacity: 0.15;
  pointer-events: auto;
}
.timeline-card--faded:hover {
  opacity: 0.5;
}

.timeline-card--highlighted {
  box-shadow: 0 0 10px color-mix(in srgb, var(--card-accent, #C8A951) 30%, transparent);
}

.timeline-card--spoiler {
  cursor: default;
  opacity: 0.4;
}

.timeline-card__icon {
  font-size: 14px;
  flex-shrink: 0;
  line-height: 1;
  margin-top: 1px;
}

.timeline-card__body {
  flex: 1;
  min-width: 0;
  overflow: hidden;
}

.timeline-card__name {
  font-family: 'Cinzel', serif;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-primary, #E8E6E1);
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.timeline-card__meta {
  font-size: 9px;
  color: var(--text-tertiary, #8A8784);
  margin-top: 1px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.timeline-card__importance-dot {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #FFD700;
  box-shadow: 0 0 4px rgba(255, 215, 0, 0.5);
}

/* ---- MINIMAP ---- */
.timeline-minimap {
  flex-shrink: 0;
  display: flex;
  align-items: flex-end;
  gap: 2px;
  padding: 4px 16px 6px;
  background: rgba(17, 17, 22, 0.85);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-top: 1px solid rgba(200, 169, 81, 0.1);
}

.timeline-minimap__bar {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 2px 0;
  background: none;
  border: none;
  cursor: pointer;
  transition: opacity 200ms;
}
.timeline-minimap__bar:hover {
  opacity: 0.8;
}

.timeline-minimap__fill {
  width: 100%;
  max-width: 40px;
  border-radius: 2px;
  transition: height 300ms ease;
  opacity: 0.5;
}
.timeline-minimap__bar--active .timeline-minimap__fill {
  opacity: 1;
  box-shadow: 0 0 6px rgba(200, 169, 81, 0.3);
}

.timeline-minimap__label {
  font-family: 'Inter', sans-serif;
  font-size: 8px;
  color: var(--text-tertiary, #8A8784);
  letter-spacing: 0.5px;
}
.timeline-minimap__bar--active .timeline-minimap__label {
  color: var(--text-gold, #E8D08C);
  font-weight: 600;
}

/* ---- THREADS TOGGLE (visible on mobile only, inline on desktop) ---- */
.timeline-threads-toggle {
  display: none; /* hidden on desktop */
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  font-family: 'Inter', sans-serif;
  font-size: 12px;
  font-weight: 500;
  color: var(--text-secondary, #A8A5A0);
  background: rgba(34, 34, 44, 0.6);
  border: 1px solid rgba(200, 169, 81, 0.1);
  border-radius: 6px;
  cursor: pointer;
  transition: all 200ms;
  white-space: nowrap;
  min-height: 44px;
}
.timeline-threads-toggle__chevron {
  font-size: 10px;
}

/* ---- MOBILE RESPONSIVE ---- */
@media (max-width: 767px) {
  /* Controls: tighter padding */
  .timeline-controls {
    padding: 8px 12px 6px;
    gap: 6px;
  }

  /* Season tabs: horizontal scroll, no wrap */
  .timeline-season-tabs {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    flex-wrap: nowrap;
    flex-shrink: 0;
  }
  .timeline-season-tabs::-webkit-scrollbar { display: none; }
  .timeline-season-tab {
    flex-shrink: 0;
    min-height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  /* Mobile filter toggle: show */
  .timeline-mobile-filter-toggle {
    display: flex;
  }

  /* Filter chips: hidden by default on mobile */
  .timeline-filters {
    display: none;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    flex-wrap: nowrap;
    flex-shrink: 0;
  }
  .timeline-filters--mobile-open {
    display: flex;
  }
  .timeline-filters::-webkit-scrollbar { display: none; }
  .timeline-filter-chip {
    flex-shrink: 0;
    min-height: 44px;
    padding: 6px 12px;
    font-size: 12px;
  }

  /* Controls row 2: hidden by default on mobile, shown with filters */
  .timeline-controls__row2 {
    display: none;
    flex-direction: column;
    align-items: stretch;
    gap: 6px;
  }
  .timeline-controls__row2--mobile-open {
    display: flex;
  }

  /* Importance toggle: larger tap target */
  .timeline-importance-toggle {
    min-height: 44px;
    justify-content: center;
  }

  /* Spoiler control: full width row */
  .timeline-spoiler-control {
    width: 100%;
    justify-content: space-between;
  }
  .timeline-spoiler-control__slider {
    flex: 1;
    min-width: 100px;
    min-height: 44px;
  }

  /* Threads toggle: show on mobile */
  .timeline-threads-toggle {
    display: flex;
  }

  /* Threads: hidden by default on mobile, shown when toggled */
  .timeline-threads {
    display: none;
    flex-wrap: wrap;
  }
  .timeline-threads--open {
    display: flex;
  }
  .timeline-thread-chip {
    min-height: 44px;
    padding: 6px 12px;
    font-size: 11px;
    display: flex;
    align-items: center;
  }

  /* Search: larger */
  .timeline-search__input {
    font-size: 14px;
    padding: 10px 30px 10px 32px;
    min-height: 44px;
  }
  .timeline-search__clear {
    min-width: 44px;
    min-height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 16px;
    right: 0;
  }

  /* Season band: narrower cards */
  .timeline-episode-col {
    min-width: 120px;
  }
  .timeline-season-band__title {
    font-size: 12px;
  }
  .timeline-season-band__count {
    font-size: 9px;
  }

  /* Event cards: slightly more compact */
  .timeline-card {
    padding: 5px 7px;
  }
  .timeline-card__name {
    font-size: 10px;
  }
  .timeline-card__meta {
    font-size: 9px;
  }
  .timeline-card__icon {
    font-size: 12px;
  }

  /* Touch active states */
  .timeline-card:active {
    transform: scale(0.98);
    background: rgba(34, 34, 44, 0.95);
  }
  .timeline-season-tab:active {
    transform: scale(0.95);
  }
  .timeline-filter-chip:active {
    transform: scale(0.95);
  }
  .timeline-thread-chip:active {
    transform: scale(0.95);
  }
}
`;
