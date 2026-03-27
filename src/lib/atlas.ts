import type { ElementDefinition } from "cytoscape";

type AtlasRange = [number, number] | null;

export interface AtlasImage {
  kind: "external" | "generated";
  sourceLabel: string;
  sourceUrl: string | null;
  status: "available" | "generated";
  url: string | null;
}

export interface AtlasShowTimelineEntry {
  episodeAirDate: string | null;
  episodeDescription: string | null;
  episodeId: string;
  episodeTitle: string;
  events: string[];
  flags: string[];
  locations: string[];
  openingLocations: string[];
  sceneCount: number;
  seasonNum: number;
  subLocations: string[];
  tvEpisodeNum: number;
}

export interface AtlasShowProfile {
  actorLink: string | null;
  actorName: string | null;
  characterLink: string | null;
  episodeCount: number;
  firstEpisodeId: string | null;
  houseName: string | string[] | null;
  imageSourceUrl: string | null;
  lastEpisodeId: string | null;
  locations: string[];
  nickname: string | null;
  openingLocations: string[];
  royal: boolean;
  sceneCount: number;
  subLocations: string[];
  timeline: AtlasShowTimelineEntry[];
}

export interface AtlasCharacter {
  aliases: string[];
  allegianceHouseIds: string[];
  birth: string | null;
  books: string[];
  continuities: string[];
  culture: string | null;
  death: string | null;
  displayName: string;
  fatherId: string | null;
  gender: string;
  id: string;
  image: AtlasImage;
  motherId: string | null;
  name: string;
  playedBy: string[];
  povBooks: string[];
  showProfile: AtlasShowProfile | null;
  sourceUrl: string;
  spouseId: string | null;
  titles: string[];
  tvSeries: string[];
}

export interface AtlasHouse {
  ancestralWeapons: string[];
  cadetBranchIds: string[];
  coatOfArms: string;
  coatOfArmsImageUrl: string | null;
  currentLordId: string | null;
  diedOut: string | null;
  founded: string | null;
  founderId: string | null;
  heirId: string | null;
  id: string;
  name: string;
  overlordId: string | null;
  region: string;
  seats: string[];
  sourceUrl: string;
  swornMemberIds: string[];
  titles: string[];
  words: string | null;
}

export interface AtlasPlace {
  coatOfArmsUrl: string | null;
  houseName: string | null;
  id: string;
  key: string;
  lat: number;
  lng: number;
  name: string;
  sourceUrl: string;
  title: string;
}

export type AtlasPathPoint =
  | { kind: "place"; placeId: string; rawKey: string }
  | { kind: "coord"; lat: number; lng: number };

export type AtlasPathSegment =
  | {
      chapters: AtlasRange;
      color: string | null;
      episodes: AtlasRange;
      icon: string | null;
      kind: "line";
      points: AtlasPathPoint[];
    }
  | {
      chapters: AtlasRange;
      color: string | null;
      episodes: AtlasRange;
      icon: string | null;
      kind: "marker";
      location: AtlasPathPoint;
    };

export interface AtlasRelationship {
  id: string;
  label: string;
  source: string;
  target: string;
  type: string;
}

export interface AtlasRelationshipLedgerEntry {
  category: "conflict" | "family" | "loyalty" | "network";
  direction: "incoming" | "outgoing";
  id: string;
  label: string;
  target: {
    id: string;
    kind: "character" | "house";
    subtitle: string | null;
    title: string;
    url: string;
  };
  type: string;
}

export interface AtlasReferenceItem {
  id: string;
  index: number;
  title: string;
  url: string;
}

export interface AtlasShowEpisodeReference extends Omit<AtlasReferenceItem, "url"> {
  airDate: string | null;
  description: string | null;
  openingSequenceLocations: string[];
  sceneCount: number;
  seasonNum: number;
  sourceUrl: string;
  tvEpisodeNum: number;
  /** showEpisodes use sourceUrl instead of url; this field may be absent. */
  url?: string;
}

