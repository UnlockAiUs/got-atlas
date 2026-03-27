import { useEffect, useRef, useCallback, useState, useMemo } from "react";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useAppStore } from "../stores/atlasStore";
import {
  describeRange,
  getCharacter,
  getCharacterAccent,
  getPathSegments,
  getPlace,
  getPrimaryHouse,
  type AtlasStore,
  type AtlasPathPoint,
  type AtlasPathSegment,
  type AtlasShowEpisodeReference,
  type AtlasPlace,
} from "../lib/atlas";

// ---------------------------------------------------------------------------
// Try to import enriched data layer (may not exist yet)
// ---------------------------------------------------------------------------



// Enriched data integration point (loaded via store)

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const ZOOM_THRESHOLD_MAJOR = 2; // Zoom <= 2: only major cities
const ZOOM_THRESHOLD_MEDIUM = 3; // Zoom 3: show all locations
// Zoom >= 4: detailed view with everything

/** Known major location IDs — the ~15 most recognizable places */
const MAJOR_PLACE_NAMES = new Set([
  "winterfell",
  "king's landing",
  "the wall",
  "castle black",
  "braavos",
  "meereen",
  "dragonstone",
  "oldtown",
  "highgarden",
  "casterly rock",
  "storm's end",
  "the eyrie",
  "riverrun",
  "pyke",
  "sunspear",
  "dorne",
  "pentos",
  "volantis",
  "qarth",
  "vaes dothrak",
  "astapor",
  "yunkai",
]);

