import { create } from "zustand";
import type { AtlasStore } from "../lib/atlas";
import { createAtlasStore, augmentMeaningfulCharacters } from "../lib/atlas";
import { loadAtlasData } from "../lib/atlasLoader";
import type { EnrichedDataStore } from "../lib/enrichedData";
import { loadEnrichedData as fetchEnrichedData } from "../lib/enrichedData";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ViewMode = "map" | "graph" | "timeline" | "battles" | "deaths";

export interface SpoilerGate {
  maxSeason: number;
  maxEpisode: number;
}

export interface SearchState {
  query: string;
  results: string[];
}

export interface AppState {
  // Atlas data
  atlas: AtlasStore | null;
  atlasStatus: "idle" | "loading" | "ready" | "error";
  atlasError: Error | null;

  // Enriched data
  enrichedData: EnrichedDataStore | null;
  enrichedStatus: "idle" | "loading" | "ready" | "error";

  // Selected entity state
  selectedCharacterId: string | null;
  selectedHouseId: string | null;
  selectedPlaceId: string | null;
  selectedEventId: string | null;
  selectedBattleId: string | null;

  // Breadcrumb trail for rabbit-hole navigation
  breadcrumbs: Array<{
    type: "character" | "house" | "place" | "event" | "battle";
    id: string;
    label: string;
  }>;

  // View state
  view: ViewMode;

  // Spoiler control (cross-cutting)
  spoiler: SpoilerGate;

  // UI state
  sidebarOpen: boolean;
  commandPaletteOpen: boolean;
  detailPanelOpen: boolean;

  // Search state
  search: SearchState;

  // Map fly-to request (consumed by MapView)
  mapFlyToPlaceId: string | null;
}

export interface AppActions {
  // Data loading
  loadAtlas: () => Promise<void>;
  loadEnrichedData: () => Promise<void>;

  // Entity selection
  selectCharacter: (id: string | null, label?: string) => void;
  selectHouse: (id: string | null, label?: string) => void;
  selectPlace: (id: string | null, label?: string) => void;
  selectEvent: (id: string | null, label?: string) => void;
  selectBattle: (id: string | null, label?: string) => void;
  navigateBreadcrumb: (index: number) => void;
  goBack: () => void;
  clearBreadcrumbs: () => void;

  // View
  setView: (view: ViewMode) => void;

  // Spoiler control
  setSpoiler: (season: number, episode: number) => void;

  // UI toggles
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  toggleCommandPalette: () => void;
  openCommandPalette: () => void;
  closeCommandPalette: () => void;
  toggleDetailPanel: () => void;
  closeDetailPanel: () => void;

  // Map
  flyToPlace: (placeId: string) => void;
  clearFlyTo: () => void;

