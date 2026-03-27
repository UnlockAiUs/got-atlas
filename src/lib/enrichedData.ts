// ---------------------------------------------------------------------------
// Enriched Data Layer
// ---------------------------------------------------------------------------
// Loads and indexes the enriched JSON datasets (locations, events, battles,
// characters) and exposes typed helpers for querying them.
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Interfaces
// ---------------------------------------------------------------------------

export interface EnrichedLocation {
  description: string;
  significance: string;
  notableEvents: string[];
  notableResidents: string[];
  region: string;
  type: string;
  culture: string;
  aliases: string[];
}

export interface TimelineEvent {
  id: string;
  name: string;
  description: string;
  season: number;
  episode: number;
  episodeTitle: string;
  type: string;
  importance: number;
  locationName: string;
  involvedCharacters: string[];
  involvedHouses: string[];
  consequences: string[];
  relatedEvents: string[];
}

export interface BattleSide {
  name: string;
  houses: string[];
  commanders: string[];
  strength: string;
  casualties: string;
}

export interface Battle {
  id: string;
  name: string;
  description: string;
  season: number;
  episode: number;
  episodeTitle: string;
  locationName: string;
  locationCoords: { lat: number; lng: number };
  type: string;
  attackers: BattleSide;
  defenders: BattleSide;
  victor: string;
  outcome: string;
  significance: string;
  keyMoments: string[];
  casualties_estimate: number;
  importance: number;
}

export interface CharacterKeyMoment {
  event: string;
  season: number;
  episode: number;
}

export interface EnrichedCharacter {
  bio: string;
  nickname: string | null;
  epithet: string | null;
  personality: string;
  killCount: number;
  notableKills: string[];
  killedBy: string | null;
  causeOfDeath: string | null;
  deathEpisode: string | null;
  bestQuote: string;
  allies: string[];
  enemies: string[];
  keyMoments: CharacterKeyMoment[];
  arc: string;
  status: string;
}

// ---------------------------------------------------------------------------
// Enriched Data Store
// ---------------------------------------------------------------------------

export interface EnrichedDataStore {
  locations: Map<string, EnrichedLocation>;
  events: TimelineEvent[];
  eventsByLocation: Map<string, TimelineEvent[]>;
  eventsByCharacter: Map<string, TimelineEvent[]>;
  battles: Battle[];
  battlesByLocation: Map<string, Battle[]>;
  characters: Map<string, EnrichedCharacter>;
}

// ---------------------------------------------------------------------------
// Raw JSON shapes (internal)
// ---------------------------------------------------------------------------

interface RawLocationsJson {
  locations: Record<string, EnrichedLocation>;
}

interface RawEventsJson {
  generatedAt: string;
  totalEvents: number;
  events: TimelineEvent[];
}

interface RawBattlesJson {
  battles: Battle[];
}

interface RawCharactersJson {
  characters: Record<string, EnrichedCharacter>;
}

// ---------------------------------------------------------------------------
// Loader
// ---------------------------------------------------------------------------

function getDataUrl(filename: string): string {
  const base = import.meta.env.BASE_URL;
  const normalizedBase = base.endsWith("/") ? base : `${base}/`;
  return `${normalizedBase}data/${filename}`;
}

function sortBySeasonEpisode<T extends { season: number; episode: number }>(
  a: T,
  b: T,
): number {
  return a.season - b.season || a.episode - b.episode;
}

function buildMultiMap<T>(
  items: T[],
  keyFn: (item: T) => string | string[],
): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const keys = keyFn(item);
    const keyArray = Array.isArray(keys) ? keys : [keys];
    for (const key of keyArray) {
      if (!key) continue;
      const normalized = key.toLowerCase();
      let list = map.get(normalized);
      if (!list) {
        list = [];
        map.set(normalized, list);
      }
      list.push(item);
    }
  }
  return map;
}

export async function loadEnrichedData(): Promise<EnrichedDataStore> {
  const [locationsJson, eventsJson, battlesJson, charactersJson] =
    await Promise.all([
      fetch(getDataUrl("locations-enriched.json")).then(
        (r) => r.json() as Promise<RawLocationsJson>,
      ),
      fetch(getDataUrl("events.json")).then(
        (r) => r.json() as Promise<RawEventsJson>,
      ),
      fetch(getDataUrl("battles.json")).then(
        (r) => r.json() as Promise<RawBattlesJson>,
      ),
      fetch(getDataUrl("characters-enriched.json")).then(
        (r) => r.json() as Promise<RawCharactersJson>,
      ),
    ]);

  // Locations – keyed by place ID as-is from the JSON (e.g. "place:King%27s_Landing")
  const locations = new Map<string, EnrichedLocation>(
    Object.entries(locationsJson.locations),
  );

  // Events – sorted chronologically
  const events = [...eventsJson.events].sort(sortBySeasonEpisode);

  // Index events by location name (lowercased)
  const eventsByLocation = buildMultiMap(events, (e) => e.locationName);

  // Index events by involved character name (lowercased)
  const eventsByCharacter = buildMultiMap(
    events,
    (e) => e.involvedCharacters,
  );

  // Battles – sorted chronologically
  const battles = [...battlesJson.battles].sort(sortBySeasonEpisode);

  // Index battles by location name (lowercased)
  const battlesByLocation = buildMultiMap(battles, (b) => b.locationName);

  // Characters – keyed by character ID as-is from the JSON (e.g. "character:583")
  const characters = new Map<string, EnrichedCharacter>(
    Object.entries(charactersJson.characters),
  );

  return {
    locations,
    events,
    eventsByLocation,
    eventsByCharacter,
    battles,
    battlesByLocation,
    characters,
  };
}