function isMajorPlace(place: AtlasPlace): boolean {
  const nameLower = place.name.toLowerCase();
  if (MAJOR_PLACE_NAMES.has(nameLower)) return true;
  // Also include places with "king" or well-known titles
  for (const major of MAJOR_PLACE_NAMES) {
    if (nameLower.includes(major) || major.includes(nameLower)) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Tile URL generation (Quartermaester)
// ---------------------------------------------------------------------------

function tileToQuad(x: number, y: number, zoom: number): string {
  let scale = 2 ** zoom;
  let tileX = x;
  let tileY = y;
  let code = "t";

  for (let index = 0; index < zoom; index += 1) {
    scale /= 2;
    if (tileY < scale) {
      if (tileX < scale) {
        code += "q";
      } else {
        code += "r";
        tileX -= scale;
      }
    } else if (tileX < scale) {
      code += "t";
      tileY -= scale;
    } else {
      code += "s";
      tileX -= scale;
      tileY -= scale;
    }
  }

  return code;
}

function createQuartermaesterLayer(mode: "labels" | "plain"): L.TileLayer {
  const folder = mode === "labels" ? "fsm" : "nat";
  const layer = L.tileLayer("", {
    attribution:
      'Map tiles from Quartermaester / serMountainGoat fan project. For local research use; review rights before public deployment.',
    maxZoom: 5,
    minZoom: 2,
    noWrap: false,
  });

  layer.getTileUrl = (coords: L.Coords) => {
    const size = 2 ** coords.z;
    // Normalize x for horizontal wrapping (modular arithmetic)
    const x = ((coords.x % size) + size) % size;
    const y = coords.y;
    // Clamp y — tiles outside the vertical range don't exist
    if (y < 0 || y >= size) return "";
    return `https://quartermaester.info/${folder}/${tileToQuad(x, y, coords.z)}.jpg`;
  };
  return layer;
}

// ---------------------------------------------------------------------------
// Point resolution
// ---------------------------------------------------------------------------

function resolvePoint(atlas: AtlasStore, point: AtlasPathPoint) {
  if (point.kind === "coord") {
    return { label: `${point.lat.toFixed(2)}, ${point.lng.toFixed(2)}`, lat: point.lat, lng: point.lng };
  }

  const place = getPlace(atlas, point.placeId);
  return place ? { label: place.name, lat: place.lat, lng: place.lng } : null;
}

// ---------------------------------------------------------------------------
// Spoiler filtering
// ---------------------------------------------------------------------------

function buildEpisodeIndexToShowEpisode(atlas: AtlasStore): Map<number, AtlasShowEpisodeReference> {
  const lookup = new Map<number, AtlasShowEpisodeReference>();
  for (const showEp of atlas.references.showEpisodes) {
    lookup.set(showEp.index, showEp);
  }
  return lookup;
}

function isSegmentWithinSpoilerGate(
  episodeLookup: Map<number, AtlasShowEpisodeReference>,
  segment: AtlasPathSegment,
  maxSeason: number,
  maxEpisode: number,
): boolean {
  if (!segment.episodes) return true;

  const startEpisode = episodeLookup.get(segment.episodes[0]);
  if (!startEpisode) return true;

  const sNum = startEpisode.seasonNum;
  const eNum = startEpisode.tvEpisodeNum;
  if (sNum > maxSeason) return false;
  if (sNum === maxSeason && eNum > maxEpisode) return false;

  return true;
}

function isWithinSpoilerGate(
  season: number | undefined,
  episode: number | undefined,
  maxSeason: number,
  maxEpisode: number,
): boolean {
  if (season == null) return true;
  if (season > maxSeason) return false;
  if (season === maxSeason && (episode ?? 1) > maxEpisode) return false;
  return true;
}

// ---------------------------------------------------------------------------
// Episode description helper
// ---------------------------------------------------------------------------

function describeEpisodeRange(atlas: AtlasStore, segment: AtlasPathSegment): string {
  if (!segment.episodes) return "";
  const label = describeRange(atlas, segment.episodes, "episodes");
  return label ?? "";
}

// ---------------------------------------------------------------------------
// Custom SVG marker icons by location type
// ---------------------------------------------------------------------------

function inferLocationType(place: AtlasPlace): "castle" | "city" | "ruin" | "landmark" | "town" {
  const name = place.name.toLowerCase();
  const title = (place.title ?? "").toLowerCase();
  const combined = `${name} ${title}`;

  if (combined.includes("ruin") || combined.includes("ruined") || combined.includes("destroyed") || combined.includes("harrenhal")) {
    return "ruin";
  }
  if (combined.includes("castle") || combined.includes("keep") || combined.includes("hold") ||
      combined.includes("stronghold") || combined.includes("seat of") || combined.includes("rock") ||
      combined.includes("eyrie") || combined.includes("winterfell") || combined.includes("dragonstone") ||
      combined.includes("storm's end") || combined.includes("riverrun") || combined.includes("pyke") ||
      combined.includes("highgarden") || combined.includes("sunspear")) {
    return "castle";
  }
  if (combined.includes("city") || combined.includes("king's landing") || combined.includes("braavos") ||
      combined.includes("meereen") || combined.includes("volantis") || combined.includes("pentos") ||
      combined.includes("oldtown") || combined.includes("lannisport") || combined.includes("white harbor") ||
      combined.includes("qarth") || combined.includes("astapor") || combined.includes("yunkai")) {
    return "city";
  }
  if (combined.includes("town") || combined.includes("village") || combined.includes("inn") ||
      combined.includes("market") || combined.includes("crossroads")) {
    return "town";
  }
  return "landmark";
}

/** SVG path data for each marker type */
const MARKER_SVG: Record<string, { svg: string; viewBox: string }> = {
  castle: {
    viewBox: "0 0 24 24",
    svg: `<path d="M3 21V11l2-2V5h2v2h2V5h2v2h2V5h2v2h2V5h2v4l2 2v10H3z" fill="currentColor" opacity="0.9"/>
          <path d="M7 21v-4h4v4" fill="var(--bg-abyss)" opacity="0.5"/>
          <path d="M5 9h14" stroke="currentColor" stroke-width="0.5" opacity="0.3"/>`,
  },
  city: {
    viewBox: "0 0 24 24",
    svg: `<polygon points="12,2 15,8 12,6 9,8" fill="currentColor" opacity="0.9"/>
          <circle cx="12" cy="12" r="5" fill="currentColor" opacity="0.7"/>
          <circle cx="12" cy="12" r="3" fill="currentColor" opacity="0.9"/>`,
  },
  ruin: {
    viewBox: "0 0 24 24",
    svg: `<path d="M6 20L8 8l2 3 2-7 2 5 2-2 2 13" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.7"/>
          <circle cx="12" cy="16" r="2" fill="currentColor" opacity="0.4"/>`,
  },
  town: {
    viewBox: "0 0 24 24",
    svg: `<rect x="8" y="10" width="8" height="10" rx="1" fill="currentColor" opacity="0.7"/>
          <polygon points="12,5 17,10 7,10" fill="currentColor" opacity="0.85"/>`,
  },
  landmark: {
    viewBox: "0 0 24 24",
    svg: `<circle cx="12" cy="12" r="4" fill="currentColor" opacity="0.8"/>
          <circle cx="12" cy="12" r="6" fill="none" stroke="currentColor" stroke-width="1" opacity="0.4"/>`,
  },
  battle: {
    viewBox: "0 0 24 24",
    svg: `<line x1="4" y1="4" x2="20" y2="20" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
          <line x1="20" y1="4" x2="4" y2="20" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
          <circle cx="12" cy="12" r="4" fill="currentColor" opacity="0.3"/>`,
  },
};

function createPlaceIcon(
  place: AtlasPlace,
  isSelected: boolean,
  zoomLevel: number,
): L.DivIcon {
  const locType = inferLocationType(place);
  const major = isMajorPlace(place);
  const markerDef = MARKER_SVG[locType] ?? MARKER_SVG.landmark;

  // Size scales with zoom and importance
  let baseSize: number;
  if (major) {
    baseSize = zoomLevel <= ZOOM_THRESHOLD_MAJOR ? 28 : zoomLevel <= ZOOM_THRESHOLD_MEDIUM ? 24 : 20;
  } else {
    baseSize = zoomLevel <= ZOOM_THRESHOLD_MEDIUM ? 16 : 18;
  }
  const size = isSelected ? baseSize + 6 : baseSize;

  const color = isSelected ? "var(--gold-glow)" : major ? "var(--gold-light)" : "var(--gold-primary)";
  const glowColor = isSelected
    ? "rgba(255,215,0,0.5)"
    : major
      ? "rgba(200,169,81,0.25)"
      : "rgba(200,169,81,0.12)";
  const glowSize = isSelected ? 12 : major ? 6 : 3;

  // For major cities at low zoom, add a pulsing glow (CSS class)
  const pulseClass = major && !isSelected ? "got-marker-pulse" : "";
  const selectedClass = isSelected ? "got-marker-selected" : "";

  // Show label for major places at any zoom, for others only at medium+
  const showLabel = major || zoomLevel >= ZOOM_THRESHOLD_MEDIUM;
  const labelHtml = showLabel
    ? `<div class="got-marker-label" style="
        font-size: ${major ? 10 : 8}px;
        font-weight: ${major ? 600 : 400};
        opacity: ${major ? 0.95 : 0.75};
        letter-spacing: ${major ? "0.05em" : "0.02em"};
        font-family: 'Cinzel', serif;
      ">${place.name}</div>`
    : "";

  return L.divIcon({
    className: `got-place-marker ${pulseClass} ${selectedClass}`,
    html: `<div class="got-marker-wrapper" style="color: ${color}; filter: drop-shadow(0 0 ${glowSize}px ${glowColor});">
      <svg width="${size}" height="${size}" viewBox="${markerDef.viewBox}" xmlns="http://www.w3.org/2000/svg">
        ${markerDef.svg}
      </svg>
    </div>${labelHtml}`,
    iconSize: [size, size + (showLabel ? 16 : 0)],
    iconAnchor: [size / 2, size / 2],
  });
}

/**
 * Create a small, dim marker icon for places WITHOUT meaningful content.
 * These are purely geographic reference points — visible but not interactive.
 */
function createEmptyPlaceIcon(
  place: AtlasPlace,
  zoomLevel: number,
): L.DivIcon {
  // Small dot, steel/grey colored, low opacity
  const size = zoomLevel >= 4 ? 8 : 6;
  const showLabel = zoomLevel >= 4;
  const labelHtml = showLabel
    ? `<div class="got-marker-label" style="
        font-size: 7px;
        font-weight: 400;
        opacity: 0.4;
        letter-spacing: 0.02em;
        font-family: 'Cinzel', serif;
        color: var(--text-tertiary);
      ">${place.name}</div>`
    : "";

  return L.divIcon({
    className: "got-place-marker got-empty-place-marker",
    html: `<div class="got-marker-wrapper" style="
      color: var(--steel-secondary, #6b7280);
      opacity: 0.35;
      cursor: default;
    ">
      <svg width="${size}" height="${size}" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <circle cx="12" cy="12" r="8" fill="currentColor"/>
      </svg>
    </div>${labelHtml}`,
    iconSize: [size, size + (showLabel ? 12 : 0)],
    iconAnchor: [size / 2, size / 2],
  });
}

// ---------------------------------------------------------------------------
// Battle marker icon
// ---------------------------------------------------------------------------

function createBattleIcon(victorColor: string | undefined, isHovered: boolean): L.DivIcon {
  const color = victorColor ?? "#E05A4A";
  const size = isHovered ? 28 : 22;
  const glow = isHovered ? 14 : 8;
  const markerDef = MARKER_SVG.battle;

  return L.divIcon({
    className: "got-place-marker got-battle-marker",
    html: `<div class="got-marker-wrapper" style="
      color: ${color};
      filter: drop-shadow(0 0 ${glow}px ${color});
    ">
      <svg width="${size}" height="${size}" viewBox="${markerDef.viewBox}" xmlns="http://www.w3.org/2000/svg">
        ${markerDef.svg}
      </svg>
    </div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

// ---------------------------------------------------------------------------
// Animated polyline
// ---------------------------------------------------------------------------

function animatePolyline(polyline: L.Polyline): () => void {
  const element = (polyline as unknown as { _path?: SVGPathElement })._path;
  if (!element) return () => {};

  element.style.strokeDasharray = "12 8";
  let offset = 0;
  let rafId = 0;

  function step() {
    offset -= 0.5;
    element!.style.strokeDashoffset = String(offset);
    rafId = requestAnimationFrame(step);
  }

  rafId = requestAnimationFrame(step);
  return () => {
    cancelAnimationFrame(rafId);
  };
}

// ---------------------------------------------------------------------------
// Known battle data (hardcoded fallback until enrichedData.ts provides it)
// These are the most iconic battles with approximate map coordinates.
// ---------------------------------------------------------------------------

interface MapBattle {
  id: string;
  name: string;
  lat: number;
  lng: number;
  season: number;
  episode: number;
  victor: string;
  victorHouseColor: string;
  description: string;
}

const KNOWN_BATTLES: MapBattle[] = [
  { id: "b-blackwater", name: "Battle of the Blackwater", lat: -28.3, lng: 17.8, season: 2, episode: 9, victor: "Lannister-Tyrell", victorHouseColor: "#EAB64D", description: "Stannis Baratheon's assault on King's Landing repelled by wildfire and Tyrell reinforcements." },
  { id: "b-wall", name: "Battle of Castle Black", lat: 62.5, lng: -3.5, season: 4, episode: 9, victor: "Night's Watch", victorHouseColor: "#2C2C2C", description: "Mance Rayder's wildling army attacks Castle Black from both sides of the Wall." },
  { id: "b-hardhome", name: "Massacre at Hardhome", lat: 68.0, lng: 18.0, season: 5, episode: 8, victor: "White Walkers", victorHouseColor: "#88C0D0", description: "The Night King's army overwhelms the wildling settlement and raises the dead." },
  { id: "b-bastards", name: "Battle of the Bastards", lat: 54.2, lng: -1.5, season: 6, episode: 9, victor: "Stark", victorHouseColor: "#81A1C1", description: "Jon Snow and Sansa Stark retake Winterfell from Ramsay Bolton." },
  { id: "b-meereen", name: "Battle of Meereen", lat: -25.0, lng: 78.5, season: 6, episode: 9, victor: "Targaryen", victorHouseColor: "#E05A4A", description: "Daenerys and her dragons destroy the slavers' fleet besieging Meereen." },
  { id: "b-goldroad", name: "Battle of the Goldroad", lat: -23.0, lng: 7.0, season: 7, episode: 4, victor: "Targaryen", victorHouseColor: "#E05A4A", description: "Daenerys and Drogon ambush the Lannister army returning from Highgarden." },
  { id: "b-longnight", name: "The Long Night", lat: 54.2, lng: -1.5, season: 8, episode: 3, victor: "Living", victorHouseColor: "#81A1C1", description: "The battle for the dawn at Winterfell against the Night King's army." },
  { id: "b-kingslanding", name: "Battle of King's Landing", lat: -28.3, lng: 17.8, season: 8, episode: 5, victor: "Targaryen", victorHouseColor: "#E05A4A", description: "Daenerys destroys King's Landing with dragonfire." },
  { id: "b-whispering", name: "Battle of the Whispering Wood", lat: 25.0, lng: -3.0, season: 1, episode: 9, victor: "Stark", victorHouseColor: "#81A1C1", description: "Robb Stark captures Jaime Lannister in a surprise attack." },
  { id: "b-oxcross", name: "Battle of Oxcross", lat: -10.0, lng: -12.0, season: 2, episode: 4, victor: "Stark", victorHouseColor: "#81A1C1", description: "Robb Stark defeats a Lannister army in the Westerlands." },
];

// ---------------------------------------------------------------------------
// Season episode counts for timeline scrubber
// ---------------------------------------------------------------------------

const SEASON_EPISODE_COUNTS = [10, 10, 10, 10, 10, 10, 7, 6];
const TOTAL_EPISODES = SEASON_EPISODE_COUNTS.reduce((a, b) => a + b, 0);

function spoilerToEpisodeIndex(season: number, episode: number): number {
  let index = 0;
  for (let s = 0; s < season - 1; s++) {
    index += SEASON_EPISODE_COUNTS[s] ?? 0;
  }
  return index + episode;
}

function episodeIndexToSpoiler(index: number): { season: number; episode: number } {
  let remaining = Math.max(1, Math.min(TOTAL_EPISODES, index));
  for (let s = 0; s < SEASON_EPISODE_COUNTS.length; s++) {
    const count = SEASON_EPISODE_COUNTS[s];
    if (remaining <= count) {
      return { season: s + 1, episode: remaining };
    }
    remaining -= count;
  }
  return { season: 8, episode: 6 };
}

// ---------------------------------------------------------------------------
// MapView component
// ---------------------------------------------------------------------------

export default function MapView() {
  const atlas = useAppStore((s) => s.atlas);
  const atlasStatus = useAppStore((s) => s.atlasStatus);
  const selectedCharacterId = useAppStore((s) => s.selectedCharacterId);
  const selectedPlaceId = useAppStore((s) => s.selectedPlaceId);
  const spoiler = useAppStore((s) => s.spoiler);
  const selectPlace = useAppStore((s) => s.selectPlace);
  const selectCharacter = useAppStore((s) => s.selectCharacter);
  const setSpoiler = useAppStore((s) => s.setSpoiler);
  const sidebarOpen = useAppStore((s) => s.sidebarOpen);
  const enrichedData = useAppStore((s) => s.enrichedData);
  const loadEnrichedData = useAppStore((s) => s.loadEnrichedData);
  const mapFlyToPlaceId = useAppStore((s) => s.mapFlyToPlaceId);
  const clearFlyTo = useAppStore((s) => s.clearFlyTo);

  // Ensure enriched data is loaded (for content detection)
  useEffect(() => {
    loadEnrichedData();
  }, [loadEnrichedData]);

  // Build a set of place IDs that have meaningful content.
  // A place "has content" if it exists in the enriched locations data,
  // has a linked house, or appears as a location for any event or battle.
  const placeIdsWithContent = useMemo(() => {
    const ids = new Set<string>();
    if (!atlas) return ids;

    // 1. Places that exist in enriched locations data
    if (enrichedData) {
      for (const place of atlas.maps.places) {
        if (enrichedData.locations.has(place.id)) {
          ids.add(place.id);
        }
      }

      // 2. Places that have events or battles (by name, lowercased)
      const eventLocNames = new Set<string>();
      for (const [key] of enrichedData.eventsByLocation) {
        eventLocNames.add(key);
      }
      const battleLocNames = new Set<string>();
      for (const [key] of enrichedData.battlesByLocation) {
        battleLocNames.add(key);
      }

      for (const place of atlas.maps.places) {
        if (eventLocNames.has(place.name.toLowerCase())) {
          ids.add(place.id);
        }
        if (battleLocNames.has(place.name.toLowerCase())) {
          ids.add(place.id);
        }
      }
    }

    // 3. Places with a linked house always have content
    for (const place of atlas.maps.places) {
      if (place.houseName) {
        ids.add(place.id);
      }
    }

    return ids;
  }, [atlas, enrichedData]);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const labelsLayerRef = useRef<L.TileLayer | null>(null);
  const terrainLayerRef = useRef<L.TileLayer | null>(null);
  const markersGroupRef = useRef<L.LayerGroup | null>(null);
  const battlesGroupRef = useRef<L.LayerGroup | null>(null);
  const pathGroupRef = useRef<L.LayerGroup | null>(null);
  const animStopFnsRef = useRef<Array<() => void>>([]);

  // Layer visibility
  const [showMarkers, setShowMarkers] = useState(true);
  const [showPaths, setShowPaths] = useState(true);
  const [showBattles, setShowBattles] = useState(true);
  const [activeBaseLayer, setActiveBaseLayer] = useState<"labels" | "terrain">("labels");
  const [currentZoom, setCurrentZoom] = useState(2);

  // Timeline scrubber state
  const [isDraggingTimeline, setIsDraggingTimeline] = useState(false);
  const timelineRef = useRef<HTMLDivElement | null>(null);

  // Memoize episode lookup
  const episodeLookupRef = useRef<Map<number, AtlasShowEpisodeReference> | null>(null);
  if (atlas && !episodeLookupRef.current) {
    episodeLookupRef.current = buildEpisodeIndexToShowEpisode(atlas);
  }

  // Compute stats
  const stats = useMemo(() => {
    if (!atlas) return { locations: 0, battles: 0, paths: 0 };
    const visibleBattles = KNOWN_BATTLES.filter((b) =>
      isWithinSpoilerGate(b.season, b.episode, spoiler.maxSeason, spoiler.maxEpisode),
    );
    return {
      locations: atlas.maps.places.length,
      battles: visibleBattles.length,
      paths: Object.keys(atlas.maps.paths).length,
    };
  }, [atlas, spoiler.maxSeason, spoiler.maxEpisode]);

  // ----- Initialize map -----
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current || !atlas) return;

    const labels = createQuartermaesterLayer("labels");
    const terrain = createQuartermaesterLayer("plain");
    labelsLayerRef.current = labels;
    terrainLayerRef.current = terrain;

    const map = L.map(mapContainerRef.current, {
      attributionControl: true,
      center: atlas.maps.defaultCenter,
      layers: [labels],
      // Vertical bounds only — prevent scrolling past the top/bottom of the map.
      // Longitude is set very wide so horizontal panning is effectively unconstrained
      // (worldCopyJump handles the wrapping).
      maxBounds: [
        [-85, -Infinity],
        [85, Infinity],
      ],
      maxBoundsViscosity: 1.0,
      maxZoom: 5,
      minZoom: 2,
      preferCanvas: true,
      worldCopyJump: true,
      zoom: atlas.maps.defaultZoom,
      zoomControl: false,
    });

    L.control.zoom({ position: "bottomright" }).addTo(map);

    markersGroupRef.current = L.layerGroup().addTo(map);
    battlesGroupRef.current = L.layerGroup().addTo(map);
    pathGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    setCurrentZoom(map.getZoom());

    map.on("zoomend", () => {
      setCurrentZoom(map.getZoom());
    });

    return () => {
      animStopFnsRef.current.forEach((stop) => stop());
      animStopFnsRef.current = [];
      map.remove();
      mapRef.current = null;
      markersGroupRef.current = null;
      battlesGroupRef.current = null;
      pathGroupRef.current = null;
      labelsLayerRef.current = null;
      terrainLayerRef.current = null;
      episodeLookupRef.current = null;
    };
  }, [atlas]);

  // ----- Invalidate map size when sidebar toggles -----
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const timer = window.setTimeout(() => {
      map.invalidateSize({ animate: true });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [sidebarOpen]);

  // ----- Fly to a place when requested (from "Show on Map" button) -----
  const flyIndicatorRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !atlas || !mapFlyToPlaceId) return;

    const place = atlas.maps.places.find((p) => p.id === mapFlyToPlaceId);
    if (!place) { clearFlyTo(); return; }

    // Fly to the location
    map.flyTo([place.lat, place.lng], 5, { animate: true, duration: 1.2 });

    // Remove any previous indicator
    if (flyIndicatorRef.current) {
      map.removeLayer(flyIndicatorRef.current);
    }

    // Create a prominent pulsing indicator
    const indicatorGroup = L.layerGroup().addTo(map);
    flyIndicatorRef.current = indicatorGroup;

    // Large pulsing ring (outer)
    const outerRing = L.circleMarker([place.lat, place.lng], {
      radius: 30,
      color: "#C8A951",
      weight: 2,
      fillColor: "#C8A951",
      fillOpacity: 0.08,
      className: "got-fly-indicator-outer",
    }).addTo(indicatorGroup);

    // Medium ring
    const midRing = L.circleMarker([place.lat, place.lng], {
      radius: 18,
      color: "#C8A951",
      weight: 1.5,
      fillColor: "#C8A951",
      fillOpacity: 0.12,
      className: "got-fly-indicator-mid",
    }).addTo(indicatorGroup);

    // Inner bright dot
    L.circleMarker([place.lat, place.lng], {
      radius: 6,
      color: "#FFD700",
      weight: 2,
      fillColor: "#FFD700",
      fillOpacity: 0.9,
      className: "got-fly-indicator-inner",
    }).addTo(indicatorGroup);

    // Label above
    L.marker([place.lat, place.lng], {
      icon: L.divIcon({
        className: "got-fly-label",
        html: `<div class="got-fly-label-text">${place.name}</div>`,
        iconSize: [200, 30],
        iconAnchor: [100, 60],
      }),
      interactive: false,
    }).addTo(indicatorGroup);

    // Select the place to open detail panel
    selectPlace(place.id, place.name);

    // Animate the rings pulsing, then fade out after 6 seconds
    let pulseCount = 0;
    const pulseInterval = setInterval(() => {
      pulseCount++;
      const r = 30 + Math.sin(pulseCount * 0.3) * 8;
      outerRing.setRadius(r);
      midRing.setRadius(18 + Math.sin(pulseCount * 0.3 + 1) * 5);
    }, 50);

    const fadeTimer = setTimeout(() => {
      clearInterval(pulseInterval);
      if (flyIndicatorRef.current === indicatorGroup) {
        map.removeLayer(indicatorGroup);
        flyIndicatorRef.current = null;
      }
    }, 6000);

    clearFlyTo();

    return () => {
      clearInterval(pulseInterval);
      clearTimeout(fadeTimer);
    };
  }, [atlas, mapFlyToPlaceId, clearFlyTo, selectPlace]);

  // ----- Render place markers with semantic zoom -----
  // Places WITH content get full interactive markers.
  // Places WITHOUT content get small dim dots — visible but not clickable.
  useEffect(() => {
    const map = mapRef.current;
    const markersGroup = markersGroupRef.current;
    if (!map || !markersGroup || !atlas) return;

    markersGroup.clearLayers();
    if (!showMarkers) return;

    for (const place of atlas.maps.places) {
      const hasContent = placeIdsWithContent.has(place.id);
      const major = isMajorPlace(place);

      // --- Zoom-based visibility ---
      // At low zoom (<=2): only show major places that have content
      if (currentZoom <= ZOOM_THRESHOLD_MAJOR) {
        if (!major || !hasContent) continue;
      }
      // At medium zoom (3): show all places with content; hide empty ones
      else if (currentZoom <= ZOOM_THRESHOLD_MEDIUM) {
        if (!hasContent) continue;
      }
      // At high zoom (>=4): show everything (empty places as dim dots)

      if (hasContent) {
        // --- INTERACTIVE MARKER (place has content) ---
        const isSelected = place.id === selectedPlaceId;
        const icon = createPlaceIcon(place, isSelected, currentZoom);

        const marker = L.marker([place.lat, place.lng], {
          icon,
          interactive: true,
        });

        // Build rich tooltip content
        const locType = inferLocationType(place);
        const typeLabel = locType.charAt(0).toUpperCase() + locType.slice(1);
        const houseStr = place.houseName ? ` &middot; ${place.houseName}` : "";
        const titleStr = place.title && place.title !== place.name
          ? `<div style="opacity:0.7; font-size:0.8em; margin-top:2px;">${place.title}</div>`
          : "";

        marker.bindTooltip(
          `<div style="font-family:'Cinzel',serif; font-size:12px; font-weight:600; color:var(--gold-light);">${place.name}</div>
           <div style="font-size:10px; color:var(--text-secondary); margin-top:2px;">${typeLabel}${houseStr}</div>
           ${titleStr}`,
          {
            className: "got-tooltip",
            direction: "top",
            offset: [0, -8],
            opacity: 0.95,
          },
        );

        marker.on("click", () => {
          selectPlace(place.id, place.name);
        });

        marker.addTo(markersGroup);
      } else {
        // --- NON-INTERACTIVE MARKER (empty place, geographic reference only) ---
        const icon = createEmptyPlaceIcon(place, currentZoom);

        const marker = L.marker([place.lat, place.lng], {
          icon,
          interactive: true,   // must be true for tooltip to work
          bubblingMouseEvents: false,
        });

        // Simple name-only tooltip on hover
        marker.bindTooltip(
          `<div style="font-family:'Cinzel',serif; font-size:11px; font-weight:400; color:#b0aca0;">${place.name}</div>`,
          {
            className: "got-tooltip got-tooltip-dim",
            direction: "top",
            offset: [0, -4],
            opacity: 1,
          },
        );

        // No click handler — clicking does nothing for empty places

        marker.addTo(markersGroup);
      }
    }
  }, [atlas, selectedPlaceId, selectPlace, showMarkers, currentZoom, placeIdsWithContent]);

  // ----- Render battle markers -----
  useEffect(() => {
    const map = mapRef.current;
    const battlesGroup = battlesGroupRef.current;
    if (!map || !battlesGroup || !atlas) return;

    battlesGroup.clearLayers();
    if (!showBattles) return;

    // Only show battles at medium zoom and above, and within spoiler gate
    if (currentZoom < ZOOM_THRESHOLD_MAJOR) return;

    const visibleBattles = KNOWN_BATTLES.filter((b) =>
      isWithinSpoilerGate(b.season, b.episode, spoiler.maxSeason, spoiler.maxEpisode),
    );

    for (const battle of visibleBattles) {
      const icon = createBattleIcon(battle.victorHouseColor, false);
      const marker = L.marker([battle.lat, battle.lng], { icon });

      marker.bindTooltip(
        `<div style="font-family:'Cinzel',serif; font-size:12px; font-weight:600; color:${battle.victorHouseColor};">${battle.name}</div>
         <div style="font-size:10px; color:var(--text-secondary); margin-top:2px;">Season ${battle.season}, Episode ${battle.episode}</div>
         <div style="font-size:10px; color:var(--text-tertiary); margin-top:2px;">Victor: ${battle.victor}</div>`,
        {
          className: "got-tooltip got-battle-tooltip",
          direction: "top",
          offset: [0, -8],
          opacity: 0.95,
        },
      );

      marker.on("mouseover", () => {
        marker.setIcon(createBattleIcon(battle.victorHouseColor, true));
      });
      marker.on("mouseout", () => {
        marker.setIcon(createBattleIcon(battle.victorHouseColor, false));
      });

      // On click — select the closest place or log the battle (extend when detail panel supports battles)
      marker.on("click", () => {
        // Find nearest place to this battle for the detail panel
        let nearest: AtlasPlace | null = null;
        let nearestDist = Infinity;
        for (const p of atlas.maps.places) {
          const d = Math.hypot(p.lat - battle.lat, p.lng - battle.lng);
          if (d < nearestDist) {
            nearestDist = d;
            nearest = p;
          }
        }
        if (nearest && nearestDist < 10) {
          selectPlace(nearest.id, nearest.name);
        }
      });

      marker.addTo(battlesGroup);
    }
  }, [atlas, showBattles, currentZoom, spoiler.maxSeason, spoiler.maxEpisode, selectPlace]);

  // ----- Render character paths -----
  useEffect(() => {
    const map = mapRef.current;
    const pathGroup = pathGroupRef.current;
    if (!map || !pathGroup || !atlas) return;

    // Clean up previous animations
    animStopFnsRef.current.forEach((stop) => stop());
    animStopFnsRef.current = [];
    pathGroup.clearLayers();

    if (!selectedCharacterId || !showPaths) return;

    const character = getCharacter(atlas, selectedCharacterId);
    if (!character) return;

    const accent = getCharacterAccent(atlas, character);
    const house = getPrimaryHouse(atlas, character);
    const pathColor = house
      ? getCharacterAccent(atlas, character)
      : accent;

    const allSegments = getPathSegments(atlas, selectedCharacterId);
    const episodeLookup = episodeLookupRef.current ?? new Map<number, AtlasShowEpisodeReference>();

    // Filter by spoiler gate
    const segments = allSegments.filter((seg) =>
      isSegmentWithinSpoilerGate(episodeLookup, seg, spoiler.maxSeason, spoiler.maxEpisode),
    );

    const bounds = L.latLngBounds([]);

    for (const segment of segments) {
      if (segment.kind === "marker") {
        const resolved = resolvePoint(atlas, segment.location);
        if (!resolved) continue;

        // Key event marker along the path
        const episodeText = describeEpisodeRange(atlas, segment);
        const marker = L.circleMarker([resolved.lat, resolved.lng], {
          color: pathColor,
          fillColor: pathColor,
          fillOpacity: 0.9,
          radius: 7,
          weight: 2,
        });

        marker.bindTooltip(
          `<div style="font-family:'Cinzel',serif; font-size:11px; font-weight:600; color:${pathColor};">${resolved.label}</div>
           ${episodeText ? `<div style="font-size:10px; color:var(--text-secondary); margin-top:2px;">${episodeText}</div>` : ""}`,
          {
            className: "got-tooltip",
            direction: "top",
            offset: [0, -6],
          },
        );

        marker.on("click", () => {
          // Try to find matching place
          if (segment.location.kind === "place") {
            selectPlace(segment.location.placeId, resolved.label);
          }
        });

        marker.addTo(pathGroup);
        bounds.extend([resolved.lat, resolved.lng]);
        continue;
      }

      const coordinates = segment.points
        .map((point) => resolvePoint(atlas, point))
        .filter(Boolean) as Array<{ label: string; lat: number; lng: number }>;

      if (coordinates.length < 2) continue;

      // Main path line
      const polyline = L.polyline(
        coordinates.map((c) => [c.lat, c.lng] as [number, number]),
        {
          color: segment.color ?? pathColor,
          opacity: 0.8,
          weight: 4,
        },
      );

      // Glow line underneath for depth
      const glowLine = L.polyline(
        coordinates.map((c) => [c.lat, c.lng] as [number, number]),
        {
          color: segment.color ?? pathColor,
          opacity: 0.2,
          weight: 10,
        },
      );
      glowLine.addTo(pathGroup);

      const episodeText = describeEpisodeRange(atlas, segment);
      polyline.bindPopup(
        `<strong>${coordinates[0].label}</strong> to <strong>${coordinates[coordinates.length - 1].label}</strong>${episodeText ? `<br/><span style="opacity:0.7; font-size:0.85em">${episodeText}</span>` : ""}`,
      );
      polyline.addTo(pathGroup);

      const stopAnim = animatePolyline(polyline);
      animStopFnsRef.current.push(stopAnim);

      // Add small waypoint dots at each stop along the path
      for (const coord of coordinates) {
        const dot = L.circleMarker([coord.lat, coord.lng], {
          color: pathColor,
          fillColor: pathColor,
          fillOpacity: 0.6,
          radius: 3,
          weight: 1,
        });
        dot.bindTooltip(coord.label, {
          className: "got-tooltip",
          direction: "top",
          offset: [0, -4],
        });
        dot.addTo(pathGroup);
      }

      coordinates.forEach((c) => bounds.extend([c.lat, c.lng]));
    }

    if (bounds.isValid()) {
      map.fitBounds(bounds.pad(0.26), { animate: true, duration: 0.35 });
    }

    return () => {
      animStopFnsRef.current.forEach((stop) => stop());
      animStopFnsRef.current = [];
    };
  }, [atlas, selectedCharacterId, spoiler.maxSeason, spoiler.maxEpisode, showPaths, selectPlace]);

  // ----- Layer toggle handlers -----

  const handleToggleMarkers = useCallback(() => {
    setShowMarkers((prev) => {
      const next = !prev;
      const markersGroup = markersGroupRef.current;
      const map = mapRef.current;
      if (!markersGroup || !map) return next;
      if (next) {
        if (!map.hasLayer(markersGroup)) map.addLayer(markersGroup);
      } else {
        if (map.hasLayer(markersGroup)) map.removeLayer(markersGroup);
      }
      return next;
    });
  }, []);

  const handleTogglePaths = useCallback(() => {
    setShowPaths((prev) => {
      const next = !prev;
      const pathGroup = pathGroupRef.current;
      const map = mapRef.current;
      if (!pathGroup || !map) return next;
      if (next) {
        if (!map.hasLayer(pathGroup)) map.addLayer(pathGroup);
      } else {
        animStopFnsRef.current.forEach((stop) => stop());
        animStopFnsRef.current = [];
        if (map.hasLayer(pathGroup)) map.removeLayer(pathGroup);
      }
      return next;
    });
  }, []);

  const handleToggleBattles = useCallback(() => {
    setShowBattles((prev) => {
      const next = !prev;
      const battlesGroup = battlesGroupRef.current;
      const map = mapRef.current;
      if (!battlesGroup || !map) return next;
      if (next) {
        if (!map.hasLayer(battlesGroup)) map.addLayer(battlesGroup);
      } else {
        if (map.hasLayer(battlesGroup)) map.removeLayer(battlesGroup);
      }
      return next;
    });
  }, []);

  const handleBaseLayerChange = useCallback((mode: "labels" | "terrain") => {
    const map = mapRef.current;
    const labels = labelsLayerRef.current;
    const terrain = terrainLayerRef.current;
    if (!map || !labels || !terrain) return;

    if (mode === "labels") {
      if (map.hasLayer(terrain)) map.removeLayer(terrain);
      if (!map.hasLayer(labels)) map.addLayer(labels);
    } else {
      if (map.hasLayer(labels)) map.removeLayer(labels);
      if (!map.hasLayer(terrain)) map.addLayer(terrain);
    }
    setActiveBaseLayer(mode);
  }, []);

  const handleClearCharacter = useCallback(() => {
    selectCharacter(null);
  }, [selectCharacter]);

  // ----- Timeline scrubber handlers -----

  const timelineEpisodeIndex = spoilerToEpisodeIndex(spoiler.maxSeason, spoiler.maxEpisode);
  const timelinePercent = (timelineEpisodeIndex / TOTAL_EPISODES) * 100;

  const handleTimelineInteraction = useCallback(
    (clientX: number) => {
      const bar = timelineRef.current;
      if (!bar) return;
      const rect = bar.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const epIndex = Math.max(1, Math.round(ratio * TOTAL_EPISODES));
      const { season, episode } = episodeIndexToSpoiler(epIndex);
      setSpoiler(season, episode);
    },
    [setSpoiler],
  );

  const handleTimelineMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      setIsDraggingTimeline(true);
      handleTimelineInteraction(e.clientX);
    },
    [handleTimelineInteraction],
  );

  useEffect(() => {
    if (!isDraggingTimeline) return;

    const handleMouseMove = (e: MouseEvent) => {
      handleTimelineInteraction(e.clientX);
    };
    const handleMouseUp = () => {
      setIsDraggingTimeline(false);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDraggingTimeline, handleTimelineInteraction]);

  // ----- Selected character info -----
  const selectedCharacter = atlas && selectedCharacterId
    ? getCharacter(atlas, selectedCharacterId)
    : null;
  const selectedHouse = atlas && selectedCharacter
    ? getPrimaryHouse(atlas, selectedCharacter)
    : null;

  // ----- Compute season tick positions for timeline -----
  const seasonTicks = useMemo(() => {
    const ticks: Array<{ label: string; percent: number }> = [];
    let cumulative = 0;
    for (let s = 0; s < SEASON_EPISODE_COUNTS.length; s++) {
      ticks.push({
        label: `S${s + 1}`,
        percent: (cumulative / TOTAL_EPISODES) * 100,
      });
      cumulative += SEASON_EPISODE_COUNTS[s];
    }
    return ticks;
  }, []);

  // Battle dots on the timeline
  const timelineBattleDots = useMemo(() => {
    return KNOWN_BATTLES.map((b) => ({
      ...b,
      percent: (spoilerToEpisodeIndex(b.season, b.episode) / TOTAL_EPISODES) * 100,
    }));
  }, []);

  // ----- Loading state -----
  if (atlasStatus !== "ready" || !atlas) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-[var(--text-secondary)]">Loading atlas...</p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Map container */}
      <div
        ref={mapContainerRef}
        className="absolute inset-0 z-0"
        role="application"
        aria-label="Interactive map of Westeros"
      />

      {/* Subtle vignette — just darkens the very edges */}
      <div
        className="absolute inset-0 pointer-events-none z-[1]"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 65%, rgba(10,10,15,0.4) 100%)",
          opacity: 0.35,
        }}
      />

      {/* Layer toggle controls — top-right glassmorphic panel */}
      <div className="absolute top-3 right-3 z-[1000] backdrop-blur-xl bg-[var(--bg-base)]/75 border border-[var(--border-subtle)] rounded-xl p-3 min-w-[180px] shadow-2xl">
        <h3 className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-2" style={{ fontFamily: "'Cinzel', serif" }}>
          Layers
        </h3>

        {/* Markers toggle */}
        <label className="flex items-center gap-2 cursor-pointer mb-1.5 group">
          <input
            type="checkbox"
            checked={showMarkers}
            onChange={handleToggleMarkers}
            className="accent-[var(--gold-primary)] w-3.5 h-3.5"
          />
          <span className="text-xs text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors">Locations</span>
        </label>

        {/* Battles toggle */}
        <label className="flex items-center gap-2 cursor-pointer mb-1.5 group">
          <input
            type="checkbox"
            checked={showBattles}
            onChange={handleToggleBattles}
            className="accent-[var(--blood-bright)] w-3.5 h-3.5"
          />
          <span className="text-xs text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors">
            Battles
          </span>
        </label>

        {/* Paths toggle */}
        <label className="flex items-center gap-2 cursor-pointer mb-2.5 group">
          <input
            type="checkbox"
            checked={showPaths}
            onChange={handleTogglePaths}
            className="accent-[var(--gold-primary)] w-3.5 h-3.5"
          />
          <span className="text-xs text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors">
            Character paths
            {selectedCharacterId ? "" : " (none selected)"}
          </span>
        </label>

        {/* Tile layer radio toggle */}
        <div className="border-t border-[var(--border-subtle)] pt-2 mt-1">
          <h4 className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-1.5" style={{ fontFamily: "'Cinzel', serif" }}>
            Base Map
          </h4>
          <label className="flex items-center gap-2 cursor-pointer mb-1 group">
            <input
              type="radio"
              name="baseLayer"
              checked={activeBaseLayer === "labels"}
              onChange={() => handleBaseLayerChange("labels")}
              className="accent-[var(--gold-primary)] w-3.5 h-3.5"
            />
            <span className="text-xs text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors">Atlas Labels</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer group">
            <input
              type="radio"
              name="baseLayer"
              checked={activeBaseLayer === "terrain"}
              onChange={() => handleBaseLayerChange("terrain")}
              className="accent-[var(--gold-primary)] w-3.5 h-3.5"
            />
            <span className="text-xs text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors">Terrain Only</span>
          </label>
        </div>
      </div>

      {/* Selected character indicator */}
      {selectedCharacter && (
        <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-[1000] backdrop-blur-xl bg-[var(--bg-base)]/80 border border-[var(--border-subtle)] rounded-xl px-4 py-2.5 flex items-center gap-3 max-w-md shadow-2xl">
          {selectedCharacter.image.url ? (
            <img
              src={selectedCharacter.image.url}
              alt={selectedCharacter.displayName}
              className="w-9 h-9 rounded-full object-cover border border-[var(--border-subtle)]"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center">
              <span className="text-xs text-[var(--text-tertiary)]">
                {selectedCharacter.displayName.charAt(0)}
              </span>
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-medium text-[var(--text-primary)] truncate" style={{ fontFamily: "'Cinzel', serif" }}>
              {selectedCharacter.displayName}
            </p>
            {selectedHouse && (
              <p className="text-[11px] text-[var(--text-secondary)] truncate">
                {selectedHouse.name}
              </p>
            )}
          </div>
          <div className="ml-auto pl-3 border-l border-[var(--border-subtle)]">
            <p className="text-[10px] text-[var(--text-tertiary)] uppercase tracking-wider">Path</p>
            <p className="text-xs text-[var(--text-secondary)] tabular-nums">
              {getPathSegments(atlas, selectedCharacterId!).length} segments
            </p>
          </div>
          <button
            type="button"
            onClick={handleClearCharacter}
            className="ml-2 p-1 rounded hover:bg-[var(--bg-overlay)] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors"
            aria-label="Clear character selection"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      )}

      {/* ============================================================
          BOTTOM TIMELINE SCRUBBER
          ============================================================ */}
      <div className="absolute bottom-0 left-0 right-0 z-[1000]">
        <div className="backdrop-blur-xl bg-[var(--bg-base)]/80 border-t border-[var(--border-subtle)]">
          {/* Timeline bar */}
          <div
            ref={timelineRef}
            className="relative h-8 mx-3 cursor-pointer select-none group"
            onMouseDown={handleTimelineMouseDown}
            role="slider"
            aria-label="Timeline scrubber"
            aria-valuemin={1}
            aria-valuemax={TOTAL_EPISODES}
            aria-valuenow={timelineEpisodeIndex}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") {
                const next = Math.min(TOTAL_EPISODES, timelineEpisodeIndex + 1);
                const s = episodeIndexToSpoiler(next);
                setSpoiler(s.season, s.episode);
              } else if (e.key === "ArrowLeft") {
                const prev = Math.max(1, timelineEpisodeIndex - 1);
                const s = episodeIndexToSpoiler(prev);
                setSpoiler(s.season, s.episode);
              }
            }}
          >
            {/* Track background */}
            <div className="absolute top-1/2 -translate-y-1/2 left-0 right-0 h-1 rounded-full bg-[var(--bg-overlay)]" />

            {/* Filled track */}
            <div
              className="absolute top-1/2 -translate-y-1/2 left-0 h-1 rounded-full transition-[width] duration-75"
              style={{
                width: `${timelinePercent}%`,
                background: "linear-gradient(90deg, var(--gold-dim), var(--gold-primary), var(--gold-bright))",
              }}
            />

            {/* Season tick marks */}
            {seasonTicks.map((tick) => (
              <div
                key={tick.label}
                className="absolute top-0 bottom-0 flex flex-col items-center justify-center"
                style={{ left: `${tick.percent}%` }}
              >
                <div className="w-px h-2.5 bg-[var(--text-tertiary)] opacity-40" />
                <span className="text-[8px] text-[var(--text-tertiary)] opacity-60 mt-0.5 select-none" style={{ fontFamily: "'Cinzel', serif" }}>
                  {tick.label}
                </span>
              </div>
            ))}

            {/* Battle dots on timeline */}
            {timelineBattleDots.map((b) => (
              <div
                key={b.id}
                className="absolute top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full"
                style={{
                  left: `${b.percent}%`,
                  backgroundColor: b.victorHouseColor,
                  opacity: isWithinSpoilerGate(b.season, b.episode, spoiler.maxSeason, spoiler.maxEpisode) ? 0.8 : 0.15,
                  boxShadow: isWithinSpoilerGate(b.season, b.episode, spoiler.maxSeason, spoiler.maxEpisode)
                    ? `0 0 4px ${b.victorHouseColor}`
                    : "none",
                }}
                title={isWithinSpoilerGate(b.season, b.episode, spoiler.maxSeason, spoiler.maxEpisode) ? b.name : ""}
              />
            ))}

            {/* Scrubber thumb */}
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2 border-[var(--gold-bright)] bg-[var(--bg-base)] shadow-lg transition-transform duration-75 group-hover:scale-125"
              style={{
                left: `${timelinePercent}%`,
                boxShadow: `0 0 8px rgba(200,169,81,0.4), 0 0 16px rgba(200,169,81,0.15)`,
              }}
            />

            {/* Current position label on hover/drag */}
            {isDraggingTimeline && (
              <div
                className="absolute -top-7 -translate-x-1/2 px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[10px] text-[var(--gold-light)] whitespace-nowrap shadow-lg"
                style={{ left: `${timelinePercent}%`, fontFamily: "'Cinzel', serif" }}
              >
                S{spoiler.maxSeason}E{spoiler.maxEpisode}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ============================================================
          MAP STATS BAR — bottom-left
          ============================================================ */}
      <div className="absolute bottom-10 left-3 z-[1000] backdrop-blur-xl bg-[var(--bg-base)]/75 border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5 hidden sm:flex items-center gap-2 text-[10px] text-[var(--text-tertiary)] shadow-lg">
        <span className="flex items-center gap-1">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" opacity="0.6"><circle cx="12" cy="12" r="5"/></svg>
          {stats.locations} locations
        </span>
        <span className="opacity-30">|</span>
        <span className="flex items-center gap-1">
          <svg width="10" height="10" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round">
            <line x1="4" y1="4" x2="20" y2="20"/><line x1="20" y1="4" x2="4" y2="20"/>
          </svg>
          {stats.battles} battles
        </span>
        <span className="opacity-30">|</span>
        <span className="flex items-center gap-1">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="4,12 8,8 12,14 16,6 20,12"/></svg>
          {stats.paths} paths
        </span>
        <span className="opacity-30">|</span>
        <span className="text-[var(--gold-dim)]" style={{ fontFamily: "'Cinzel', serif" }}>
          S{spoiler.maxSeason}E{spoiler.maxEpisode}
        </span>
      </div>
    </div>
  );
}