export interface AtlasBook {
  characters: string[];
  id: string;
  isbn: string;
  mediaType: string;
  name: string;
  numberOfPages: number;
  publisher: string;
  released: string;
  sourceUrl: string;
}

export interface AtlasData {
  characters: AtlasCharacter[];
  featuredCharacterIds: string[];
  featuredHouseIds: string[];
  generatedAt: string;
  houses: AtlasHouse[];
  maps: {
    defaultCenter: [number, number];
    defaultZoom: number;
    labelTiles: string;
    noLabelTiles: string;
    paths: Record<string, AtlasPathSegment[]>;
    places: AtlasPlace[];
  };
  references: {
    chapters: AtlasReferenceItem[];
    episodes: AtlasReferenceItem[];
    novellas: AtlasReferenceItem[];
    regions: Array<{ color: string; coords: Array<{ lat: number; lng: number }>; id: string; key: string }>;
    showEpisodes: AtlasShowEpisodeReference[];
  };
  relationships: AtlasRelationship[];
  show: {
    locationRegions: Array<{ location: string; subLocation: string[] }>;
    openingLocations: Array<{ fx: number; fy: number; name: string }>;
    stats: {
      sceneCharacters: number;
      sceneOnlyCharactersAdded: number;
      showCharacters: number;
      showEpisodes: number;
      showOnlyCharacters: number;
      showOnlyCharactersAdded: number;
    };
  };
  sources: Array<{ label: string; type: string; url: string }>;
  stats: Record<string, number>;
  stories: {
    books: AtlasBook[];
  };
}

export type CharacterFilterMode = "notable" | "featured" | "all";

export interface AtlasStore extends AtlasData {
  featuredCharacterIdSet: Set<string>;
  featuredHouseIdSet: Set<string>;
  charactersById: Map<string, AtlasCharacter>;
  housesById: Map<string, AtlasHouse>;
  placesById: Map<string, AtlasPlace>;
  booksById: Map<string, AtlasBook>;
  showEpisodesById: Map<string, AtlasShowEpisodeReference>;
  /** Number of relationships each entity participates in. */
  relationshipCountById: Map<string, number>;
  /** Set of character IDs considered "meaningful" (have real data). */
  meaningfulCharacterIdSet: Set<string>;
}

export function createAtlasStore(atlas: AtlasData): AtlasStore {
  // Pre-compute relationship counts per entity
  const relationshipCountById = new Map<string, number>();
  for (const rel of atlas.relationships) {
    relationshipCountById.set(rel.source, (relationshipCountById.get(rel.source) ?? 0) + 1);
    relationshipCountById.set(rel.target, (relationshipCountById.get(rel.target) ?? 0) + 1);
  }

  const featuredCharacterIdSet = new Set(atlas.featuredCharacterIds);

  // Pre-compute "meaningful" characters: those with actual data worth viewing
  const meaningfulCharacterIdSet = new Set<string>();
  for (const character of atlas.characters) {
    if (
      featuredCharacterIdSet.has(character.id) ||
      character.showProfile !== null ||
      character.death !== null ||
      character.fatherId !== null ||
      character.motherId !== null ||
      character.spouseId !== null ||
      (relationshipCountById.get(character.id) ?? 0) > 1
    ) {
      meaningfulCharacterIdSet.add(character.id);
    }
  }

  return {
    ...atlas,
    featuredCharacterIdSet,
    featuredHouseIdSet: new Set(atlas.featuredHouseIds),
    charactersById: new Map(atlas.characters.map((character) => [character.id, character])),
    housesById: new Map(atlas.houses.map((house) => [house.id, house])),
    placesById: new Map(atlas.maps.places.map((place) => [place.id, place])),
    booksById: new Map(atlas.stories.books.map((book) => [book.id, book])),
    showEpisodesById: new Map(atlas.references.showEpisodes.map((episode) => [episode.id, episode])),
    relationshipCountById,
    meaningfulCharacterIdSet,
  };
}