// ---------------------------------------------------------------------------
// Query Helpers
// ---------------------------------------------------------------------------

export interface LocationDetails {
  enriched: EnrichedLocation | null;
  events: TimelineEvent[];
  battles: Battle[];
}

export function getLocationDetails(
  store: EnrichedDataStore,
  placeId: string,
): LocationDetails {
  const enriched = store.locations.get(placeId) ?? null;

  // Try to find events/battles by the enriched location name or by the raw
  // place key. Location names in events are free-text so we do a
  // case-insensitive lookup.
  let locationName: string | undefined;
  if (enriched) {
    // We don't have a "name" field on EnrichedLocation, but we can derive it
    // from the placeId (e.g. "place:King%27s_Landing" -> "King's Landing")
    locationName = decodeURIComponent(placeId.replace(/^place:/, "")).replace(
      /_/g,
      " ",
    );
  }

  const events = locationName
    ? store.eventsByLocation.get(locationName.toLowerCase()) ?? []
    : [];
  const battles = locationName
    ? store.battlesByLocation.get(locationName.toLowerCase()) ?? []
    : [];

  return { enriched, events, battles };
}

export interface CharacterDetails {
  enriched: EnrichedCharacter | null;
  events: TimelineEvent[];
  battles: Battle[];
}

export function getCharacterDetails(
  store: EnrichedDataStore,
  characterId: string,
): CharacterDetails {
  const enriched = store.characters.get(characterId) ?? null;

  // Events indexed by character *display name* (from the events JSON
  // involvedCharacters field). We'll try the nickname and the ID-derived name.
  const candidateNames: string[] = [];
  if (enriched?.nickname) candidateNames.push(enriched.nickname.toLowerCase());

  // Derive a likely display name from the character ID for lookup
  // e.g. "character:583" won't give us a name, but the enriched data gives us
  // enough to search. The events file uses display names like "Jon Snow".
  // We need to search across all character names. Since we index by lowercased
  // character name in involvedCharacters, and enriched data has allies/enemies
  // by display name, we gather all events that mention any known name.

  // For a robust approach, collect events where the character is named.
  // We'll search the eventsByCharacter map for plausible names.
  let events: TimelineEvent[] = [];
  let battles: Battle[] = [];

  if (enriched) {
    // The best heuristic: search by each token combination we know about
    for (const [key, eventList] of store.eventsByCharacter) {
      // Check if this character's enriched data references match
      if (candidateNames.includes(key)) {
        events = [...events, ...eventList];
      }
    }

    // Also check battles where this character is a commander
    const allNames = new Set(candidateNames);
    battles = store.battles.filter(
      (b) =>
        b.attackers.commanders.some((c) => allNames.has(c.toLowerCase())) ||
        b.defenders.commanders.some((c) => allNames.has(c.toLowerCase())),
    );
  }

  // De-duplicate events by id
  const seenEventIds = new Set<string>();
  events = events.filter((e) => {
    if (seenEventIds.has(e.id)) return false;
    seenEventIds.add(e.id);
    return true;
  });

  return { enriched, events, battles };
}

export interface EventDetails {
  event: TimelineEvent;
  relatedEvents: TimelineEvent[];
}

export function getEventDetails(
  store: EnrichedDataStore,
  eventId: string,
): EventDetails | null {
  const eventsById = new Map(store.events.map((e) => [e.id, e]));
  const event = eventsById.get(eventId);
  if (!event) return null;

  const relatedEvents = event.relatedEvents
    .map((id) => eventsById.get(id))
    .filter((e): e is TimelineEvent => e !== undefined);

  return { event, relatedEvents };
}

export function getBattleDetails(
  store: EnrichedDataStore,
  battleId: string,
): Battle | null {
  return store.battles.find((b) => b.id === battleId) ?? null;
}

export function getEventsForSeason(
  store: EnrichedDataStore,
  season: number,
): TimelineEvent[] {
  return store.events.filter((e) => e.season === season);
}

export function searchEvents(
  store: EnrichedDataStore,
  query: string,
): TimelineEvent[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];

  const terms = normalized.split(/\s+/);

  return store.events.filter((event) => {
    const haystack = [
      event.name,
      event.description,
      event.locationName,
      event.type,
      event.episodeTitle,
      ...event.involvedCharacters,
      ...event.involvedHouses,
      ...event.consequences,
    ]
      .join(" ")
      .toLowerCase();

    return terms.every((term) => haystack.includes(term));
  });
}
