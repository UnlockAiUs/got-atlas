import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outputPath = path.join(rootDir, "public", "data", "atlas.json");

const ICE_AND_FIRE_BASE = "https://anapioficeandfire.com/api";
const TVMAZE_CAST_URL = "https://api.tvmaze.com/shows/82/cast";
const QUARTERMAESTER_OVERLAYS_URL = "https://quartermaester.info/ASoIaF-overlays.js";
const GOT_TV_CHARACTERS_URL =
  "https://raw.githubusercontent.com/jeffreylancaster/game-of-thrones/master/data/characters.json";
const GOT_TV_EPISODES_URL =
  "https://raw.githubusercontent.com/jeffreylancaster/game-of-thrones/master/data/episodes.json";
const GOT_TV_OPENING_LOCATIONS_URL =
  "https://raw.githubusercontent.com/jeffreylancaster/game-of-thrones/master/data/opening-locations.json";
const GOT_TV_LOCATIONS_URL =
  "https://raw.githubusercontent.com/jeffreylancaster/game-of-thrones/master/data/locations.json";

const CHARACTER_ALIAS_OVERRIDES = {
  "Aegon Targaryen": ["Young Griff"],
  "Asha Greyjoy": ["Yara Greyjoy"],
  "Bran Stark": ["Brandon Stark"],
  "Cersei Lannister": ["Queen Cersei Lannister"],
  "Eddard Stark": ["Ned Stark", "Lord Eddard Stark"],
  "Jaime Lannister": ["Ser Jaime Lannister"],
  "Jeor Mormont": ["Lord Commander Jeor Mormont"],
  "Jorah Mormont": ["Ser Jorah Mormont"],
  "Petyr Baelish": ["Littlefinger", "Lord Petyr Baelish"],
  "Robert Baratheon": ["King Robert Baratheon"],
};

const QUARTERMAESTER_CHARACTER_NAMES = {
  aegon: ["Aegon Targaryen", "Young Griff"],
  arianne: ["Arianne Martell"],
  arya: ["Arya Stark"],
  asha: ["Asha Greyjoy", "Yara Greyjoy"],
  bran: ["Bran Stark", "Brandon Stark"],
  brienne: ["Brienne of Tarth"],
  catelyn: ["Catelyn Stark"],
  cersei: ["Cersei Lannister"],
  daenerys: ["Daenerys Targaryen"],
  davos: ["Davos Seaworth"],
  eddard: ["Eddard Stark", "Ned Stark"],
  jaime: ["Jaime Lannister"],
  joffrey: ["Joffrey Baratheon"],
  jon: ["Jon Snow"],
  littlefinger: ["Petyr Baelish", "Littlefinger"],
  myrcella: ["Myrcella Baratheon"],
  renly: ["Renly Baratheon"],
  rickon: ["Rickon Stark"],
  robb: ["Robb Stark"],
  robert: ["Robert Baratheon"],
  samwell: ["Samwell Tarly", "Sam Tarly"],
  sansa: ["Sansa Stark"],
  stannis: ["Stannis Baratheon"],
  theon: ["Theon Greyjoy"],
  tyrion: ["Tyrion Lannister"],
  tywin: ["Tywin Lannister"],
  victarion: ["Victarion Greyjoy"],
};

const HONORIFICS = [
  "captain",
  "commander",
  "king",
  "khaleesi",
  "lady",
  "lord",
  "master",
  "maester",
  "prince",
  "princess",
  "queen",
  "ser",
  "septa",
  "septon",
];

function decodeValue(value) {
  return decodeURIComponent(String(value ?? ""))
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeName(value) {
  return decodeValue(value)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9'\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripHonorifics(value) {
  return normalizeName(value)
    .split(" ")
    .filter((part) => !HONORIFICS.includes(part))
    .join(" ")
    .trim();
}

function normalizeHouseName(value) {
  const normalized = normalizeName(value);
  const withoutBranch = normalized.replace(/\sof\s.+$/, "").trim();
  return Array.from(new Set([normalized, withoutBranch].filter(Boolean)));
}

function extractNumericId(url) {
  const match = String(url ?? "").match(/\/(\d+)$/);
  return match?.[1] ?? "";
}

function makeEntityId(kind, rawId) {
  return `${kind}:${rawId}`;
}

function getDisplayName(character, numericId) {
  if (character.name?.trim()) {
    return character.name.trim();
  }

  const alias = character.aliases.find((value) => value?.trim());
  if (alias) {
    return alias.trim();
  }

  return `Unnamed Character ${numericId}`;
}

function buildNameCandidates(name, aliases = []) {
  const candidates = new Set();
  const allValues = [name, ...aliases].filter(Boolean);

  for (const value of allValues) {
    const normalized = normalizeName(value);
    const stripped = stripHonorifics(value);
    if (normalized) {
      candidates.add(normalized);
    }
    if (stripped) {
      candidates.add(stripped);
    }
  }

  return Array.from(candidates);
}

function rangeOrNull(value) {
  if (typeof value === "number") {
    return [value, value];
  }

  if (Array.isArray(value)) {
    const start = typeof value[0] === "number" ? value[0] : null;
    const end = typeof value[1] === "number" ? value[1] : start;
    return start === null ? null : [start, end ?? start];
  }

  return null;
}

function hashString(value) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) % 360;
  }
  return hash;
}