function titleCase(value: string) {
  return value.replace(/\b\w/g, (char) => char.toUpperCase());
}

function hashColor(value: string, saturation = 62, lightness = 44) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) % 360;
  }
  return `hsl(${hash} ${saturation}% ${lightness}%)`;
}

export function getCharacter(atlas: AtlasStore, characterId: string | null | undefined) {
  return characterId ? atlas.charactersById.get(characterId) ?? null : null;
}

export function getHouse(atlas: AtlasStore, houseId: string | null | undefined) {
  return houseId ? atlas.housesById.get(houseId) ?? null : null;
}

function isDefined<T>(value: T | null | undefined): value is T {
  return value != null;
}

function uniqueById<T extends { id: string }>(items: Array<T | null | undefined>) {
  return Array.from(new Map(items.filter(isDefined).map((item) => [item.id, item])).values());
}

function sortByDisplayName(left: AtlasCharacter, right: AtlasCharacter) {
  return left.displayName.localeCompare(right.displayName);
}

function sortByHouseName(left: AtlasHouse, right: AtlasHouse) {
  return left.name.localeCompare(right.name);
}

export function getPlace(atlas: AtlasStore, placeId: string | null | undefined) {
  return placeId ? atlas.placesById.get(placeId) ?? null : null;
}

export function getBook(atlas: AtlasStore, bookId: string | null | undefined) {
  return bookId ? atlas.booksById.get(bookId) ?? null : null;
}

export function getShowEpisode(atlas: AtlasStore, episodeId: string | null | undefined) {
  return episodeId ? atlas.showEpisodesById.get(episodeId) ?? null : null;
}

export function getPrimaryHouse(atlas: AtlasStore, character: AtlasCharacter | null | undefined) {
  return getHouse(atlas, character?.allegianceHouseIds[0]);
}

export function getCharacterContinuities(character: AtlasCharacter | null | undefined) {
  return character?.continuities ?? [];
}

export function getCharacterShowProfile(character: AtlasCharacter | null | undefined) {
  return character?.showProfile ?? null;
}

export function getCharacterShowTimeline(character: AtlasCharacter | null | undefined) {
  return character?.showProfile?.timeline ?? [];
}

export function getHouseCadetBranches(atlas: AtlasStore, house: AtlasHouse | null | undefined) {
  return uniqueById((house?.cadetBranchIds ?? []).map((cadetBranchId) => getHouse(atlas, cadetBranchId))).sort(
    sortByHouseName,
  );
}

export function getHouseSwornMembers(atlas: AtlasStore, house: AtlasHouse | null | undefined) {
  return uniqueById((house?.swornMemberIds ?? []).map((memberId) => getCharacter(atlas, memberId))).sort(
    sortByDisplayName,
  );
}

export function getHouseFeaturedCharacters(atlas: AtlasStore, house: AtlasHouse | null | undefined) {
  if (!house) {
    return [];
  }

  const priorityByCharacterId = new Map<string, number>();
  const addCharacter = (characterId: string | null | undefined, priority: number) => {
    if (!characterId || !atlas.featuredCharacterIdSet.has(characterId)) {
      return;
    }

    const currentPriority = priorityByCharacterId.get(characterId);
    if (currentPriority === undefined || priority < currentPriority) {
      priorityByCharacterId.set(characterId, priority);
    }
  };

  addCharacter(house.currentLordId, 0);
  addCharacter(house.founderId, 1);
  addCharacter(house.heirId, 2);

  for (const relationship of atlas.relationships) {
    if (
      relationship.type !== "current-lord" &&
      relationship.type !== "founder" &&
      relationship.type !== "heir" &&
      relationship.type !== "sworn-member" &&
      relationship.type !== "allegiance"
    ) {
      continue;
    }

    const relatedCharacterId =
      relationship.source === house.id && relationship.target.startsWith("character:")
        ? relationship.target
        : relationship.target === house.id && relationship.source.startsWith("character:")
          ? relationship.source
          : null;

    if (!relatedCharacterId) {
      continue;
    }

    const priority =
      relationship.type === "current-lord"
        ? 0
        : relationship.type === "founder"
          ? 1
          : relationship.type === "heir"
            ? 2
            : relationship.type === "sworn-member"
              ? 3
              : 4;

    addCharacter(relatedCharacterId, priority);
  }

  return Array.from(priorityByCharacterId.entries())
    .map(([characterId, priority]) => ({
      character: getCharacter(atlas, characterId),
      priority,
    }))
    .filter((entry): entry is { character: AtlasCharacter; priority: number } => Boolean(entry.character))
    .sort((left, right) => left.priority - right.priority || sortByDisplayName(left.character, right.character))
    .map((entry) => entry.character);
}