  // Search
  setSearchQuery: (query: string) => void;
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useAppStore = create<AppState & AppActions>()((set, get) => ({
  // ----- Initial state -----
  atlas: null,
  atlasStatus: "idle",
  atlasError: null,

  enrichedData: null,
  enrichedStatus: "idle",

  selectedCharacterId: null,
  selectedHouseId: null,
  selectedPlaceId: null,
  selectedEventId: null,
  selectedBattleId: null,
  breadcrumbs: [],

  view: "map",

  spoiler: {
    maxSeason: 8,
    maxEpisode: 6, // Season 8 has 6 episodes, not 10
  },

  sidebarOpen: true,
  commandPaletteOpen: false,
  detailPanelOpen: false,

  mapFlyToPlaceId: null,

  search: {
    query: "",
    results: [],
  },

  // ----- Actions -----

  loadAtlas: async () => {
    if (get().atlasStatus === "loading" || get().atlasStatus === "ready") {
      return;
    }

    set({ atlasStatus: "loading", atlasError: null });

    try {
      const data = await loadAtlasData();
      const store = createAtlasStore(data);
      set({ atlas: store, atlasStatus: "ready", atlasError: null });
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      set({ atlasStatus: "error", atlasError: error });
    }
  },

  loadEnrichedData: async () => {
    if (get().enrichedStatus === "loading" || get().enrichedStatus === "ready") {
      return;
    }

    set({ enrichedStatus: "loading" });

    try {
      const data = await fetchEnrichedData();
      // Augment meaningful character set with enriched character IDs
      const { atlas } = get();
      if (atlas) {
        augmentMeaningfulCharacters(atlas, data.characters.keys());
      }
      set({ enrichedData: data, enrichedStatus: "ready" });
    } catch (_err) {
      set({ enrichedStatus: "error" });
    }
  },

  selectCharacter: (id, label) => {
    const prev = get();
    const breadcrumbs = id && label
      ? [...prev.breadcrumbs, { type: "character" as const, id, label }].slice(-8)
      : prev.breadcrumbs;
    set({
      selectedCharacterId: id,
      selectedHouseId: null,
      selectedPlaceId: null,
      selectedEventId: null,
      selectedBattleId: null,
      detailPanelOpen: id !== null,
      breadcrumbs,
    });
  },

  selectHouse: (id, label) => {
    const prev = get();
    const breadcrumbs = id && label
      ? [...prev.breadcrumbs, { type: "house" as const, id, label }].slice(-8)
      : prev.breadcrumbs;
    set({
      selectedCharacterId: null,
      selectedHouseId: id,
      selectedPlaceId: null,
      selectedEventId: null,
      selectedBattleId: null,
      detailPanelOpen: id !== null,
      breadcrumbs,
    });
  },

  selectPlace: (id, label) => {
    const prev = get();
    const breadcrumbs = id && label
      ? [...prev.breadcrumbs, { type: "place" as const, id, label }].slice(-8)
      : prev.breadcrumbs;
    set({
      selectedCharacterId: null,
      selectedHouseId: null,
      selectedPlaceId: id,
      selectedEventId: null,
      selectedBattleId: null,
      detailPanelOpen: id !== null,
      breadcrumbs,
    });
  },

  selectEvent: (id, label) => {
    const prev = get();
    const breadcrumbs = id && label
      ? [...prev.breadcrumbs, { type: "event" as const, id, label }].slice(-8)
      : prev.breadcrumbs;
    set({
      selectedCharacterId: null,
      selectedHouseId: null,
      selectedPlaceId: null,
      selectedEventId: id,
      selectedBattleId: null,
      detailPanelOpen: id !== null,
      breadcrumbs,
    });
  },

  selectBattle: (id, label) => {
    const prev = get();
    const breadcrumbs = id && label
      ? [...prev.breadcrumbs, { type: "battle" as const, id, label }].slice(-8)
      : prev.breadcrumbs;
    set({
      selectedCharacterId: null,
      selectedHouseId: null,
      selectedPlaceId: null,
      selectedEventId: null,
      selectedBattleId: id,
      detailPanelOpen: id !== null,
      breadcrumbs,
    });
  },

  navigateBreadcrumb: (index) => {
    const crumbs = get().breadcrumbs;
    const crumb = crumbs[index];
    if (!crumb) return;
    // Truncate breadcrumbs to this point (inclusive)
    const truncated = crumbs.slice(0, index + 1);
    const base = {
      selectedCharacterId: null,
      selectedHouseId: null,
      selectedPlaceId: null,
      selectedEventId: null,
      selectedBattleId: null,
      breadcrumbs: truncated,
      detailPanelOpen: true,
    };
    if (crumb.type === "character") set({ ...base, selectedCharacterId: crumb.id });
    else if (crumb.type === "house") set({ ...base, selectedHouseId: crumb.id });
    else if (crumb.type === "place") set({ ...base, selectedPlaceId: crumb.id });
    else if (crumb.type === "event") set({ ...base, selectedEventId: crumb.id });
    else if (crumb.type === "battle") set({ ...base, selectedBattleId: crumb.id });
  },

  goBack: () => {
    const crumbs = get().breadcrumbs;
    if (crumbs.length <= 1) {
      // Nothing to go back to — close the panel
      set({
        selectedCharacterId: null,
        selectedHouseId: null,
        selectedPlaceId: null,
        selectedEventId: null,
        selectedBattleId: null,
        detailPanelOpen: false,
        breadcrumbs: [],
      });
      return;
    }
    // Navigate to the second-to-last breadcrumb
    const targetIndex = crumbs.length - 2;
    const crumb = crumbs[targetIndex];
    const truncated = crumbs.slice(0, targetIndex + 1);
    const base = {
      selectedCharacterId: null as string | null,
      selectedHouseId: null as string | null,
      selectedPlaceId: null as string | null,
      selectedEventId: null as string | null,
      selectedBattleId: null as string | null,
      breadcrumbs: truncated,
      detailPanelOpen: true,
    };
    if (crumb.type === "character") set({ ...base, selectedCharacterId: crumb.id });
    else if (crumb.type === "house") set({ ...base, selectedHouseId: crumb.id });
    else if (crumb.type === "place") set({ ...base, selectedPlaceId: crumb.id });
    else if (crumb.type === "event") set({ ...base, selectedEventId: crumb.id });
    else if (crumb.type === "battle") set({ ...base, selectedBattleId: crumb.id });
  },

  clearBreadcrumbs: () => {
    set({ breadcrumbs: [] });
  },

  setView: (view) => {
    set({ view });
  },

  setSpoiler: (season, episode) => {
    const clampedSeason = Math.max(1, Math.min(8, season));
    // Season 7 has 7 episodes, season 8 has 6, all others have 10
    const maxEpForSeason = clampedSeason === 8 ? 6 : clampedSeason === 7 ? 7 : 10;
    set({
      spoiler: {
        maxSeason: clampedSeason,
        maxEpisode: Math.max(1, Math.min(maxEpForSeason, episode)),
      },
    });
  },

  toggleSidebar: () => {
    set((state) => ({ sidebarOpen: !state.sidebarOpen }));
  },

  setSidebarOpen: (open) => {
    set({ sidebarOpen: open });
  },

  toggleCommandPalette: () => {
    set((state) => ({ commandPaletteOpen: !state.commandPaletteOpen }));
  },

  openCommandPalette: () => {
    set({ commandPaletteOpen: true });
  },

  closeCommandPalette: () => {
    set({ commandPaletteOpen: false });
  },

  toggleDetailPanel: () => {
    set((state) => ({ detailPanelOpen: !state.detailPanelOpen }));
  },

  closeDetailPanel: () => {
    set({
      detailPanelOpen: false,
      selectedCharacterId: null,
      selectedHouseId: null,
      selectedPlaceId: null,
      selectedEventId: null,
      selectedBattleId: null,
      breadcrumbs: [],
    });
  },

  flyToPlace: (placeId) => {
    set({ mapFlyToPlaceId: placeId });
  },
  clearFlyTo: () => {
    set({ mapFlyToPlaceId: null });
  },

  setSearchQuery: (query) => {
    set((state) => ({ search: { ...state.search, query } }));
  },
}));
