import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Command } from "cmdk";
import Fuse, { type IFuseOptions } from "fuse.js";
import { useNavigate } from "react-router-dom";
import { useAppStore } from "../stores/atlasStore";
import type { AtlasCharacter, AtlasHouse, AtlasPlace } from "../lib/atlas";

// ---------------------------------------------------------------------------
// Fuse.js configuration
// ---------------------------------------------------------------------------

const CHARACTER_FUSE_OPTIONS: IFuseOptions<AtlasCharacter> = {
  keys: ["displayName", "aliases", "culture"],
  threshold: 0.3,
};

const HOUSE_FUSE_OPTIONS: IFuseOptions<AtlasHouse> = {
  keys: ["name", "words", "region"],
  threshold: 0.3,
};

const PLACE_FUSE_OPTIONS: IFuseOptions<AtlasPlace> = {
  keys: ["name"],
  threshold: 0.3,
};

const MAX_RESULTS_PER_CATEGORY = 5;

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function CommandPalette() {
  const open = useAppStore((s) => s.commandPaletteOpen);
  const closeCommandPalette = useAppStore((s) => s.closeCommandPalette);
  const atlas = useAppStore((s) => s.atlas);
  const atlasStatus = useAppStore((s) => s.atlasStatus);
  const selectCharacter = useAppStore((s) => s.selectCharacter);
  const selectHouse = useAppStore((s) => s.selectHouse);
  const selectPlace = useAppStore((s) => s.selectPlace);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  // Build Fuse indices when atlas data is ready
  const characterFuse = useMemo(() => {
    if (!atlas) return null;
    return new Fuse(atlas.characters, CHARACTER_FUSE_OPTIONS);
  }, [atlas]);

  const houseFuse = useMemo(() => {
    if (!atlas) return null;
    return new Fuse(atlas.houses, HOUSE_FUSE_OPTIONS);
  }, [atlas]);

  const placeFuse = useMemo(() => {
    if (!atlas) return null;
    return new Fuse(atlas.maps.places, PLACE_FUSE_OPTIONS);
  }, [atlas]);

  // Focus input when dialog opens
  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeCommandPalette();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, closeCommandPalette]);

  // Focus trap: keep Tab cycling within the dialog
  const handleFocusTrap = useCallback(
    (e: KeyboardEvent) => {
      if (e.key !== "Tab" || !dialogRef.current) return;

      const focusableEls = dialogRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (focusableEls.length === 0) return;

      const first = focusableEls[0];
      const last = focusableEls[focusableEls.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    },
    [],
  );

  useEffect(() => {
    if (!open) return;
    window.addEventListener("keydown", handleFocusTrap);
    return () => window.removeEventListener("keydown", handleFocusTrap);
  }, [open, handleFocusTrap]);

  // Custom filter: we handle filtering ourselves with Fuse.js, so disable
  // cmdk's built-in filter
  const filter = useMemo(() => {
    return () => 1;
  }, []);

  // Search state — we manage it ourselves for Fuse integration
  const [search, setSearch] = useState("");

  // Clear search when dialog closes
  useEffect(() => {
    if (!open) setSearch("");
  }, [open]);

  // Compute search results
  const results = useMemo(() => {
    if (!atlas || !characterFuse || !houseFuse || !placeFuse) {
      return { characters: [], houses: [], places: [] };
    }

    const query = search.trim();

    if (!query) {
      return {
        characters: atlas.characters
          .filter((c) => atlas.featuredCharacterIdSet.has(c.id))
          .slice(0, MAX_RESULTS_PER_CATEGORY),
        houses: atlas.houses
          .filter((h) => atlas.featuredHouseIdSet.has(h.id))
          .slice(0, MAX_RESULTS_PER_CATEGORY),
        places: atlas.maps.places.slice(0, MAX_RESULTS_PER_CATEGORY),
      };
    }

    return {
      characters: characterFuse
        .search(query, { limit: MAX_RESULTS_PER_CATEGORY })
        .map((r) => r.item),
      houses: houseFuse
        .search(query, { limit: MAX_RESULTS_PER_CATEGORY })
        .map((r) => r.item),
      places: placeFuse
        .search(query, { limit: MAX_RESULTS_PER_CATEGORY })
        .map((r) => r.item),
    };
  }, [search, atlas, characterFuse, houseFuse, placeFuse]);

  const hasResults =
    results.characters.length > 0 ||
    results.houses.length > 0 ||
    results.places.length > 0;

  // Handlers
  function closePalette() {
    closeCommandPalette();
  }

  function handleSelectCharacter(id: string) {
    selectCharacter(id);
    closePalette();
    navigate("/map");
  }

  function handleSelectHouse(id: string) {
    selectHouse(id);
    closePalette();
    navigate("/graph");
  }

  function handleSelectPlace(id: string) {
    selectPlace(id);
    closePalette();
    navigate("/map");
  }

  function getCharacterSubtitle(character: AtlasCharacter): string {
    if (!atlas) return "";
    const house = character.allegianceHouseIds[0]
      ? atlas.housesById.get(character.allegianceHouseIds[0])
      : null;
    return house?.name ?? character.culture ?? "";
  }

  if (!open) return null;

  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-[100] flex items-start justify-center pt-4 md:pt-[15vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={closePalette}
        aria-hidden="true"
      />

      {/* Dialog */}
      <Command
        filter={filter}
        className="relative w-full mx-3 md:mx-0 max-w-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg shadow-2xl overflow-hidden"
        label="Command palette"
      >
        {/* Input */}
        <div className="flex items-center border-b border-[var(--border-subtle)] px-4">
          <svg
            className="shrink-0 w-4 h-4 text-[var(--text-tertiary)] mr-3"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <Command.Input
            ref={inputRef}
            value={search}
            onValueChange={setSearch}
            placeholder="Search characters, houses, places..."
            className="w-full py-3 bg-transparent text-[var(--text-primary)] text-base md:text-sm placeholder:text-[var(--text-tertiary)] placeholder:font-[Cinzel] focus:outline-none"
          />
          <kbd className="hidden md:inline shrink-0 ml-2 text-[10px] text-[var(--text-tertiary)] border border-[var(--border-subtle)] rounded px-1.5 py-0.5">
            ESC
          </kbd>
        </div>

        {/* Results list */}
        <Command.List className="max-h-[60vh] md:max-h-80 overflow-y-auto p-2">
          {atlasStatus === "loading" && (
            <div className="px-4 py-8 text-center text-sm text-[var(--text-tertiary)] animate-pulse">
              Loading atlas data...
            </div>
          )}

          {atlasStatus === "ready" && !hasResults && search.trim() !== "" && (
            <Command.Empty className="px-4 py-8 text-center text-sm text-[var(--text-tertiary)]">
              No results found
            </Command.Empty>
          )}

          {/* Characters */}
          {results.characters.length > 0 && (
            <Command.Group
              heading={
                <span className="text-[10px] font-semibold uppercase tracking-widest text-[var(--text-tertiary)] font-[Inter]">
                  Characters
                </span>
              }
            >
              {results.characters.map((character) => (
                <Command.Item
                  key={character.id}
                  value={`character-${character.id}`}
                  onSelect={() => handleSelectCharacter(character.id)}
                  className="flex items-center gap-3 px-4 py-3 md:py-2 rounded cursor-pointer text-[var(--text-primary)] hover:bg-[var(--bg-highlight)] aria-selected:bg-[var(--bg-highlight)] aria-selected:border-l-2 aria-selected:border-[var(--accent-primary)] transition-colors"
                >
                  {character.image?.url ? (
                    <img
                      src={character.image.url}
                      alt=""
                      className="w-8 h-8 rounded object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded bg-[var(--bg-surface)] shrink-0 flex items-center justify-center text-[var(--text-tertiary)] text-xs font-semibold">
                      {character.displayName[0]}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium truncate">
                      {character.displayName}
                    </div>
                    <div className="text-xs text-[var(--text-tertiary)] truncate">
                      {getCharacterSubtitle(character)}
                    </div>
                  </div>
                </Command.Item>
              ))}
            </Command.Group>
          )}

          {/* Houses */}
          {results.houses.length > 0 && (
            <Command.Group
              heading={
                <span className="text-[10px] font-semibold uppercase tracking-widest text-[var(--text-tertiary)] font-[Inter]">
                  Houses
                </span>
              }
            >
              {results.houses.map((house) => (
                <Command.Item
                  key={house.id}
                  value={`house-${house.id}`}
                  onSelect={() => handleSelectHouse(house.id)}
                  className="flex items-center gap-3 px-4 py-3 md:py-2 rounded cursor-pointer text-[var(--text-primary)] hover:bg-[var(--bg-highlight)] aria-selected:bg-[var(--bg-highlight)] aria-selected:border-l-2 aria-selected:border-[var(--accent-primary)] transition-colors"
                >
                  {house.coatOfArmsImageUrl ? (
                    <img
                      src={house.coatOfArmsImageUrl}
                      alt=""
                      className="w-8 h-8 rounded object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded bg-[var(--bg-surface)] shrink-0 flex items-center justify-center text-[var(--text-tertiary)] text-xs font-semibold">
                      {house.name[0]}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium truncate">
                      {house.name}
                    </div>
                    <div className="text-xs text-[var(--text-tertiary)] truncate">
                      {house.words ?? house.region}
                    </div>
                  </div>
                </Command.Item>
              ))}
            </Command.Group>
          )}

          {/* Places */}
          {results.places.length > 0 && (
            <Command.Group
              heading={
                <span className="text-[10px] font-semibold uppercase tracking-widest text-[var(--text-tertiary)] font-[Inter]">
                  Places
                </span>
              }
            >
              {results.places.map((place) => (
                <Command.Item
                  key={place.id}
                  value={`place-${place.id}`}
                  onSelect={() => handleSelectPlace(place.id)}
                  className="flex items-center gap-3 px-4 py-3 md:py-2 rounded cursor-pointer text-[var(--text-primary)] hover:bg-[var(--bg-highlight)] aria-selected:bg-[var(--bg-highlight)] aria-selected:border-l-2 aria-selected:border-[var(--accent-primary)] transition-colors"
                >
                  <div className="w-8 h-8 rounded bg-[var(--bg-surface)] shrink-0 flex items-center justify-center">
                    <svg
                      className="w-4 h-4 text-[var(--text-tertiary)]"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium truncate">
                      {place.name}
                    </div>
                    <div className="text-xs text-[var(--text-tertiary)] truncate">
                      {place.title}
                    </div>
                  </div>
                </Command.Item>
              ))}
            </Command.Group>
          )}
        </Command.List>
      </Command>
    </div>
  );
}