export function getCharacterBooks(atlas: AtlasStore, character: AtlasCharacter | null | undefined) {
  return (character?.books ?? [])
    .map((bookId) => getBook(atlas, bookId))
    .filter((book): book is AtlasBook => Boolean(book));
}

export function getPathSegments(atlas: AtlasStore, characterId: string) {
  return atlas.maps.paths[characterId] ?? [];
}

export function getPointLabel(atlas: AtlasStore, point: AtlasPathPoint) {
  if (point.kind === "place") {
    return getPlace(atlas, point.placeId)?.name ?? point.rawKey;
  }

  return `${point.lat.toFixed(2)}, ${point.lng.toFixed(2)}`;
}

export function describeRange(
  atlas: AtlasStore,
  range: AtlasRange,
  referenceType: "chapters" | "episodes",
) {
  if (!range) {
    return null;
  }

  const items = atlas.references[referenceType];
  const start = items[range[0]];
  const end = items[range[1]];

  if (!start) {
    return null;
  }

  if (!end || start.id === end.id) {
    return start.title;
  }

  return `${start.title} to ${end.title}`;
}

export function summarizeTimelineSegment(atlas: AtlasStore, segment: AtlasPathSegment) {
  const chapterLabel = describeRange(atlas, segment.chapters, "chapters");
  const episodeLabel = describeRange(atlas, segment.episodes, "episodes");
  const pointLabel =
    segment.kind === "marker"
      ? getPointLabel(atlas, segment.location)
      : `${getPointLabel(atlas, segment.points[0])} to ${getPointLabel(atlas, segment.points[segment.points.length - 1])}`;

  return {
    chapterLabel,
    episodeLabel,
    pointLabel,
  };
}

/**
 * Augment the meaningful character set with enriched data.
 * Call this once after enriched data loads.
 */
export function augmentMeaningfulCharacters(
  atlas: AtlasStore,
  enrichedCharacterIds: Iterable<string>,
): void {
  for (const id of enrichedCharacterIds) {
    atlas.meaningfulCharacterIdSet.add(id);
  }
}

/**
 * Check if a character is considered "meaningful" — has any real data worth
 * showing (show profile, death, family links, enriched bio, relationships,
 * or is featured).
 */
export function isCharacterMeaningful(atlas: AtlasStore, character: AtlasCharacter): boolean {
  return atlas.meaningfulCharacterIdSet.has(character.id);
}

export function searchCharacters(
  atlas: AtlasStore,
  query: string,
  filterMode: CharacterFilterMode,
) {
  const normalized = query.trim().toLowerCase();

  // Build candidate list based on filter mode
  let candidateList: AtlasCharacter[];
  switch (filterMode) {
    case "featured":
      candidateList = atlas.characters.filter((c) => atlas.featuredCharacterIdSet.has(c.id));
      break;
    case "notable":
      candidateList = atlas.characters.filter((c) => atlas.meaningfulCharacterIdSet.has(c.id));
      break;
    case "all":
    default:
      candidateList = atlas.characters;
      break;
  }

  if (!normalized) {
    return candidateList;
  }

  return candidateList.filter((character) => {
    const houseNames = character.allegianceHouseIds
      .map((houseId) => getHouse(atlas, houseId)?.name)
      .filter((houseName): houseName is string => Boolean(houseName));
    const showHouseNames = Array.isArray(character.showProfile?.houseName)
      ? character.showProfile.houseName
      : character.showProfile?.houseName
        ? [character.showProfile.houseName]
        : [];
    const haystacks = [character.displayName, character.name, ...character.aliases, ...houseNames, ...showHouseNames];
    return haystacks.some((value) => value.toLowerCase().includes(normalized));
  });
}