function createGeneratedPortrait(name, accentSeed) {
  const hue = hashString(`${name}:${accentSeed}`);
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "?";

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 720" role="img" aria-label="${name}">
      <defs>
        <linearGradient id="sky" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="hsl(${hue} 62% 44%)" />
          <stop offset="100%" stop-color="hsl(${(hue + 44) % 360} 58% 18%)" />
        </linearGradient>
      </defs>
      <rect width="600" height="720" fill="url(#sky)" rx="32" />
      <circle cx="300" cy="248" r="126" fill="rgba(255,255,255,0.15)" />
      <path d="M168 610c18-104 92-178 132-178s114 74 132 178" fill="rgba(255,255,255,0.14)" />
      <circle cx="300" cy="242" r="84" fill="rgba(255,255,255,0.18)" />
      <text x="300" y="660" fill="rgba(255,255,255,0.92)" font-size="108" font-weight="700" text-anchor="middle" font-family="Georgia, serif">${initials}</text>
      <text x="300" y="78" fill="rgba(255,255,255,0.82)" font-size="28" text-anchor="middle" font-family="Georgia, serif">Generated portrait fallback</text>
    </svg>
  `.trim();

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

const imageAvailabilityCache = new Map();

async function isReachableImageUrl(url) {
  if (!url) {
    return false;
  }

  const cached = imageAvailabilityCache.get(url);
  if (cached !== undefined) {
    return cached;
  }

  const request = async (method) => {
    try {
      const response = await fetch(url, { method, redirect: "follow" });
      return response.ok;
    } catch {
      return false;
    }
  };

  let isReachable = await request("HEAD");
  if (!isReachable) {
    isReachable = await request("GET");
  }

  imageAvailabilityCache.set(url, isReachable);
  return isReachable;
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }
  return response.json();
}

async function fetchText(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }
  return response.text();
}

async function fetchAllPages(resource) {
  const results = [];
  let page = 1;

  while (true) {
    const url = `${ICE_AND_FIRE_BASE}/${resource}?page=${page}&pageSize=50`;
    const items = await fetchJson(url);
    if (!Array.isArray(items) || items.length === 0) {
      break;
    }

    results.push(...items);
    if (items.length < 50) {
      break;
    }
    page += 1;
  }

  return results;
}

async function fetchQuartermaesterData() {
  const source = await fetchText(QUARTERMAESTER_OVERLAYS_URL);
  const context = {
    google: {
      maps: {
        LatLng: function LatLng(lat, lng) {
          return { lat, lng };
        },
      },
    },
  };

  vm.createContext(context);
  vm.runInContext(source, context);

  return {
    chapters: context.chapters,
    episodes: context.episodes,
    locations: context.locations,
    regions: context.regions,
    nobility: context.nobility,
    novellas: context.novellas,
    paths: context.paths,
  };
}

function buildTvMazeLookup(castEntries) {
  const lookup = new Map();

  for (const entry of castEntries) {
    const candidates = buildNameCandidates(entry.character?.name ?? "", []);
    for (const candidate of candidates) {
      if (!lookup.has(candidate)) {
        lookup.set(candidate, entry);
      }
    }
  }

  return lookup;
}

function buildCharacterLookup(characters) {
  const lookup = new Map();

  for (const character of characters) {
    registerCharacterLookup(lookup, character);
  }

  return lookup;
}

function matchTvMazeEntry(character, tvMazeLookup) {
  const overrideAliases = CHARACTER_ALIAS_OVERRIDES[character.displayName] ?? [];
  const candidates = buildNameCandidates(character.displayName, [
    ...character.aliases,
    ...overrideAliases,
  ]);

  for (const candidate of candidates) {
    const match = tvMazeLookup.get(candidate);
    if (match) {
      return match;
    }
  }

  return null;
}

function buildHouseImageLookup(nobility) {
  const lookup = new Map();

  for (const item of nobility) {
    if (!item.wikiKey || !item.img) {
      continue;
    }

    const houseName = decodeValue(item.wikiKey);
    for (const candidate of normalizeHouseName(houseName)) {
      if (!lookup.has(candidate)) {
        lookup.set(candidate, {
          houseName,
          imageUrl: item.img,
          wikiKey: item.wikiKey,
        });
      }
    }
  }

  return lookup;
}

function resolveHouseImage(houseName, houseLookup) {
  for (const candidate of normalizeHouseName(houseName)) {
    const match = houseLookup.get(candidate);
    if (match) {
      return match;
    }
  }
  return null;
}

function buildHouseLookup(houses) {
  const lookup = new Map();

  for (const house of houses) {
    for (const candidate of normalizeHouseName(house.name)) {
      if (!lookup.has(candidate)) {
        lookup.set(candidate, house.id);
      }
    }
  }

  return lookup;
}

function resolveHouseIdFromName(houseName, houseLookup) {
  if (!houseName) {
    return null;
  }

  for (const candidate of normalizeHouseName(houseName)) {
    const match = houseLookup.get(candidate);
    if (match) {
      return match;
    }
  }

  return null;
}

function ensureArray(value) {
  if (Array.isArray(value)) {
    return value.filter(Boolean);
  }

  if (typeof value === "string" && value.trim()) {
    return [value.trim()];
  }

  return [];
}

function addUnique(list, value) {
  if (value && !list.includes(value)) {
    list.push(value);
  }
}

function addManyUnique(list, values) {
  for (const value of values) {
    addUnique(list, value);
  }
}

function registerCharacterLookup(lookup, character) {
  const aliases = ensureArray(character.aliases);
  const displayName = character.displayName ?? character.name ?? "";
  const overrideAliases = CHARACTER_ALIAS_OVERRIDES[displayName] ?? [];

  for (const candidate of buildNameCandidates(displayName, [...aliases, ...overrideAliases])) {
    if (!lookup.has(candidate)) {
      lookup.set(candidate, character.id);
    }
  }
}

function resolveCharacterIdByName(name, lookup) {
  for (const candidate of buildNameCandidates(name, [])) {
    const match = lookup.get(candidate);
    if (match) {
      return match;
    }
  }

  return null;
}

function toAbsoluteUrl(baseUrl, value) {
  if (!value) {
    return null;
  }

  return String(value).startsWith("http") ? value : `${baseUrl}${value}`;
}

function slugify(value) {
  return normalizeName(value)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "unknown";
}

function describeWeaponValues(value) {
  const items = ensureArray(value);
  const labels = [];

  for (const item of items) {
    if (typeof item === "string") {
      labels.push(item);
      continue;
    }

    if (!item || typeof item !== "object") {
      continue;
    }

    const action = typeof item.action === "string" ? item.action.trim() : "";
    const name = typeof item.name === "string" ? item.name.trim() : "";

    if (action && name) {
      labels.push(`${action} ${name}`);
      continue;
    }

    if (name) {
      labels.push(name);
      continue;
    }

    if (action) {
      labels.push(action);
    }
  }

  return labels;
}

function describeMarriageValue(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return [];
  }

  const parts = [];
  const type = typeof value.type === "string" ? value.type.trim() : "";
  const partner = typeof value.to === "string" ? value.to.trim() : "";

  if (type) {
    parts.push(type);
  }

  if (partner) {
    parts.push(`to ${partner}`);
  }

  if (value.consummated === true) {
    parts.push("consummated");
  }

  return parts.length > 0 ? [parts.join(" ")] : [];
}

function describeSexValue(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return [];
  }

  const parts = [];
  const type = typeof value.type === "string" ? value.type.trim() : "";
  const partners = ensureArray(value.with);

  if (type) {
    parts.push(type);
  }

  if (partners.length > 0) {
    parts.push(`with ${partners.join(", ")}`);
  }

  return parts.length > 0 ? [parts.join(" ")] : [];
}

function collectSceneCharacterEvents(sceneCharacterData) {
  const events = [];

  for (const weapon of describeWeaponValues(sceneCharacterData?.weapon)) {
    events.push(`Weapon: ${weapon}`);
  }

  for (const marriage of describeMarriageValue(sceneCharacterData?.married)) {
    events.push(`Marriage: ${marriage}`);
  }

  for (const sex of describeSexValue(sceneCharacterData?.sex)) {
    events.push(`Sex: ${sex}`);
  }

  if (sceneCharacterData?.born === true) {
    events.push("Birth");
  }

  if (typeof sceneCharacterData?.mannerOfDeath === "string" && sceneCharacterData.mannerOfDeath.trim()) {
    events.push(`Death: ${sceneCharacterData.mannerOfDeath.trim()}`);
  }

  for (const killer of ensureArray(sceneCharacterData?.killedBy)) {
    events.push(`Killed by: ${killer}`);
  }

  return events;
}

function buildShowProfile(showCharacter) {
  return {
    actorLink: toAbsoluteUrl("https://www.imdb.com", showCharacter.actorLink),
    actorName: showCharacter.actorName ?? null,
    characterLink: toAbsoluteUrl("https://www.imdb.com", showCharacter.characterLink),
    episodeCount: 0,
    firstEpisodeId: null,
    houseName: showCharacter.houseName ?? null,
    imageSourceUrl: showCharacter.characterImageFull ?? showCharacter.characterImageThumb ?? null,
    lastEpisodeId: null,
    locations: [],
    nickname: showCharacter.nickname ?? null,
    openingLocations: [],
    royal: Boolean(showCharacter.royal),
    sceneCount: 0,
    subLocations: [],
    timeline: [],
  };
}

function createShowOnlyCharacter(showCharacter, houseLookup) {
  const displayName = showCharacter.characterName;
  const houseId = resolveHouseIdFromName(showCharacter.houseName, houseLookup);
  const imageUrl = showCharacter.characterImageFull ?? showCharacter.characterImageThumb ?? null;
  const id = makeEntityId("character", `show:${slugify(displayName)}`);

  return {
    aliases: ensureArray([showCharacter.nickname]),
    allegianceHouseIds: houseId ? [houseId] : [],
    birth: null,
    books: [],
    continuities: ["show"],
    culture: null,
    death: null,
    displayName,
    fatherId: null,
    gender: "Unknown",
    id,
    image: imageUrl
      ? {
          kind: "external",
          sourceLabel: "IMDb / jeffreylancaster dataset",
          sourceUrl: toAbsoluteUrl("https://www.imdb.com", showCharacter.characterLink),
          status: "available",
          url: imageUrl,
        }
      : {
          kind: "generated",
          sourceLabel: "Local SVG generator",
          sourceUrl: null,
          status: "generated",
          url: createGeneratedPortrait(displayName, showCharacter.houseName ?? displayName),
        },
    motherId: null,
    name: displayName,
    playedBy: ensureArray([showCharacter.actorName]),
    povBooks: [],
    showProfile: buildShowProfile(showCharacter),
    sourceUrl: toAbsoluteUrl("https://www.imdb.com", showCharacter.characterLink) ?? GOT_TV_CHARACTERS_URL,
    spouseId: null,
    titles: [],
    tvSeries: [],
  };
}

function createSceneOnlyCharacter(sceneCharacterName) {
  return {
    aliases: [],
    allegianceHouseIds: [],
    birth: null,
    books: [],
    continuities: ["show"],
    culture: null,
    death: null,
    displayName: sceneCharacterName,
    fatherId: null,
    gender: "Unknown",
    id: makeEntityId("character", `show-scene:${slugify(sceneCharacterName)}`),
    image: {
      kind: "generated",
      sourceLabel: "Local SVG generator",
      sourceUrl: null,
      status: "generated",
      url: createGeneratedPortrait(sceneCharacterName, sceneCharacterName),
    },
    motherId: null,
    name: sceneCharacterName,
    playedBy: [],
    povBooks: [],
    showProfile: {
      actorLink: null,
      actorName: null,
      characterLink: null,
      episodeCount: 0,
      firstEpisodeId: null,
      houseName: null,
      imageSourceUrl: null,
      lastEpisodeId: null,
      locations: [],
      nickname: null,
      openingLocations: [],
      royal: false,
      sceneCount: 0,
      subLocations: [],
      timeline: [],
    },
    sourceUrl: GOT_TV_EPISODES_URL,
    spouseId: null,
    titles: [],
    tvSeries: [],
  };
}

function normalizePathPoint(point) {
  if (typeof point === "string") {
    return { kind: "place", placeId: makeEntityId("place", point), rawKey: point };
  }

  if (Array.isArray(point) && point.length === 2) {
    return { kind: "coord", lat: point[0], lng: point[1] };
  }

  return null;
}

function normalizePathSegment(segment) {
  const normalized = {
    chapters: rangeOrNull(segment.chapters),
    color: segment.line ?? null,
    episodes: rangeOrNull(segment.episodes),
    icon: segment.icon ?? null,
    kind: "marker",
  };

  if (typeof segment.key === "string") {
    return {
      ...normalized,
      kind: "marker",
      location: { kind: "place", placeId: makeEntityId("place", segment.key), rawKey: segment.key },
    };
  }

  if (Array.isArray(segment.coord) && segment.coord.length === 2) {
    return {
      ...normalized,
      kind: "marker",
      location: { kind: "coord", lat: segment.coord[0], lng: segment.coord[1] },
    };
  }

  if (Array.isArray(segment.path)) {
    return {
      ...normalized,
      kind: "line",
      points: segment.path.map(normalizePathPoint).filter(Boolean),
    };
  }

  return null;
}

function collectRelationship(relationships, source, target, type, label) {
  if (!source || !target || source === target) {
    return;
  }

  const id = `${type}:${source}->${target}`;
  if (!relationships.has(id)) {
    relationships.set(id, {
      id,
      label,
      source,
      target,
      type,
    });
  }
}

function collectRelationshipFromNames(relationships, sourceId, targetNames, type, label, characterLookup) {
  for (const targetName of ensureArray(targetNames)) {
    const targetId = resolveCharacterIdByName(targetName, characterLookup);
    collectRelationship(relationships, sourceId, targetId, type, label);
  }
}

async function main() {
  const [
    charactersRaw,
    housesRaw,
    booksRaw,
    castRaw,
    quartermaester,
    showCharactersPayload,
    showEpisodesPayload,
    showOpeningLocationsPayload,
    showLocationsPayload,
  ] = await Promise.all([
    fetchAllPages("characters"),
    fetchAllPages("houses"),
    fetchJson(`${ICE_AND_FIRE_BASE}/books`),
    fetchJson(TVMAZE_CAST_URL),
    fetchQuartermaesterData(),
    fetchJson(GOT_TV_CHARACTERS_URL),
    fetchJson(GOT_TV_EPISODES_URL),
    fetchJson(GOT_TV_OPENING_LOCATIONS_URL),
    fetchJson(GOT_TV_LOCATIONS_URL),
  ]);

  const houseImageLookup = buildHouseImageLookup(quartermaester.nobility);

  const houses = housesRaw
    .map((house) => {
      const numericId = extractNumericId(house.url);
      const id = makeEntityId("house", numericId);
      const image = resolveHouseImage(house.name, houseImageLookup);

      return {
        id,
        aliases: [],
        ancestralWeapons: house.ancestralWeapons.filter(Boolean),
        cadetBranchIds: house.cadetBranches
          .map(extractNumericId)
          .filter(Boolean)
          .map((value) => makeEntityId("house", value)),
        coatOfArms: house.coatOfArms,
        coatOfArmsImageUrl: image?.imageUrl ?? null,
        currentLordId: extractNumericId(house.currentLord)
          ? makeEntityId("character", extractNumericId(house.currentLord))
          : null,
        diedOut: house.diedOut || null,
        founded: house.founded || null,
        founderId: extractNumericId(house.founder)
          ? makeEntityId("character", extractNumericId(house.founder))
          : null,
        heirId: extractNumericId(house.heir)
          ? makeEntityId("character", extractNumericId(house.heir))
          : null,
        name: house.name,
        overlordId: extractNumericId(house.overlord)
          ? makeEntityId("house", extractNumericId(house.overlord))
          : null,
        region: house.region || "Unknown",
        seats: house.seats.filter(Boolean),
        sourceUrl: house.url,
        swornMemberIds: house.swornMembers
          .map(extractNumericId)
          .filter(Boolean)
          .map((value) => makeEntityId("character", value)),
        titles: house.titles.filter(Boolean),
        words: house.words || null,
      };
    })
    .sort((left, right) => left.name.localeCompare(right.name));

  const houseLookup = buildHouseLookup(houses);
  const housesById = new Map(houses.map((house) => [house.id, house]));
  const tvMazeLookup = buildTvMazeLookup(castRaw);

  const characters = charactersRaw
    .map((character) => {
      const numericId = extractNumericId(character.url);
      const displayName = getDisplayName(character, numericId);
      const id = makeEntityId("character", numericId);

      return {
        aliases: character.aliases.filter(Boolean),
        allegianceHouseIds: character.allegiances
          .map(extractNumericId)
          .filter(Boolean)
          .map((value) => makeEntityId("house", value)),
        birth: character.born || null,
        books: character.books
          .map(extractNumericId)
          .filter(Boolean)
          .map((value) => makeEntityId("book", value)),
        continuities:
          character.tvSeries.length > 0 || character.playedBy.length > 0 ? ["books", "show"] : ["books"],
        culture: character.culture || null,
        death: character.died || null,
        displayName,
        fatherId: extractNumericId(character.father)
          ? makeEntityId("character", extractNumericId(character.father))
          : null,
        gender: character.gender || "Unknown",
        id,
        image: null,
        motherId: extractNumericId(character.mother)
          ? makeEntityId("character", extractNumericId(character.mother))
          : null,
        name: character.name || "",
        playedBy: character.playedBy.filter(Boolean),
        povBooks: character.povBooks
          .map(extractNumericId)
          .filter(Boolean)
          .map((value) => makeEntityId("book", value)),
        showProfile: null,
        sourceUrl: character.url,
        spouseId: extractNumericId(character.spouse)
          ? makeEntityId("character", extractNumericId(character.spouse))
          : null,
        titles: character.titles.filter(Boolean),
        tvSeries: character.tvSeries.filter(Boolean),
      };
    })
    .sort((left, right) => left.displayName.localeCompare(right.displayName));

  const charactersById = new Map(characters.map((character) => [character.id, character]));
  const characterLookup = buildCharacterLookup(characters);

  const showCharacters = showCharactersPayload.characters ?? [];
  const showEpisodes = (showEpisodesPayload.episodes ?? []).map((episode, index) => ({
    airDate: episode.episodeAirDate,
    description: episode.episodeDescription,
    id: `show-episode:s${episode.seasonNum}e${String(episode.episodeNum).padStart(2, "0")}`,
    index,
    openingSequenceLocations: ensureArray(episode.openingSequenceLocations),
    sceneCount: ensureArray(episode.scenes).length,
    seasonNum: episode.seasonNum,
    sourceUrl: toAbsoluteUrl("https://www.imdb.com", episode.episodeLink) ?? GOT_TV_EPISODES_URL,
    title: episode.episodeTitle,
    tvEpisodeNum: episode.episodeNum,
  }));

  let showOnlyCharactersAdded = 0;
  let sceneOnlyCharactersAdded = 0;

  const ensureShowProfile = (character) => {
    if (!character.showProfile) {
      character.showProfile = {
        actorLink: null,
        actorName: null,
        characterLink: null,
        episodeCount: 0,
        firstEpisodeId: null,
        houseName: null,
        imageSourceUrl: null,
        lastEpisodeId: null,
        locations: [],
        nickname: null,
        openingLocations: [],
        royal: false,
        sceneCount: 0,
        subLocations: [],
        timeline: [],
      };
    }

    return character.showProfile;
  };

  for (const showCharacter of showCharacters) {
    let characterId = resolveCharacterIdByName(showCharacter.characterName, characterLookup);
    let character = characterId ? charactersById.get(characterId) ?? null : null;

    if (!character) {
      character = createShowOnlyCharacter(showCharacter, houseLookup);
      showOnlyCharactersAdded += 1;
      characters.push(character);
      charactersById.set(character.id, character);
      registerCharacterLookup(characterLookup, character);
      characterId = character.id;
    }

    const showProfile = ensureShowProfile(character);
    const nextShowProfile = buildShowProfile(showCharacter);
    character.showProfile = {
      ...showProfile,
      ...nextShowProfile,
      timeline: showProfile.timeline,
    };

    const houseId = resolveHouseIdFromName(showCharacter.houseName, houseLookup);
    if (houseId) {
      addUnique(character.allegianceHouseIds, houseId);
    }

    addUnique(character.continuities, "show");
    addUnique(character.aliases, showCharacter.nickname ?? null);
    addManyUnique(character.playedBy, ensureArray([showCharacter.actorName]));
  }

  const showTimelineByCharacter = new Map();

  for (const episode of showEpisodesPayload.episodes ?? []) {
    const showEpisodeId = `show-episode:s${episode.seasonNum}e${String(episode.episodeNum).padStart(2, "0")}`;
    const openingLocations = ensureArray(episode.openingSequenceLocations);

    for (const scene of ensureArray(episode.scenes)) {
      const sceneCharacterDataById = new Map();
      const sceneCharacterIds = [];

      for (const sceneCharacter of ensureArray(scene.characters)) {
        let characterId = resolveCharacterIdByName(sceneCharacter.name, characterLookup);

        if (!characterId) {
          const sceneOnlyCharacter = createSceneOnlyCharacter(sceneCharacter.name);
          sceneOnlyCharactersAdded += 1;
          characters.push(sceneOnlyCharacter);
          charactersById.set(sceneOnlyCharacter.id, sceneOnlyCharacter);
          registerCharacterLookup(characterLookup, sceneOnlyCharacter);
          characterId = sceneOnlyCharacter.id;
        }

        sceneCharacterIds.push(characterId);
        sceneCharacterDataById.set(characterId, sceneCharacter);
      }

      for (const characterId of Array.from(new Set(sceneCharacterIds))) {
        const character = charactersById.get(characterId);
        if (!character) {
          continue;
        }

        addUnique(character.continuities, "show");
        addUnique(character.tvSeries, `Season ${episode.seasonNum}`);

        const showProfile = ensureShowProfile(character);
        const timelineByEpisode = showTimelineByCharacter.get(characterId) ?? new Map();
        showTimelineByCharacter.set(characterId, timelineByEpisode);

        const currentTimelineEntry =
          timelineByEpisode.get(showEpisodeId) ?? {
            episodeId: showEpisodeId,
            episodeAirDate: episode.episodeAirDate,
            episodeDescription: episode.episodeDescription,
            episodeTitle: episode.episodeTitle,
            events: new Set(),
            flags: new Set(),
            index: showEpisodes.find((item) => item.id === showEpisodeId)?.index ?? 0,
            locations: new Set(),
            openingLocations: new Set(openingLocations),
            sceneCount: 0,
            seasonNum: episode.seasonNum,
            subLocations: new Set(),
            tvEpisodeNum: episode.episodeNum,
          };

        currentTimelineEntry.sceneCount += 1;
        if (scene.location) {
          currentTimelineEntry.locations.add(scene.location);
        }
        if (scene.altLocation) {
          currentTimelineEntry.locations.add(scene.altLocation);
        }
        if (scene.subLocation) {
          currentTimelineEntry.subLocations.add(scene.subLocation);
        }
        if (scene.flashback) {
          currentTimelineEntry.flags.add("Flashback");
        }
        if (scene.greensight) {
          currentTimelineEntry.flags.add("Greensight");
        }
        if (scene.warg) {
          currentTimelineEntry.flags.add("Warg");
        }

        const sceneCharacterData = sceneCharacterDataById.get(characterId);
        for (const eventLabel of collectSceneCharacterEvents(sceneCharacterData)) {
          currentTimelineEntry.events.add(eventLabel);
        }

        timelineByEpisode.set(showEpisodeId, currentTimelineEntry);
        showProfile.openingLocations = Array.from(
          new Set([...showProfile.openingLocations, ...openingLocations]),
        );
      }
    }
  }

  for (const [characterId, timelineByEpisode] of showTimelineByCharacter.entries()) {
    const character = charactersById.get(characterId);
    if (!character) {
      continue;
    }

    const showProfile = ensureShowProfile(character);
    const timeline = Array.from(timelineByEpisode.values())
      .sort((left, right) => left.index - right.index)
      .map((entry) => ({
        episodeAirDate: entry.episodeAirDate,
        episodeDescription: entry.episodeDescription,
        episodeId: entry.episodeId,
        episodeTitle: entry.episodeTitle,
        events: Array.from(entry.events),
        flags: Array.from(entry.flags),
        locations: Array.from(entry.locations),
        openingLocations: Array.from(entry.openingLocations),
        sceneCount: entry.sceneCount,
        seasonNum: entry.seasonNum,
        subLocations: Array.from(entry.subLocations),
        tvEpisodeNum: entry.tvEpisodeNum,
      }));

    showProfile.timeline = timeline;
    showProfile.episodeCount = timeline.length;
    showProfile.sceneCount = timeline.reduce((sum, entry) => sum + entry.sceneCount, 0);
    showProfile.locations = Array.from(new Set(timeline.flatMap((entry) => entry.locations))).sort();
    showProfile.subLocations = Array.from(new Set(timeline.flatMap((entry) => entry.subLocations))).sort();
    showProfile.firstEpisodeId = timeline[0]?.episodeId ?? null;
    showProfile.lastEpisodeId = timeline[timeline.length - 1]?.episodeId ?? null;
  }

  for (const showCharacter of showCharacters) {
    const sourceId = resolveCharacterIdByName(showCharacter.characterName, characterLookup);
    const sourceCharacter = sourceId ? charactersById.get(sourceId) ?? null : null;
    if (!sourceCharacter) {
      continue;
    }

    const parentIds = ensureArray(showCharacter.parents)
      .map((name) => resolveCharacterIdByName(name, characterLookup))
      .filter(Boolean);

    for (const parentId of parentIds) {
      const parentCharacter = charactersById.get(parentId);
      if (parentCharacter?.gender === "Male" && !sourceCharacter.fatherId) {
        sourceCharacter.fatherId = parentId;
      }
      if (parentCharacter?.gender === "Female" && !sourceCharacter.motherId) {
        sourceCharacter.motherId = parentId;
      }
    }

    const spouseId = resolveCharacterIdByName(ensureArray(showCharacter.marriedEngaged)[0], characterLookup);
    if (spouseId && !sourceCharacter.spouseId) {
      sourceCharacter.spouseId = spouseId;
    }
  }

  for (const character of characters) {
    const tvMazeEntry = matchTvMazeEntry(character, tvMazeLookup);
    const primaryHouse = housesById.get(character.allegianceHouseIds[0]);
    const accentSeed = primaryHouse?.name ?? character.displayName;

    if (tvMazeEntry?.character?.image?.original || tvMazeEntry?.person?.image?.original) {
      character.image = {
        kind: "external",
        sourceLabel: "TVMaze",
        sourceUrl: tvMazeEntry.character.url,
        status: "available",
        url: tvMazeEntry.character.image?.original ?? tvMazeEntry.person.image?.original ?? null,
      };
      continue;
    }

    if (character.showProfile?.imageSourceUrl) {
      character.image = {
        kind: "external",
        sourceLabel: "IMDb / jeffreylancaster dataset",
        sourceUrl: character.showProfile.characterLink,
        status: "available",
        url: character.showProfile.imageSourceUrl,
      };
      continue;
    }

    if (!character.image) {
      character.image = {
        kind: "generated",
        sourceLabel: "Local SVG generator",
        sourceUrl: null,
        status: "generated",
        url: createGeneratedPortrait(character.displayName, accentSeed),
      };
    }
  }

  const imdbPortraits = characters.filter(
    (character) =>
      character.image?.kind === "external" &&
      character.image.sourceLabel === "IMDb / jeffreylancaster dataset" &&
      character.image.url,
  );

  const portraitBatchSize = 12;
  for (let index = 0; index < imdbPortraits.length; index += portraitBatchSize) {
    const batch = imdbPortraits.slice(index, index + portraitBatchSize);
    await Promise.all(
      batch.map(async (character) => {
        const imageUrl = character.image.url;
        if (!imageUrl || (await isReachableImageUrl(imageUrl))) {
          return;
        }

        const primaryHouse = housesById.get(character.allegianceHouseIds[0]);
        const accentSeed = primaryHouse?.name ?? character.displayName;

        character.image = {
          kind: "generated",
          sourceLabel: "Local SVG generator",
          sourceUrl: null,
          status: "generated",
          url: createGeneratedPortrait(character.displayName, accentSeed),
        };

        if (character.showProfile?.imageSourceUrl === imageUrl) {
          character.showProfile.imageSourceUrl = null;
        }
      }),
    );
  }

  const places = Object.entries(quartermaester.locations)
    .map(([key, value]) => {
      const assignedHouse = quartermaester.nobility.find((nobilityItem) => nobilityItem.seatKey === key);
      return {
        coatOfArmsUrl: assignedHouse?.img ?? null,
        houseName: assignedHouse?.wikiKey ? decodeValue(assignedHouse.wikiKey).replace(/^House /, "") : null,
        id: makeEntityId("place", key),
        key,
        lat: value.lat,
        lng: value.lng,
        name: decodeValue(key),
        sourceUrl: value.url ?? `https://awoiaf.westeros.org/index.php/${key}`,
        title: value.title ? decodeValue(value.title) : decodeValue(key),
      };
    })
    .sort((left, right) => left.name.localeCompare(right.name));

  const books = booksRaw.map((book) => ({
    characters: [],
    id: makeEntityId("book", extractNumericId(book.url)),
    isbn: book.isbn,
    mediaType: book.mediaType,
    name: book.name,
    numberOfPages: book.numberOfPages,
    publisher: book.publisher,
    released: book.released,
    sourceUrl: book.url,
  }));

  const relationships = new Map();

  for (const character of characters) {
    collectRelationship(relationships, character.id, character.fatherId, "father", "father");
    collectRelationship(relationships, character.id, character.motherId, "mother", "mother");
    collectRelationship(relationships, character.id, character.spouseId, "spouse", "spouse");

    for (const houseId of character.allegianceHouseIds) {
      collectRelationship(relationships, character.id, houseId, "allegiance", "sworn to");
    }
  }

  for (const house of houses) {
    collectRelationship(relationships, house.id, house.overlordId, "overlord", "overlord");
    collectRelationship(relationships, house.id, house.currentLordId, "current-lord", "current lord");
    collectRelationship(relationships, house.id, house.heirId, "heir", "heir");
    collectRelationship(relationships, house.id, house.founderId, "founder", "founder");

    for (const cadetId of house.cadetBranchIds) {
      collectRelationship(relationships, house.id, cadetId, "cadet-branch", "cadet branch");
    }

    for (const memberId of house.swornMemberIds) {
      collectRelationship(relationships, house.id, memberId, "sworn-member", "sworn member");
    }
  }

  for (const showCharacter of showCharacters) {
    const sourceId = resolveCharacterIdByName(showCharacter.characterName, characterLookup);
    if (!sourceId) {
      continue;
    }

    collectRelationshipFromNames(relationships, sourceId, showCharacter.parents, "parent", "parent", characterLookup);
    collectRelationshipFromNames(
      relationships,
      sourceId,
      showCharacter.parentOf,
      "parent-of",
      "parent of",
      characterLookup,
    );
    collectRelationshipFromNames(
      relationships,
      sourceId,
      [...ensureArray(showCharacter.sibling), ...ensureArray(showCharacter.siblings)],
      "sibling",
      "sibling",
      characterLookup,
    );
    collectRelationshipFromNames(
      relationships,
      sourceId,
      showCharacter.marriedEngaged,
      "spouse",
      "spouse",
      characterLookup,
    );
    collectRelationshipFromNames(relationships, sourceId, showCharacter.allies, "ally", "ally", characterLookup);
    collectRelationshipFromNames(relationships, sourceId, showCharacter.serves, "serves", "serves", characterLookup);
    collectRelationshipFromNames(
      relationships,
      sourceId,
      showCharacter.servedBy,
      "served-by",
      "served by",
      characterLookup,
    );
    collectRelationshipFromNames(
      relationships,
      sourceId,
      showCharacter.guardedBy,
      "guarded-by",
      "guarded by",
      characterLookup,
    );
    collectRelationshipFromNames(
      relationships,
      sourceId,
      showCharacter.guardianOf,
      "guardian-of",
      "guardian of",
      characterLookup,
    );
    collectRelationshipFromNames(
      relationships,
      sourceId,
      showCharacter.abductedBy,
      "abducted-by",
      "abducted by",
      characterLookup,
    );
    collectRelationshipFromNames(
      relationships,
      sourceId,
      showCharacter.abducted,
      "abducted",
      "abducted",
      characterLookup,
    );
    collectRelationshipFromNames(relationships, sourceId, showCharacter.killed, "killed", "killed", characterLookup);
    collectRelationshipFromNames(
      relationships,
      sourceId,
      showCharacter.killedBy,
      "killed-by",
      "killed by",
      characterLookup,
    );
  }

  const featuredCharacterIds = new Set();

  for (const character of characters) {
    if (
      character.image.status === "available" ||
      character.povBooks.length > 0 ||
      character.tvSeries.length > 0 ||
      character.playedBy.length > 0 ||
      character.showProfile?.episodeCount > 0
    ) {
      featuredCharacterIds.add(character.id);
    }
  }

  const characterPaths = {};

  for (const [pathKey, segments] of Object.entries(quartermaester.paths)) {
    const preferredNames = QUARTERMAESTER_CHARACTER_NAMES[pathKey] ?? [decodeValue(pathKey)];
    let characterId = null;

    for (const name of preferredNames) {
      const match = resolveCharacterIdByName(name, characterLookup);
      if (match) {
        characterId = match;
        break;
      }
    }

    if (!characterId) {
      continue;
    }

    featuredCharacterIds.add(characterId);
    characterPaths[characterId] = segments.map(normalizePathSegment).filter(Boolean);
  }

  const featuredHouseIds = new Set();
  for (const character of characters) {
    if (featuredCharacterIds.has(character.id)) {
      for (const houseId of character.allegianceHouseIds) {
        featuredHouseIds.add(houseId);
      }
    }
  }

  characters.sort((left, right) => left.displayName.localeCompare(right.displayName));

  const atlas = {
    characters,
    featuredCharacterIds: Array.from(featuredCharacterIds),
    featuredHouseIds: Array.from(featuredHouseIds),
    generatedAt: new Date().toISOString(),
    houses,
    maps: {
      defaultCenter: [0, -105],
      defaultZoom: 4,
      labelTiles: "https://quartermaester.info/fsm/{quad}.jpg",
      noLabelTiles: "https://quartermaester.info/nat/{quad}.jpg",
      paths: characterPaths,
      places,
    },
    references: {
      chapters: quartermaester.chapters.map((chapter, index) => ({
        id: `chapter:${index}`,
        index,
        title: chapter.title,
        url: chapter.url,
      })),
      episodes: quartermaester.episodes.map((episode, index) => ({
        id: `episode:${index}`,
        index,
        title: episode.title,
        url: episode.url,
      })),
      novellas: quartermaester.novellas.map((novella, index) => ({
        id: `novella:${index}`,
        index,
        title: novella.title,
        url: novella.url,
      })),
      regions: quartermaester.regions.map((region, index) => ({
        color: region.color,
        coords: region.coords,
        id: `region:${index}`,
        key: region.key,
      })),
      showEpisodes,
    },
    relationships: Array.from(relationships.values()).sort((left, right) => left.id.localeCompare(right.id)),
    show: {
      locationRegions: showLocationsPayload.regions ?? [],
      openingLocations: showOpeningLocationsPayload.locations ?? [],
      stats: {
        sceneCharacters: showTimelineByCharacter.size,
        showCharacters: showCharacters.length,
        showOnlyCharacters: characters.filter((character) => character.continuities?.length === 1 && character.continuities[0] === "show").length,
        showOnlyCharactersAdded,
        sceneOnlyCharactersAdded,
        showEpisodes: showEpisodes.length,
      },
    },
    sources: [
      {
        label: "An API of Ice and Fire",
        type: "structured-api",
        url: "https://anapioficeandfire.com/",
      },
      {
        label: "Quartermaester Interactive Map",
        type: "map-and-timeline",
        url: "https://quartermaester.info/",
      },
      {
        label: "TVMaze Cast Endpoint",
        type: "character-images",
        url: "https://api.tvmaze.com/shows/82/cast",
      },
      {
        label: "jeffreylancaster Game of Thrones TV dataset",
        type: "tv-overlay",
        url: "https://github.com/jeffreylancaster/game-of-thrones",
      },
      {
        label: "A Wiki of Ice and Fire",
        type: "lore-reference",
        url: "https://awoiaf.westeros.org/index.php/Main_Page",
      },
    ],
    stats: {
      characters: characters.length,
      featuredCharacters: featuredCharacterIds.size,
      houses: houses.length,
      imagedCharacters: characters.filter((character) => character.image.status === "available").length,
      places: places.length,
      relationshipEdges: relationships.size,
      travelPaths: Object.keys(characterPaths).length,
    },
    stories: {
      books,
    },
  };

  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(atlas, null, 2)}\n`, "utf8");

  console.log(`Wrote atlas dataset to ${outputPath}`);
  console.log(JSON.stringify(atlas.stats, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
