import { useCallback, useMemo, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useNavigate } from "react-router-dom";
import { useAppStore } from "../stores/atlasStore";
import {
  searchCharacters,
  searchPlaces,
  getPrimaryHouse,
  type AtlasCharacter,
  type AtlasHouse,
  type AtlasPlace,
  type AtlasStore,
  type CharacterFilterMode,
} from "../lib/atlas";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type Tab = "characters" | "houses" | "places";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function filterHouses(atlas: AtlasStore, query: string): AtlasHouse[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return atlas.houses;
  }
  return atlas.houses.filter(
    (house) =>
      house.name.toLowerCase().includes(normalized) ||
      house.region.toLowerCase().includes(normalized),
  );
}

/** Return a simple icon string based on the place name heuristic. */
function getPlaceIcon(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes("ruin") || lower.includes("valyria") || lower.includes("harrenhal")) {
    return "\u{1F3DA}"; // derelict house / ruin
  }
  if (
    lower.includes("castle") ||
    lower.includes("keep") ||
    lower.includes("tower") ||
    lower.includes("holdfast") ||
    lower.includes("fort") ||
    lower.includes("stronghold") ||
    lower.includes("rock") ||
    lower.includes("eyrie") ||
    lower.includes("dragonstone") ||
    lower.includes("winterfell") ||
    lower.includes("highgarden") ||
    lower.includes("storm's end") ||
    lower.includes("sunspear")
  ) {
    return "\u{1F3F0}"; // castle
  }
  if (
    lower.includes("city") ||
    lower.includes("town") ||
    lower.includes("port") ||
    lower.includes("landing") ||
    lower.includes("oldtown") ||
    lower.includes("lannisport") ||
    lower.includes("braavos") ||
    lower.includes("volantis") ||
    lower.includes("pentos") ||
    lower.includes("meereen") ||
    lower.includes("yunkai") ||
    lower.includes("astapor") ||
    lower.includes("qarth")
  ) {
    return "\u{1F3D9}"; // cityscape
  }
  if (lower.includes("wall") || lower.includes("black castle") || lower.includes("night")) {
    return "\u{1F9CA}"; // ice
  }
  if (lower.includes("island") || lower.includes("isle")) {
    return "\u{1F3DD}"; // island
  }
  if (lower.includes("forest") || lower.includes("wood") || lower.includes("grove")) {
    return "\u{1F332}"; // tree
  }
  if (lower.includes("river") || lower.includes("lake") || lower.includes("bay") || lower.includes("sea")) {
    return "\u{1F30A}"; // wave
  }
  if (lower.includes("mountain") || lower.includes("peak") || lower.includes("pass")) {
    return "\u26F0\uFE0F"; // mountain
  }
  return "\u{1F4CD}"; // pin (default)
}

// ---------------------------------------------------------------------------
// Portrait / Thumbnail sub-components
// ---------------------------------------------------------------------------