/**
 * Search / filter places by name.
 */
export function searchPlaces(atlas: AtlasStore, query: string): AtlasPlace[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return atlas.maps.places;
  }
  return atlas.maps.places.filter(
    (place) =>
      place.name.toLowerCase().includes(normalized) ||
      (place.houseName?.toLowerCase().includes(normalized) ?? false),
  );
}

export function getRelatedCharacters(atlas: AtlasStore, character: AtlasCharacter) {
  const relations = [
    character.fatherId,
    character.motherId,
    character.spouseId,
  ]
    .map((characterId) => getCharacter(atlas, characterId))
    .filter(Boolean) as AtlasCharacter[];

  const houseMembers = atlas.relationships
    .filter(
      (relationship) =>
        relationship.type === "sworn-member" &&
        character.allegianceHouseIds.includes(relationship.source) &&
        atlas.featuredCharacterIdSet.has(relationship.target) &&
        relationship.target !== character.id,
    )
    .slice(0, 8)
    .map((relationship) => getCharacter(atlas, relationship.target))
    .filter(Boolean) as AtlasCharacter[];

  const graphRelations = atlas.relationships
    .filter(
      (relationship) =>
        relationship.source === character.id || relationship.target === character.id,
    )
    .map((relationship) =>
      relationship.source === character.id ? getCharacter(atlas, relationship.target) : getCharacter(atlas, relationship.source),
    )
    .filter((candidate): candidate is AtlasCharacter => candidate != null)
    .filter((candidate) => candidate.id !== character.id)
    .filter((candidate) => atlas.featuredCharacterIdSet.has(candidate.id))
    .slice(0, 12);

  return Array.from(new Map([...relations, ...graphRelations, ...houseMembers].map((item) => [item.id, item])).values());
}

function getRelationshipCategory(type: string): AtlasRelationshipLedgerEntry["category"] {
  if (["father", "mother", "parent", "parent-of", "sibling", "spouse"].includes(type)) {
    return "family";
  }

  if (
    [
      "allegiance",
      "cadet-branch",
      "current-lord",
      "founder",
      "guarded-by",
      "guardian-of",
      "heir",
      "overlord",
      "served-by",
      "serves",
      "sworn-member",
    ].includes(type)
  ) {
    return "loyalty";
  }

  if (["abducted", "abducted-by", "killed", "killed-by"].includes(type)) {
    return "conflict";
  }

  return "network";
}

export function getCharacterRelationshipLedger(atlas: AtlasStore, character: AtlasCharacter) {
  const seenEntries = new Set<string>();

  return atlas.relationships
    .filter((relationship) => relationship.source === character.id || relationship.target === character.id)
    .map((relationship): AtlasRelationshipLedgerEntry | null => {
      const direction = relationship.source === character.id ? "outgoing" : "incoming";
      const targetId = direction === "outgoing" ? relationship.target : relationship.source;
      const targetCharacter = getCharacter(atlas, targetId);

      if (targetCharacter) {
        return {
          category: getRelationshipCategory(relationship.type),
          direction,
          id: relationship.id,
          label: titleCase(relationship.label),
          target: {
            id: targetCharacter.id,
            kind: "character",
            subtitle: getPrimaryHouse(atlas, targetCharacter)?.name ?? targetCharacter.culture ?? targetCharacter.gender,
            title: targetCharacter.displayName,
            url: targetCharacter.sourceUrl,
          },
          type: relationship.type,
        };
      }

      const targetHouse = getHouse(atlas, targetId);
      if (!targetHouse) {
        return null;
      }

      return {
        category: getRelationshipCategory(relationship.type),
        direction,
        id: relationship.id,
        label: titleCase(relationship.label),
        target: {
          id: targetHouse.id,
          kind: "house",
          subtitle: targetHouse.region,
          title: targetHouse.name,
          url: targetHouse.sourceUrl,
        },
        type: relationship.type,
      };
    })
    .filter((entry): entry is AtlasRelationshipLedgerEntry => entry !== null)
    .filter((entry) => {
      const dedupeKey = `${entry.type}:${entry.target.id}`;
      if (seenEntries.has(dedupeKey)) {
        return false;
      }

      seenEntries.add(dedupeKey);
      return true;
    })
    .sort(
      (left, right) =>
        left.category.localeCompare(right.category) ||
        left.target.title.localeCompare(right.target.title) ||
        left.label.localeCompare(right.label),
    );
}

