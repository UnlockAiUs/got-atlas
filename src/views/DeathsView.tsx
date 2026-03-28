import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useAppStore } from "../stores/atlasStore";
import type {
  AtlasCharacter,
  AtlasShowEpisodeReference,
  AtlasStore,
} from "../lib/atlas";
import { getPrimaryHouse, getShowEpisode } from "../lib/atlas";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type SortKey = "name" | "house" | "season";
type SortDir = "asc" | "desc";

interface DeathEntry {
  character: AtlasCharacter;
  houseName: string | null;
  houseId: string | null;
  deathText: string;
  seasonNum: number | null;
  episodeNum: number | null;
  episodeTitle: string | null;
  lastEpisode: AtlasShowEpisodeReference | null;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const MAJOR_HOUSES: { id: string; label: string }[] = [
  { id: "house:362", label: "Stark" },
  { id: "house:229", label: "Lannister" },
  { id: "house:378", label: "Targaryen" },
  { id: "house:17", label: "Baratheon" },
  { id: "house:398", label: "Tyrell" },
  { id: "house:169", label: "Greyjoy" },
  { id: "house:285", label: "Martell" },
  { id: "house:143", label: "Frey" },
  { id: "house:7", label: "Arryn" },
  { id: "house:395", label: "Tully" },
  { id: "house:34", label: "Bolton" },
  { id: "house:72", label: "Clegane" },
];

const SEASONS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

const ROW_HEIGHT = 64;
const ROW_HEIGHT_MOBILE = 96;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Extract season/episode of death from the show profile or tvSeries strings.
 *
 *  Priority order:
 *  1. `lastEpisodeId` on `showProfile` — directly references the last episode
 *     the character appeared in. For dead characters this IS the death episode.
 *  2. Last entry in `showProfile.timeline` — same data via the timeline array.
 *  3. `tvSeries` strings — a coarse fallback that only gives season number.
 */
function resolveDeathSeason(
  character: AtlasCharacter,
  atlas: AtlasStore,
): { seasonNum: number | null; episodeNum: number | null; lastEpisode: AtlasShowEpisodeReference | null; episodeTitle: string | null } {
  // Prefer lastEpisodeId — directly set on the showProfile and most reliable
  if (character.showProfile?.lastEpisodeId) {
    const ep = getShowEpisode(atlas, character.showProfile.lastEpisodeId);
    if (ep) {
      return {
        seasonNum: ep.seasonNum,
        episodeNum: ep.tvEpisodeNum,
        lastEpisode: ep,
        episodeTitle: ep.title,
      };
    }
  }

  // Fall back to the last timeline entry
  const timeline = character.showProfile?.timeline;
  if (timeline && timeline.length > 0) {
    const last = timeline[timeline.length - 1];
    const ep = getShowEpisode(atlas, last.episodeId);
    return {
      seasonNum: last.seasonNum,
      episodeNum: last.tvEpisodeNum,
      lastEpisode: ep,
      episodeTitle: last.episodeTitle,
    };
  }

  // Coarse fallback: tvSeries array gives "Season N" strings
  if (character.tvSeries.length > 0) {
    const last = character.tvSeries[character.tvSeries.length - 1];
    const match = last.match(/Season\s+(\d+)/i);
    if (match) {
      return {
        seasonNum: parseInt(match[1], 10),
        episodeNum: null,
        lastEpisode: null,
        episodeTitle: null,
      };
    }
  }

  return { seasonNum: null, episodeNum: null, lastEpisode: null, episodeTitle: null };
}

function buildDeathEntries(atlas: AtlasStore): DeathEntry[] {
  return atlas.characters
    .filter((c) => c.death !== null)
    .map((character) => {
      const primaryHouse = getPrimaryHouse(atlas, character);
      const { seasonNum, episodeNum, lastEpisode, episodeTitle } = resolveDeathSeason(character, atlas);

      return {
        character,
        houseName: primaryHouse?.name ?? null,
        houseId: primaryHouse?.id ?? null,
        deathText: character.death ?? "",
        seasonNum,
        episodeNum,
        episodeTitle,
        lastEpisode,
      };
    });
}

function shortHouseName(fullName: string | null): string {
  if (!fullName) return "None";
  // "House Stark of Winterfell" -> "Stark"
  const match = fullName.match(/^House\s+(\S+)/);
  return match ? match[1] : fullName;
}

/** Check if a death entry is within spoiler gate. */
function isWithinSpoilerGate(
  entry: DeathEntry,
  maxSeason: number,
  maxEpisode: number,
): boolean {
  // If no season info, treat as book-only — always show
  if (entry.seasonNum === null) return true;
  if (entry.seasonNum < maxSeason) return true;
  if (entry.seasonNum === maxSeason) {
    if (entry.episodeNum === null) return true; // season known but episode unknown — include
    return entry.episodeNum <= maxEpisode;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function StatCard({ label, value, accent }: { label: string; value: string | number; accent?: boolean }) {
  return (
    <div
      style={{
        background: "var(--bg-surface)",
        border: "1px solid var(--border-subtle)",
        borderRadius: 10,
        padding: "8px 14px",
        minWidth: 0,
        flex: "1 1 0",
        textAlign: "center",
      }}
    >
      <div
        style={{
          fontFamily: "'Cinzel', serif",
          fontSize: "var(--text-lg)",
          fontWeight: 700,
          color: accent ? "var(--blood-bright)" : "var(--gold-primary)",
          lineHeight: 1.2,
        }}
      >
        {value}
      </div>
      <div
        style={{
          fontSize: 10,
          color: "var(--text-tertiary)",
          marginTop: 2,
          textTransform: "uppercase",
          letterSpacing: "0.05em",
        }}
      >
        {label}
      </div>
    </div>
  );
}

function SeasonMiniBar({ counts, maxCount }: { counts: number[]; maxCount: number }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-end",
        gap: 3,
        height: 32,
        padding: "0 4px",
      }}
    >
      {counts.map((count, i) => {
        const height = maxCount > 0 ? Math.max(2, (count / maxCount) * 28) : 2;
        return (
          <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 1 }}>
            <div
              style={{
                width: 14,
                height,
                borderRadius: 2,
                background:
                  count === maxCount && count > 0
                    ? "var(--blood-flame)"
                    : "var(--blood-mid)",
                transition: "height 300ms ease",
              }}
              title={`Season ${i + 1}: ${count} deaths`}
            />
            <span style={{ fontSize: 9, color: "var(--text-disabled)" }}>{i + 1}</span>
          </div>
        );
      })}
    </div>
  );
}

function FilterChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "6px 12px",
        borderRadius: 16,
        fontSize: "var(--text-xs)",
        fontWeight: 600,
        cursor: "pointer",
        transition: "all 150ms ease",
        border: active ? "1px solid var(--gold-bright)" : "1px solid var(--steel-mid)",
        background: active ? "var(--gold-primary)" : "transparent",
        color: active ? "var(--bg-abyss)" : "var(--steel-bright)",
        minHeight: 44,
        flexShrink: 0,
        whiteSpace: "nowrap",
      }}
    >
      {label}
    </button>
  );
}

function PortraitCircle({ character }: { character: AtlasCharacter }) {
  const url = character.image.url;
  const initials = character.displayName
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("");

  if (url) {
    return (
      <img
        src={url}
        alt={character.displayName}
        style={{
          width: 36,
          height: 36,
          borderRadius: "50%",
          objectFit: "cover",
          border: "2px solid var(--blood-dark)",
          flexShrink: 0,
        }}
        loading="lazy"
      />
    );
  }

  return (
    <div
      style={{
        width: 36,
        height: 36,
        borderRadius: "50%",
        background: "var(--bg-overlay)",
        border: "2px solid var(--blood-dark)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 12,
        fontWeight: 600,
        color: "var(--text-tertiary)",
        flexShrink: 0,
      }}
    >
      {initials}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function DeathsView() {
  const atlas = useAppStore((s) => s.atlas);
  const status = useAppStore((s) => s.atlasStatus);
  const spoiler = useAppStore((s) => s.spoiler);
  const selectCharacter = useAppStore((s) => s.selectCharacter);

  // Local filter/sort state
  const [search, setSearch] = useState("");
  const [houseFilter, setHouseFilter] = useState<string | null>(null);
  const [seasonFilter, setSeasonFilter] = useState<number | null>(null);
  const [genderFilter, setGenderFilter] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [isMobile, setIsMobile] = useState(false);

  const scrollParentRef = useRef<HTMLDivElement>(null);

  // Detect mobile viewport
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    setIsMobile(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  // Build all death entries once
  const allDeaths = useMemo(() => {
    if (!atlas) return [];
    return buildDeathEntries(atlas);
  }, [atlas]);

  // Compute statistics
  const stats = useMemo(() => {
    const gated = allDeaths.filter((d) =>
      isWithinSpoilerGate(d, spoiler.maxSeason, spoiler.maxEpisode),
    );

    const total = gated.length;
    // Scope survival rate to show characters only for a meaningful statistic.
    // Using all 2500+ characters (mostly book-only) makes the rate misleading.
    const showChars = atlas?.characters.filter((c) => c.showProfile !== null).length ?? 0;
    const showDeaths = gated.filter((d) => d.character.showProfile !== null).length;
    const survivalRate = showChars > 0 ? (((showChars - showDeaths) / showChars) * 100).toFixed(1) : "0";

    // Deaths by season
    const bySeason = [0, 0, 0, 0, 0, 0, 0, 0]; // index 0 = season 1
    gated.forEach((d) => {
      if (d.seasonNum !== null && d.seasonNum >= 1 && d.seasonNum <= 8) {
        bySeason[d.seasonNum - 1]++;
      }
    });
    const maxSeasonDeaths = Math.max(...bySeason, 1);

    // Deadliest episode
    const epCounts = new Map<string, { count: number; title: string; season: number; episode: number }>();
    gated.forEach((d) => {
      if (d.lastEpisode) {
        const existing = epCounts.get(d.lastEpisode.id);
        if (existing) {
          existing.count++;
        } else {
          epCounts.set(d.lastEpisode.id, {
            count: 1,
            title: d.lastEpisode.title,
            season: d.lastEpisode.seasonNum,
            episode: d.lastEpisode.tvEpisodeNum,
          });
        }
      }
    });

    let deadliestEp = { title: "N/A", label: "", count: 0 };
    for (const ep of epCounts.values()) {
      if (ep.count > deadliestEp.count) {
        deadliestEp = {
          title: ep.title,
          label: `S${ep.season}E${ep.episode}`,
          count: ep.count,
        };
      }
    }

    return { total, survivalRate, bySeason, maxSeasonDeaths, deadliestEp };
  }, [allDeaths, atlas, spoiler]);

  // Filtered + sorted list
  const filteredDeaths = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    let list = allDeaths.filter((d) =>
      isWithinSpoilerGate(d, spoiler.maxSeason, spoiler.maxEpisode),
    );

    if (normalizedSearch) {
      list = list.filter(
        (d) =>
          d.character.displayName.toLowerCase().includes(normalizedSearch) ||
          (d.houseName && d.houseName.toLowerCase().includes(normalizedSearch)) ||
          d.deathText.toLowerCase().includes(normalizedSearch),
      );
    }

    if (houseFilter) {
      list = list.filter((d) =>
        d.character.allegianceHouseIds.includes(houseFilter),
      );
    }

    if (seasonFilter !== null) {
      list = list.filter((d) => d.seasonNum === seasonFilter);
    }

    if (genderFilter) {
      list = list.filter((d) => d.character.gender === genderFilter);
    }

    // Sort
    list = [...list].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case "name":
          cmp = a.character.displayName.localeCompare(b.character.displayName);
          break;
        case "house":
          cmp = (a.houseName ?? "").localeCompare(b.houseName ?? "");
          break;
        case "season":
          cmp = (a.seasonNum ?? 99) - (b.seasonNum ?? 99);
          break;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    return list;
  }, [allDeaths, spoiler, search, houseFilter, seasonFilter, genderFilter, sortKey, sortDir]);

  // Virtualizer
  const rowHeight = isMobile ? ROW_HEIGHT_MOBILE : ROW_HEIGHT;
  const virtualizer = useVirtualizer({
    count: filteredDeaths.length,
    getScrollElement: () => scrollParentRef.current,
    estimateSize: () => rowHeight,
    overscan: 15,
  });

  const handleSort = useCallback(
    (key: SortKey) => {
      if (sortKey === key) {
        setSortDir((d) => (d === "asc" ? "desc" : "asc"));
      } else {
        setSortKey(key);
        setSortDir("asc");
      }
    },
    [sortKey],
  );

  const handleRowClick = useCallback(
    (characterId: string) => {
      selectCharacter(characterId);
    },
    [selectCharacter],
  );

  // Loading state
  if (status !== "ready" || !atlas) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%" }}>
        <p style={{ color: "var(--text-secondary)" }}>Loading atlas...</p>
      </div>
    );
  }

  const sortIndicator = (key: SortKey) => {
    if (sortKey !== key) return "";
    return sortDir === "asc" ? " \u25B2" : " \u25BC";
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        overflow: "hidden",
        background: "var(--bg-base)",
      }}
    >
      {/* ================================================================
          Hero Section
          ================================================================ */}
      <header
        style={{
          padding: isMobile ? "14px 16px 10px" : "32px 32px 20px",
          background: "linear-gradient(180deg, rgba(139,0,0,0.15) 0%, transparent 100%)",
          borderBottom: "1px solid var(--border-subtle)",
          flexShrink: 0,
        }}
      >
        <h1
          className="heading-gold"
          style={{
            fontSize: isMobile ? "var(--text-lg)" : "var(--text-3xl)",
            margin: 0,
            lineHeight: 1.1,
          }}
        >
          Valar Morghulis
        </h1>
        <p
          style={{
            fontFamily: "'Cormorant Garamond', 'Georgia', serif",
            fontStyle: "italic",
            fontSize: isMobile ? "var(--text-sm)" : "var(--text-lg)",
            color: "var(--text-secondary)",
            margin: "4px 0 0",
          }}
        >
          All Men Must Die
        </p>
      </header>

      {/* ================================================================
          Death Statistics Bar
          ================================================================ */}
      <section
        style={{
          display: "flex",
          alignItems: isMobile ? "stretch" : "center",
          gap: isMobile ? 8 : 16,
          padding: isMobile ? "8px 16px" : "16px 32px",
          borderBottom: "1px solid var(--border-subtle)",
          flexShrink: 0,
          overflowX: "auto",
          flexWrap: isMobile ? "nowrap" : "nowrap",
          WebkitOverflowScrolling: "touch" as React.CSSProperties["WebkitOverflowScrolling"],
        }}
      >
        <StatCard label="Named Deaths" value={stats.total} accent />
        <StatCard label="Survival Rate" value={`${stats.survivalRate}%`} />
        {!isMobile && (
          <div
            style={{
              background: "var(--bg-surface)",
              border: "1px solid var(--border-subtle)",
              borderRadius: 10,
              padding: "8px 16px",
              textAlign: "center",
            }}
          >
            <div
              style={{
                fontSize: "var(--text-xs)",
                color: "var(--text-tertiary)",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                marginBottom: 4,
              }}
            >
              Deaths by Season
            </div>
            <SeasonMiniBar counts={stats.bySeason} maxCount={stats.maxSeasonDeaths} />
          </div>
        )}
        {!isMobile && (
          <div
            style={{
              background: "var(--bg-surface)",
              border: "1px solid var(--border-subtle)",
              borderRadius: 10,
              padding: "12px 20px",
              minWidth: 160,
              textAlign: "center",
            }}
          >
            <div
              style={{
                fontFamily: "'Cinzel', serif",
                fontSize: "var(--text-sm)",
                fontWeight: 700,
                color: "var(--blood-flame)",
                lineHeight: 1.3,
              }}
            >
              {stats.deadliestEp.title}
            </div>
            <div
              style={{
                fontSize: "var(--text-xs)",
                color: "var(--text-tertiary)",
                marginTop: 2,
              }}
            >
              {stats.deadliestEp.label ? `${stats.deadliestEp.label} \u2014 ${stats.deadliestEp.count} deaths` : "Deadliest Episode"}
            </div>
          </div>
        )}
      </section>

      {/* ================================================================
          Filter Bar
          ================================================================ */}
      <section
        style={{
          padding: isMobile ? "8px 16px" : "12px 32px",
          borderBottom: "1px solid var(--border-subtle)",
          display: "flex",
          flexDirection: "column",
          gap: isMobile ? 6 : 10,
          flexShrink: 0,
        }}
      >
        {/* Search */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <input
            type="text"
            placeholder="Search the fallen..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              flex: 1,
              maxWidth: isMobile ? undefined : 320,
              padding: isMobile ? "10px 14px" : "6px 14px",
              borderRadius: 8,
              border: "1px solid var(--steel-dark)",
              background: "var(--bg-surface)",
              color: "var(--text-primary)",
              fontSize: isMobile ? "14px" : "var(--text-sm)",
              outline: "none",
              minHeight: 44,
            }}
          />
          <span style={{ fontSize: "var(--text-xs)", color: "var(--text-tertiary)", whiteSpace: "nowrap" }}>
            {filteredDeaths.length} result{filteredDeaths.length !== 1 ? "s" : ""}
          </span>
        </div>

        {/* House chips — horizontal scroll on mobile */}
        <div style={{
          display: "flex",
          flexWrap: isMobile ? "nowrap" : "wrap",
          gap: 6,
          alignItems: "center",
          overflowX: isMobile ? "auto" : undefined,
          WebkitOverflowScrolling: "touch" as React.CSSProperties["WebkitOverflowScrolling"],
          scrollbarWidth: "none" as const,
          msOverflowStyle: "none" as React.CSSProperties["msOverflowStyle"],
        }}>
          <span style={{ fontSize: "var(--text-xs)", color: "var(--text-tertiary)", marginRight: 4, flexShrink: 0 }}>
            House:
          </span>
          <FilterChip
            label="All"
            active={houseFilter === null}
            onClick={() => setHouseFilter(null)}
          />
          {MAJOR_HOUSES.map((h) => (
            <FilterChip
              key={h.id}
              label={h.label}
              active={houseFilter === h.id}
              onClick={() => setHouseFilter(houseFilter === h.id ? null : h.id)}
            />
          ))}
        </div>

        {/* Season + Gender chips — horizontal scroll on mobile */}
        <div style={{
          display: "flex",
          flexWrap: isMobile ? "nowrap" : "wrap",
          gap: 6,
          alignItems: "center",
          overflowX: isMobile ? "auto" : undefined,
          WebkitOverflowScrolling: "touch" as React.CSSProperties["WebkitOverflowScrolling"],
          scrollbarWidth: "none" as const,
          msOverflowStyle: "none" as React.CSSProperties["msOverflowStyle"],
        }}>
          <span style={{ fontSize: "var(--text-xs)", color: "var(--text-tertiary)", marginRight: 4, flexShrink: 0 }}>
            Season:
          </span>
          <FilterChip
            label="All"
            active={seasonFilter === null}
            onClick={() => setSeasonFilter(null)}
          />
          {SEASONS.map((s) => (
            <FilterChip
              key={s}
              label={`S${s}`}
              active={seasonFilter === s}
              onClick={() => setSeasonFilter(seasonFilter === s ? null : s)}
            />
          ))}

          <span
            style={{
              width: 1,
              height: 20,
              background: "var(--steel-dark)",
              margin: "0 8px",
              flexShrink: 0,
            }}
          />

          <span style={{ fontSize: "var(--text-xs)", color: "var(--text-tertiary)", marginRight: 4, flexShrink: 0 }}>
            Gender:
          </span>
          <FilterChip
            label="All"
            active={genderFilter === null}
            onClick={() => setGenderFilter(null)}
          />
          {["Male", "Female"].map((g) => (
            <FilterChip
              key={g}
              label={g}
              active={genderFilter === g}
              onClick={() => setGenderFilter(genderFilter === g ? null : g)}
            />
          ))}
        </div>
      </section>

      {/* ================================================================
          Column Headers (sortable) — hidden on mobile (cards are self-describing)
          ================================================================ */}
      <div
        style={{
          display: isMobile ? "none" : "grid",
          gridTemplateColumns: "48px 1fr 180px 1fr 120px",
          gap: 8,
          padding: "8px 32px",
          borderBottom: "1px solid var(--border-medium)",
          background: "var(--bg-elevated)",
          flexShrink: 0,
          userSelect: "none",
        }}
      >
        {/* Portrait spacer */}
        <div />
        <button
          type="button"
          onClick={() => handleSort("name")}
          style={{
            background: "none",
            border: "none",
            color: "var(--gold-primary)",
            fontSize: "var(--text-xs)",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
            cursor: "pointer",
            textAlign: "left",
            padding: 0,
          }}
        >
          Name{sortIndicator("name")}
        </button>
        <button
          type="button"
          onClick={() => handleSort("house")}
          style={{
            background: "none",
            border: "none",
            color: "var(--gold-primary)",
            fontSize: "var(--text-xs)",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
            cursor: "pointer",
            textAlign: "left",
            padding: 0,
          }}
        >
          House{sortIndicator("house")}
        </button>
        <div
          style={{
            color: "var(--gold-primary)",
            fontSize: "var(--text-xs)",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}
        >
          Cause / Manner
        </div>
        <button
          type="button"
          onClick={() => handleSort("season")}
          style={{
            background: "none",
            border: "none",
            color: "var(--gold-primary)",
            fontSize: "var(--text-xs)",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
            cursor: "pointer",
            textAlign: "left",
            padding: 0,
          }}
        >
          Season{sortIndicator("season")}
        </button>
      </div>

      {/* ================================================================
          Virtualized Death List
          ================================================================ */}
      <div
        ref={scrollParentRef}
        style={{
          flex: 1,
          overflow: "auto",
        }}
      >
        <div
          style={{
            height: virtualizer.getTotalSize(),
            width: "100%",
            position: "relative",
          }}
        >
          {virtualizer.getVirtualItems().map((virtualRow) => {
            const entry = filteredDeaths[virtualRow.index];
            const isEven = virtualRow.index % 2 === 0;

            if (isMobile) {
              // --- MOBILE CARD LAYOUT ---
              return (
                <div
                  key={entry.character.id}
                  data-index={virtualRow.index}
                  ref={virtualizer.measureElement}
                  onClick={() => handleRowClick(entry.character.id)}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: ROW_HEIGHT_MOBILE,
                    transform: `translateY(${virtualRow.start}px)`,
                    display: "flex",
                    flexDirection: "column",
                    gap: 4,
                    padding: "8px 16px",
                    cursor: "pointer",
                    background: isEven ? "var(--bg-surface)" : "var(--bg-elevated)",
                    borderLeft: "3px solid var(--blood-primary)",
                    transition: "background 120ms ease",
                  }}
                >
                  {/* Row 1: Portrait + Name + House badge */}
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <PortraitCircle character={entry.character} />
                    <div style={{ flex: 1, minWidth: 0, overflow: "hidden" }}>
                      <div style={{
                        color: "var(--text-primary)",
                        fontSize: 14,
                        fontWeight: 600,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}>
                        {entry.character.displayName}
                      </div>
                    </div>
                    {entry.houseName ? (
                      <span style={{
                        display: "inline-block",
                        padding: "2px 8px",
                        borderRadius: 12,
                        fontSize: 11,
                        fontWeight: 600,
                        background: "rgba(200,169,81,0.12)",
                        color: "var(--gold-light)",
                        border: "1px solid var(--border-subtle)",
                        whiteSpace: "nowrap",
                        flexShrink: 0,
                      }}>
                        {shortHouseName(entry.houseName)}
                      </span>
                    ) : null}
                    {entry.seasonNum !== null ? (
                      <span style={{
                        fontSize: 11,
                        color: "var(--blood-bright)",
                        fontWeight: 600,
                        flexShrink: 0,
                      }}>
                        S{entry.seasonNum}{entry.episodeNum !== null ? `E${entry.episodeNum}` : ""}
                      </span>
                    ) : (
                      <span style={{ fontSize: 11, color: "var(--text-disabled)", flexShrink: 0 }}>
                        Book
                      </span>
                    )}
                  </div>
                  {/* Row 2: Cause of death */}
                  <div style={{
                    fontSize: 12,
                    color: "var(--text-secondary)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    paddingLeft: 46,
                  }}>
                    {entry.deathText || "\u2014"}
                  </div>
                </div>
              );
            }

            // --- DESKTOP TABLE ROW ---
            return (
              <div
                key={entry.character.id}
                data-index={virtualRow.index}
                ref={virtualizer.measureElement}
                onClick={() => handleRowClick(entry.character.id)}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: ROW_HEIGHT,
                  transform: `translateY(${virtualRow.start}px)`,
                  display: "grid",
                  gridTemplateColumns: "48px 1fr 180px 1fr 120px",
                  gap: 8,
                  alignItems: "center",
                  padding: "0 32px",
                  cursor: "pointer",
                  background: isEven ? "var(--bg-surface)" : "var(--bg-elevated)",
                  borderLeft: "3px solid var(--blood-primary)",
                  transition: "background 120ms ease",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "rgba(139,0,0,0.15)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = isEven
                    ? "var(--bg-surface)"
                    : "var(--bg-elevated)";
                }}
              >
                {/* Portrait */}
                <PortraitCircle character={entry.character} />

                {/* Name */}
                <div style={{ overflow: "hidden" }}>
                  <div
                    style={{
                      color: "var(--text-primary)",
                      fontSize: "var(--text-sm)",
                      fontWeight: 600,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {entry.character.displayName}
                  </div>
                  <div
                    style={{
                      fontSize: "var(--text-xs)",
                      color: "var(--text-disabled)",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {entry.character.gender}
                    {entry.character.culture ? ` \u00B7 ${entry.character.culture}` : ""}
                  </div>
                </div>

                {/* House badge */}
                <div>
                  {entry.houseName ? (
                    <span
                      style={{
                        display: "inline-block",
                        padding: "2px 10px",
                        borderRadius: 12,
                        fontSize: "var(--text-xs)",
                        fontWeight: 600,
                        background: "rgba(200,169,81,0.12)",
                        color: "var(--gold-light)",
                        border: "1px solid var(--border-subtle)",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        maxWidth: 170,
                      }}
                    >
                      {shortHouseName(entry.houseName)}
                    </span>
                  ) : (
                    <span style={{ fontSize: "var(--text-xs)", color: "var(--text-disabled)" }}>
                      &mdash;
                    </span>
                  )}
                </div>

                {/* Death cause */}
                <div
                  style={{
                    fontSize: "var(--text-xs)",
                    color: "var(--text-secondary)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                  title={entry.deathText}
                >
                  {entry.deathText || "\u2014"}
                </div>

                {/* Season / Episode */}
                <div>
                  {entry.seasonNum !== null ? (
                    <span
                      style={{
                        fontSize: "var(--text-xs)",
                        color: "var(--blood-bright)",
                        fontWeight: 600,
                      }}
                    >
                      S{entry.seasonNum}
                      {entry.episodeNum !== null ? `E${entry.episodeNum}` : ""}
                    </span>
                  ) : (
                    <span style={{ fontSize: "var(--text-xs)", color: "var(--text-disabled)" }}>
                      Book only
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