function CharacterPortrait({
  character,
}: {
  character: AtlasCharacter;
}) {
  const [failed, setFailed] = useState(false);
  const url = character.image?.url;
  const initial = (character.displayName[0] ?? "?").toUpperCase();

  if (!url || failed) {
    return (
      <div className="w-8 h-8 rounded-full bg-[var(--bg-elevated)] flex items-center justify-center text-xs font-semibold text-[var(--text-secondary)] shrink-0">
        {initial}
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={character.displayName}
      className="w-8 h-8 rounded-full object-cover shrink-0"
      onError={() => setFailed(true)}
      loading="lazy"
    />
  );
}

function HouseThumbnail({ house }: { house: AtlasHouse }) {
  const [failed, setFailed] = useState(false);
  const url = house.coatOfArmsImageUrl;
  const initial = house.name.replace(/^House\s+/i, "")[0]?.toUpperCase() ?? "H";

  if (!url || failed) {
    return (
      <div className="w-8 h-8 rounded-full bg-[var(--bg-elevated)] flex items-center justify-center text-xs font-semibold text-[var(--text-secondary)] shrink-0">
        {initial}
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={house.name}
      className="w-8 h-8 rounded-full object-cover shrink-0"
      onError={() => setFailed(true)}
      loading="lazy"
    />
  );
}

function PlaceIcon({ name }: { name: string }) {
  const icon = getPlaceIcon(name);
  return (
    <div className="w-8 h-8 rounded-full bg-[var(--bg-elevated)] flex items-center justify-center text-sm shrink-0">
      {icon}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Character filter counts (memoized)
// ---------------------------------------------------------------------------

function useCharacterFilterCounts(atlas: AtlasStore) {
  return useMemo(() => {
    const all = atlas.characters.length;
    const notable = atlas.meaningfulCharacterIdSet.size;
    const featured = atlas.featuredCharacterIdSet.size;
    return { all, notable, featured };
  }, [atlas]);
}

// ---------------------------------------------------------------------------
// Character list (virtualized)
// ---------------------------------------------------------------------------

function CharacterList({
  atlas,
  query,
  filterMode,
}: {
  atlas: AtlasStore;
  query: string;
  filterMode: CharacterFilterMode;
}) {
  const selectCharacter = useAppStore((s) => s.selectCharacter);
  const selectedCharacterId = useAppStore((s) => s.selectedCharacterId);

  const characters = useMemo(
    () => searchCharacters(atlas, query, filterMode),
    [atlas, query, filterMode],
  );

  const parentRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: characters.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 48,
    overscan: 15,
  });

  const handleClick = useCallback(
    (id: string) => {
      selectCharacter(id);
    },
    [selectCharacter],
  );

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Count badge */}
      <div className="px-3 py-1.5 text-[11px] text-[var(--text-tertiary)] tabular-nums">
        {characters.length.toLocaleString()} character{characters.length !== 1 ? "s" : ""}
      </div>

      {/* Virtual list */}
      <div
        ref={parentRef}
        className="flex-1 overflow-y-auto sidebar-scroll"
      >
        <div
          style={{
            height: `${virtualizer.getTotalSize()}px`,
            width: "100%",
            position: "relative",
          }}
        >
          {virtualizer.getVirtualItems().map((virtualRow) => {
            const character = characters[virtualRow.index];
            const isSelected = character.id === selectedCharacterId;
            const house = getPrimaryHouse(atlas, character);

            return (
              <button
                key={character.id}
                type="button"
                onClick={() => handleClick(character.id)}
                className={`absolute left-0 w-full flex items-center gap-2.5 px-3 py-2 text-left transition-colors ${
                  isSelected
                    ? "bg-[var(--bg-highlight)] border-l-2 border-[var(--accent-primary)]"
                    : "border-l-2 border-transparent hover:bg-[var(--bg-highlight)]"
                }`}
                style={{
                  height: `${virtualRow.size}px`,
                  transform: `translateY(${virtualRow.start}px)`,
                }}
              >
                <CharacterPortrait character={character} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm text-[var(--text-primary)] truncate leading-tight">
                    {character.displayName}
                  </div>
                  {house && (
                    <div className="text-[11px] text-[var(--text-tertiary)] truncate leading-tight mt-0.5">
                      {house.name}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// House list (virtualized)
// ---------------------------------------------------------------------------

function HouseList({
  atlas,
  query,
}: {
  atlas: AtlasStore;
  query: string;
}) {
  const selectHouse = useAppStore((s) => s.selectHouse);
  const selectedHouseId = useAppStore((s) => s.selectedHouseId);

  const houses = useMemo(() => filterHouses(atlas, query), [atlas, query]);

  const parentRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: houses.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 48,
    overscan: 15,
  });

  const handleClick = useCallback(
    (id: string) => {
      selectHouse(id);
    },
    [selectHouse],
  );

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Count badge */}
      <div className="px-3 py-1.5 text-[11px] text-[var(--text-tertiary)] tabular-nums">
        {houses.length.toLocaleString()} house{houses.length !== 1 ? "s" : ""}
      </div>

      {/* Virtual list */}
      <div
        ref={parentRef}
        className="flex-1 overflow-y-auto sidebar-scroll"
      >
        <div
          style={{
            height: `${virtualizer.getTotalSize()}px`,
            width: "100%",
            position: "relative",
          }}
        >
          {virtualizer.getVirtualItems().map((virtualRow) => {
            const house = houses[virtualRow.index];
            const isSelected = house.id === selectedHouseId;

            return (
              <button
                key={house.id}
                type="button"
                onClick={() => handleClick(house.id)}
                className={`absolute left-0 w-full flex items-center gap-2.5 px-3 py-2 text-left transition-colors ${
                  isSelected
                    ? "bg-[var(--bg-highlight)] border-l-2 border-[var(--accent-primary)]"
                    : "border-l-2 border-transparent hover:bg-[var(--bg-highlight)]"
                }`}
                style={{
                  height: `${virtualRow.size}px`,
                  transform: `translateY(${virtualRow.start}px)`,
                }}
              >
                <HouseThumbnail house={house} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm text-[var(--text-primary)] truncate leading-tight">
                    {house.name}
                  </div>
                  {house.region && (
                    <div className="text-[11px] text-[var(--text-tertiary)] truncate leading-tight mt-0.5">
                      {house.region}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Place list (virtualized)
// ---------------------------------------------------------------------------

function PlaceList({
  atlas,
  query,
}: {
  atlas: AtlasStore;
  query: string;
}) {
  const selectPlace = useAppStore((s) => s.selectPlace);
  const selectedPlaceId = useAppStore((s) => s.selectedPlaceId);
  const setView = useAppStore((s) => s.setView);
  const navigate = useNavigate();

  const places = useMemo(() => searchPlaces(atlas, query), [atlas, query]);

  const parentRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: places.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 48,
    overscan: 15,
  });

  const handleClick = useCallback(
    (place: AtlasPlace) => {
      selectPlace(place.id, place.name);
      setView("map");
      navigate("/map");
    },
    [selectPlace, setView, navigate],
  );

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Count badge */}
      <div className="px-3 py-1.5 text-[11px] text-[var(--text-tertiary)] tabular-nums">
        {places.length.toLocaleString()} place{places.length !== 1 ? "s" : ""}
      </div>

      {/* Virtual list */}
      <div
        ref={parentRef}
        className="flex-1 overflow-y-auto sidebar-scroll"
      >
        <div
          style={{
            height: `${virtualizer.getTotalSize()}px`,
            width: "100%",
            position: "relative",
          }}
        >
          {virtualizer.getVirtualItems().map((virtualRow) => {
            const place = places[virtualRow.index];
            const isSelected = place.id === selectedPlaceId;

            return (
              <button
                key={place.id}
                type="button"
                onClick={() => handleClick(place)}
                className={`absolute left-0 w-full flex items-center gap-2.5 px-3 py-2 text-left transition-colors ${
                  isSelected
                    ? "bg-[var(--bg-highlight)] border-l-2 border-[var(--accent-primary)]"
                    : "border-l-2 border-transparent hover:bg-[var(--bg-highlight)]"
                }`}
                style={{
                  height: `${virtualRow.size}px`,
                  transform: `translateY(${virtualRow.start}px)`,
                }}
              >
                <PlaceIcon name={place.name} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm text-[var(--text-primary)] truncate leading-tight">
                    {place.name}
                  </div>
                  {place.houseName && (
                    <div className="text-[11px] text-[var(--text-tertiary)] truncate leading-tight mt-0.5">
                      {place.houseName}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Character filter dropdown
// ---------------------------------------------------------------------------

const FILTER_OPTIONS: { value: CharacterFilterMode; label: string }[] = [
  { value: "notable", label: "Notable" },
  { value: "featured", label: "Featured" },
  { value: "all", label: "All" },
];

function CharacterFilterBar({
  filterMode,
  onFilterChange,
  counts,
}: {
  filterMode: CharacterFilterMode;
  onFilterChange: (mode: CharacterFilterMode) => void;
  counts: { all: number; notable: number; featured: number };
}) {
  return (
    <div className="px-3 pt-2 flex items-center gap-1.5">
      {FILTER_OPTIONS.map((opt) => {
        const isActive = filterMode === opt.value;
        const count = counts[opt.value];
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onFilterChange(opt.value)}
            className={`px-2 py-0.5 rounded-full text-[11px] font-medium transition-colors ${
              isActive
                ? "bg-[var(--accent-primary)] text-[var(--bg-base)]"
                : "bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {opt.label}
            <span className={`ml-1 tabular-nums ${isActive ? "opacity-80" : "opacity-60"}`}>
              {count.toLocaleString()}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export default function SidebarDirectory() {
  const atlas = useAppStore((s) => s.atlas);
  const searchQuery = useAppStore((s) => s.search.query);
  const setSearchQuery = useAppStore((s) => s.setSearchQuery);

  const [activeTab, setActiveTab] = useState<Tab>("characters");
  const [filterMode, setFilterMode] = useState<CharacterFilterMode>("notable");

  if (!atlas) {
    return (
      <div className="p-4">
        <p className="text-xs text-[var(--text-tertiary)] animate-pulse">
          Loading atlas data...
        </p>
      </div>
    );
  }

  return (
    <SidebarDirectoryInner
      atlas={atlas}
      searchQuery={searchQuery}
      setSearchQuery={setSearchQuery}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      filterMode={filterMode}
      setFilterMode={setFilterMode}
    />
  );
}

/** Inner component that renders only when atlas is loaded. */
function SidebarDirectoryInner({
  atlas,
  searchQuery,
  setSearchQuery,
  activeTab,
  setActiveTab,
  filterMode,
  setFilterMode,
}: {
  atlas: AtlasStore;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
  filterMode: CharacterFilterMode;
  setFilterMode: (mode: CharacterFilterMode) => void;
}) {
  const filterCounts = useCharacterFilterCounts(atlas);

  const placeholderText =
    activeTab === "characters"
      ? "Search characters..."
      : activeTab === "houses"
        ? "Search houses..."
        : "Search places...";

  const tabs: { key: Tab; label: string }[] = [
    { key: "characters", label: "Characters" },
    { key: "houses", label: "Houses" },
    { key: "places", label: "Places" },
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Search input */}
      <div className="p-3 pb-2">
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={placeholderText}
          className="w-full px-3 py-1.5 text-sm rounded border border-[var(--border-subtle)] bg-[var(--bg-base)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
        />
      </div>

      {/* Tab bar */}
      <div className="flex border-b border-[var(--border-subtle)]">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`flex-1 py-2 text-xs font-semibold uppercase tracking-wider transition-colors ${
              activeTab === tab.key
                ? "text-[var(--accent-primary)] border-b-2 border-[var(--accent-primary)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] border-b-2 border-transparent"
            }`}
            style={{ fontFamily: "Inter, sans-serif" }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Character filter bar (characters tab only) */}
      {activeTab === "characters" && (
        <CharacterFilterBar
          filterMode={filterMode}
          onFilterChange={setFilterMode}
          counts={filterCounts}
        />
      )}

      {/* List content */}
      {activeTab === "characters" ? (
        <CharacterList
          atlas={atlas}
          query={searchQuery}
          filterMode={filterMode}
        />
      ) : activeTab === "houses" ? (
        <HouseList atlas={atlas} query={searchQuery} />
      ) : (
        <PlaceList atlas={atlas} query={searchQuery} />
      )}

      {/* Scrollbar styling */}
      <style>{`
        .sidebar-scroll::-webkit-scrollbar {
          width: 4px;
        }
        .sidebar-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        .sidebar-scroll::-webkit-scrollbar-thumb {
          background: var(--accent-primary);
          border-radius: 2px;
          opacity: 0.5;
        }
        .sidebar-scroll::-webkit-scrollbar-thumb:hover {
          opacity: 1;
        }
        .sidebar-scroll {
          scrollbar-width: thin;
          scrollbar-color: var(--accent-primary) transparent;
        }
      `}</style>
    </div>
  );
}