export function buildGraphElements(atlas: AtlasStore, selectedCharacterId: string): ElementDefinition[] {
  const selectedCharacter = getCharacter(atlas, selectedCharacterId);
  if (!selectedCharacter) {
    return [];
  }

  const elements: ElementDefinition[] = [];
  const seenNodes = new Set<string>();
  const seenEdges = new Set<string>();

  const addNode = (id: string) => {
    if (seenNodes.has(id)) {
      return;
    }

    const character = getCharacter(atlas, id);
    if (character) {
      seenNodes.add(id);
      elements.push({
        classes: id === selectedCharacterId ? "selected character" : "character",
        data: {
          accent: getPrimaryHouse(atlas, character)?.name ?? character.displayName,
          id,
          kind: "character",
          label: character.displayName,
          subtitle: getPrimaryHouse(atlas, character)?.name ?? character.culture ?? character.gender,
        },
      });
      return;
    }

    const house = getHouse(atlas, id);
    if (house) {
      seenNodes.add(id);
      elements.push({
        classes: atlas.featuredHouseIdSet.has(id) ? "featured house" : "house",
        data: {
          accent: house.name,
          id,
          kind: "house",
          label: house.name,
          subtitle: house.region,
        },
      });
    }
  };

  const addEdge = (relationship: AtlasRelationship) => {
    if (seenEdges.has(relationship.id)) {
      return;
    }

    seenEdges.add(relationship.id);
    addNode(relationship.source);
    addNode(relationship.target);
    elements.push({
      classes: relationship.type,
      data: {
        id: relationship.id,
        label: titleCase(relationship.label),
        source: relationship.source,
        target: relationship.target,
      },
    });
  };

  addNode(selectedCharacterId);

  const directRelationships = atlas.relationships.filter(
    (relationship) =>
      relationship.source === selectedCharacterId || relationship.target === selectedCharacterId,
  );

  directRelationships.forEach(addEdge);

  for (const houseId of selectedCharacter.allegianceHouseIds) {
    addNode(houseId);

    atlas.relationships
      .filter(
        (relationship) =>
          (relationship.source === houseId || relationship.target === houseId) &&
          (relationship.type === "current-lord" ||
            relationship.type === "overlord" ||
            relationship.type === "sworn-member" ||
            relationship.type === "heir"),
      )
      .slice(0, 12)
      .forEach(addEdge);
  }

  for (const relatedCharacter of getRelatedCharacters(atlas, selectedCharacter)) {
    addNode(relatedCharacter.id);

    atlas.relationships
      .filter(
        (relationship) =>
          (relationship.source === relatedCharacter.id || relationship.target === relatedCharacter.id) &&
          (relationship.source === selectedCharacterId || relationship.target === selectedCharacterId),
      )
      .forEach(addEdge);
  }

  return elements;
}

export function getCharacterAccent(atlas: AtlasStore, character: AtlasCharacter) {
  return hashColor(getPrimaryHouse(atlas, character)?.name ?? character.displayName, 70, 42);
}
