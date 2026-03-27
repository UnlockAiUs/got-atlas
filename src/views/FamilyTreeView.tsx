import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAppStore } from "../stores/atlasStore";
import "./family-tree-view.css";
import {
  getCharacter,
  getHouse,
  getPrimaryHouse,
  searchCharacters,
  type AtlasCharacter,
  type AtlasStore,
} from "../lib/atlas";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const MAJOR_HOUSES: Array<{
  id: string;
  shortName: string;
  color: string;
  sigil: string;
}> = [
  { id: "house:362", shortName: "Stark", color: "#8892A4", sigil: "wolf" },
  { id: "house:229", shortName: "Lannister", color: "#C8A951", sigil: "lion" },
  { id: "house:378", shortName: "Targaryen", color: "#B22222", sigil: "dragon" },
  { id: "house:17", shortName: "Baratheon", color: "#E8D08C", sigil: "stag" },
  { id: "house:169", shortName: "Greyjoy", color: "#4C8C9A", sigil: "kraken" },
  { id: "house:398", shortName: "Tyrell", color: "#5B8C5A", sigil: "rose" },
  { id: "house:285", shortName: "Martell", color: "#D4843E", sigil: "sun" },
  { id: "house:7", shortName: "Arryn", color: "#6A8EC8", sigil: "falcon" },
  { id: "house:395", shortName: "Tully", color: "#3F7CAC", sigil: "trout" },
];

const BASTARD_SURNAMES = [
  "Snow", "Sand", "Rivers", "Storm", "Hill",
  "Flowers", "Stone", "Waters", "Pyke",
];

// ---------------------------------------------------------------------------
// Family data helpers
// ---------------------------------------------------------------------------

interface FamilyMaps {
  childrenByParentId: Map<string, Set<string>>;
  parentsByChildId: Map<string, Set<string>>;
  spousesByCharacterId: Map<string, Set<string>>;
  siblingsByCharacterId: Map<string, Set<string>>;
}

function buildFamilyMaps(atlas: AtlasStore): FamilyMaps {
  const childrenByParentId = new Map<string, Set<string>>();
  const parentsByChildId = new Map<string, Set<string>>();
  const spousesByCharacterId = new Map<string, Set<string>>();
  const siblingsByCharacterId = new Map<string, Set<string>>();

  const addToMap = (map: Map<string, Set<string>>, key: string | null | undefined, value: string | null | undefined) => {
    if (!key || !value || key === value) return;
    const set = map.get(key);
    if (set) { set.add(value); } else { map.set(key, new Set([value])); }
  };

  for (const c of atlas.characters) {
    addToMap(parentsByChildId, c.id, c.fatherId);
    addToMap(parentsByChildId, c.id, c.motherId);
    addToMap(childrenByParentId, c.fatherId, c.id);
    addToMap(childrenByParentId, c.motherId, c.id);
    addToMap(spousesByCharacterId, c.id, c.spouseId);
    addToMap(spousesByCharacterId, c.spouseId, c.id);
  }

  for (const rel of atlas.relationships) {
    const src = getCharacter(atlas, rel.source);
    const tgt = getCharacter(atlas, rel.target);
    if (!src || !tgt) continue;

    const t = rel.type.toLowerCase();
    if (t === "spouse") {
      addToMap(spousesByCharacterId, src.id, tgt.id);
      addToMap(spousesByCharacterId, tgt.id, src.id);
    } else if (t === "sibling") {
      addToMap(siblingsByCharacterId, src.id, tgt.id);
      addToMap(siblingsByCharacterId, tgt.id, src.id);
    } else if (t === "father" || t === "mother" || t === "parent") {
      addToMap(parentsByChildId, src.id, tgt.id);
      addToMap(childrenByParentId, tgt.id, src.id);
    } else if (t === "parent-of") {
      addToMap(childrenByParentId, src.id, tgt.id);
      addToMap(parentsByChildId, tgt.id, src.id);
    }
  }

  return { childrenByParentId, parentsByChildId, spousesByCharacterId, siblingsByCharacterId };
}

function getChildren(atlas: AtlasStore, characterId: string, maps: FamilyMaps): AtlasCharacter[] {
  const ids = maps.childrenByParentId.get(characterId);
  if (!ids) return [];
  return [...ids].map(id => getCharacter(atlas, id)).filter(Boolean) as AtlasCharacter[];
}

function getParents(atlas: AtlasStore, characterId: string, maps: FamilyMaps): AtlasCharacter[] {
  const ids = maps.parentsByChildId.get(characterId);
  if (!ids) return [];
  return [...ids].map(id => getCharacter(atlas, id)).filter(Boolean) as AtlasCharacter[];
}

function getSpouses(atlas: AtlasStore, characterId: string, maps: FamilyMaps): AtlasCharacter[] {
  const ids = maps.spousesByCharacterId.get(characterId);
  if (!ids) return [];
  return [...ids].map(id => getCharacter(atlas, id)).filter(Boolean) as AtlasCharacter[];
}

function isBastard(character: AtlasCharacter): boolean {
  const parts = character.displayName.split(" ");
  const lastName = parts[parts.length - 1];
  return BASTARD_SURNAMES.includes(lastName);
}

function isAlive(character: AtlasCharacter): boolean {
  return !character.death;
}

function getPortraitUrl(character: AtlasCharacter): string | null {
  return character.image?.url ?? character.showProfile?.imageSourceUrl ?? null;
}

// ---------------------------------------------------------------------------
// Generation Tree Builder: groups house members into generations
// ---------------------------------------------------------------------------

interface GenerationNode {
  character: AtlasCharacter;
  spouses: AtlasCharacter[];
  children: GenerationNode[];
}

function buildHouseTree(
  atlas: AtlasStore,
  houseId: string,
  maps: FamilyMaps,
): { roots: GenerationNode[]; unlinked: AtlasCharacter[] } {
  // Get all characters in this house
  const houseMembers = atlas.characters.filter(c =>
    c.allegianceHouseIds.includes(houseId),
  );
  const memberIdSet = new Set(houseMembers.map(c => c.id));
  const placed = new Set<string>();

  // Find root ancestors: members whose parents are NOT in this house (or have no parents)
  const rootCandidates = houseMembers.filter(c => {
    const parents = getParents(atlas, c.id, maps);
    return parents.length === 0 || parents.every(p => !memberIdSet.has(p.id));
  });

  // Build tree recursively
  function buildNode(character: AtlasCharacter, depth: number): GenerationNode | null {
    if (placed.has(character.id) || depth > 6) return null;
    placed.add(character.id);

    const spouses = getSpouses(atlas, character.id, maps)
      .filter(s => !placed.has(s.id));
    for (const s of spouses) placed.add(s.id);

    const childChars = getChildren(atlas, character.id, maps)
      .filter(c => !placed.has(c.id))
      .sort((a, b) => a.displayName.localeCompare(b.displayName));

    // Also get children of spouses that belong to this house
    for (const spouse of spouses) {
      const spouseChildren = getChildren(atlas, spouse.id, maps)
        .filter(c => !placed.has(c.id) && memberIdSet.has(c.id));
      childChars.push(...spouseChildren);
    }

    // Dedupe children
    const seenChildren = new Set<string>();
    const uniqueChildren = childChars.filter(c => {
      if (seenChildren.has(c.id)) return false;
      seenChildren.add(c.id);
      return true;
    });

    const children = uniqueChildren
      .map(c => buildNode(c, depth + 1))
      .filter(Boolean) as GenerationNode[];

    return { character, spouses, children };
  }

  // Sort roots: prefer founder, then those with children, then alphabetical
  const house = getHouse(atlas, houseId);
  const founderId = house?.founderId;

  const sortedRoots = [...rootCandidates].sort((a, b) => {
    if (a.id === founderId) return -1;
    if (b.id === founderId) return 1;
    const aChildren = getChildren(atlas, a.id, maps).length;
    const bChildren = getChildren(atlas, b.id, maps).length;
    if (aChildren !== bChildren) return bChildren - aChildren;
    return a.displayName.localeCompare(b.displayName);
  });

  const roots: GenerationNode[] = [];
  for (const root of sortedRoots) {
    const node = buildNode(root, 0);
    if (node) roots.push(node);
  }

  // Unlinked: members not placed in the tree
  const unlinked = houseMembers
    .filter(c => !placed.has(c.id))
    .sort((a, b) => a.displayName.localeCompare(b.displayName));

  return { roots, unlinked };
}

// ---------------------------------------------------------------------------
// BFS Pathfinder
// ---------------------------------------------------------------------------

interface PathStep {
  characterId: string;
  label: string;
}

function findRelationshipPath(
  atlas: AtlasStore,
  _maps: FamilyMaps,
  startId: string,
  endId: string,
): PathStep[] | null {
  if (startId === endId) return [{ characterId: startId, label: "" }];

  // Build adjacency with labels
  const adjacency = new Map<string, Array<{ targetId: string; label: string }>>();

  const addEdge = (from: string, to: string, label: string) => {
    const list = adjacency.get(from);
    if (list) { list.push({ targetId: to, label }); } else { adjacency.set(from, [{ targetId: to, label }]); }
  };

  for (const c of atlas.characters) {
    if (c.fatherId) {
      addEdge(c.id, c.fatherId, "father of");
      addEdge(c.fatherId, c.id, "child of");
    }
    if (c.motherId) {
      addEdge(c.id, c.motherId, "mother of");
      addEdge(c.motherId, c.id, "child of");
    }
    if (c.spouseId) {
      addEdge(c.id, c.spouseId, "spouse of");
      addEdge(c.spouseId, c.id, "spouse of");
    }
  }

  for (const rel of atlas.relationships) {
    const src = getCharacter(atlas, rel.source);
    const tgt = getCharacter(atlas, rel.target);
    if (!src || !tgt) continue;

    const t = rel.type.toLowerCase();
    if (t === "sibling") {
      addEdge(src.id, tgt.id, "sibling of");
      addEdge(tgt.id, src.id, "sibling of");
    } else if (t === "spouse") {
      addEdge(src.id, tgt.id, "spouse of");
      addEdge(tgt.id, src.id, "spouse of");
    } else if (t === "father" || t === "mother" || t === "parent") {
      addEdge(src.id, tgt.id, `${t} of`);
      addEdge(tgt.id, src.id, "child of");
    } else if (t === "parent-of") {
      addEdge(src.id, tgt.id, "child of");
      addEdge(tgt.id, src.id, "parent of");
    }
  }

  // BFS
  const visited = new Set<string>([startId]);
  const parentMap = new Map<string, { from: string; label: string }>();
  const queue: string[] = [startId];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const neighbors = adjacency.get(current) ?? [];

    for (const { targetId, label } of neighbors) {
      if (visited.has(targetId)) continue;
      visited.add(targetId);
      parentMap.set(targetId, { from: current, label });
      if (targetId === endId) {
        // Reconstruct path
        const path: PathStep[] = [];
        let cur = endId;
        while (cur !== startId) {
          const entry = parentMap.get(cur);
          if (!entry) break;
          path.unshift({ characterId: cur, label: entry.label });
          cur = entry.from;
        }
        path.unshift({ characterId: startId, label: "" });
        return path;
      }
      queue.push(targetId);
    }
  }

  return null; // No path found
}

// ---------------------------------------------------------------------------
// Autocomplete component
// ---------------------------------------------------------------------------

function CharacterAutocomplete({
  atlas,
  label,
  value,
  onChange,
}: {
  atlas: AtlasStore;
  label: string;
  value: string | null;
  onChange: (id: string | null) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const selectedChar = value ? getCharacter(atlas, value) : null;

  const results = useMemo(() => {
    if (!query.trim()) return [];
    return searchCharacters(atlas, query, "all").slice(0, 8);
  }, [atlas, query]);

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div className="ftv-autocomplete" ref={ref}>
      <label className="ftv-autocomplete__label">{label}</label>
      {selectedChar ? (
        <div className="ftv-autocomplete__selected">
          <span>{selectedChar.displayName}</span>
          <button
            type="button"
            className="ftv-autocomplete__clear"
            onClick={() => { onChange(null); setQuery(""); }}
            aria-label="Clear selection"
          >
            &times;
          </button>
        </div>
      ) : (
        <input
          className="ftv-autocomplete__input"
          type="text"
          placeholder="Search character..."
          value={query}
          onChange={e => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
        />
      )}
      {open && results.length > 0 && !selectedChar && (
        <ul className="ftv-autocomplete__dropdown">
          {results.map(c => (
            <li key={c.id}>
              <button
                type="button"
                className="ftv-autocomplete__option"
                onClick={() => {
                  onChange(c.id);
                  setQuery("");
                  setOpen(false);
                }}
              >
                <span className="ftv-autocomplete__option-name">{c.displayName}</span>
                <span className="ftv-autocomplete__option-house">
                  {getPrimaryHouse(atlas, c)?.name ?? c.culture ?? ""}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Person card component
// ---------------------------------------------------------------------------

function PersonCard({
  atlas,
  character,
  onClick,
  isSpouse,
  compact,
}: {
  atlas: AtlasStore;
  character: AtlasCharacter;
  onClick: (id: string) => void;
  isSpouse?: boolean;
  compact?: boolean;
}) {
  const house = getPrimaryHouse(atlas, character);
  const portrait = getPortraitUrl(character);
  const dead = !isAlive(character);
  const bastard = isBastard(character);
  const initial = character.displayName.charAt(0);

  // Find house color
  const houseEntry = MAJOR_HOUSES.find(h => h.id === house?.id);
  const accentColor = houseEntry?.color ?? "var(--gold-muted)";

  return (
    <button
      type="button"
      className={`ftv-person${dead ? " ftv-person--dead" : ""}${bastard ? " ftv-person--bastard" : ""}${isSpouse ? " ftv-person--spouse" : ""}${compact ? " ftv-person--compact" : ""}`}
      onClick={() => onClick(character.id)}
      title={character.displayName}
    >
      <div className="ftv-person__portrait" style={{ borderColor: accentColor }}>
        {portrait ? (
          <img
            src={portrait}
            alt={character.displayName}
            className="ftv-person__img"
            loading="lazy"
            onError={e => { (e.target as HTMLImageElement).style.display = "none"; }}
          />
        ) : null}
        <span className="ftv-person__initial" aria-hidden="true">{initial}</span>
        {dead && <span className="ftv-person__skull" aria-label="Deceased" title="Deceased">&#9760;</span>}
      </div>
      <span className="ftv-person__name">{character.displayName}</span>
      {!compact && character.titles.length > 0 && (
        <span className="ftv-person__title">{character.titles[0]}</span>
      )}
      {!compact && house && (
        <span
          className="ftv-person__house-badge"
          style={{ backgroundColor: accentColor + "22", color: accentColor, borderColor: accentColor + "44" }}
        >
          {houseEntry?.shortName ?? house.name.replace("House ", "").split(" of ")[0]}
        </span>
      )}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Tree node (recursive rendering)
// ---------------------------------------------------------------------------

function TreeNode({
  atlas,
  node,
  onSelect,
  depth,
}: {
  atlas: AtlasStore;
  node: GenerationNode;
  onSelect: (id: string) => void;
  depth: number;
}) {
  const [expanded, setExpanded] = useState(depth < 2);
  const hasChildren = node.children.length > 0;

  return (
    <div className="ftv-tree-node">
      <div className="ftv-tree-node__couple">
        <PersonCard atlas={atlas} character={node.character} onClick={onSelect} />
        {node.spouses.map(s => (
          <div key={s.id} className="ftv-tree-node__spouse-link">
            <span className="ftv-tree-node__marriage-line" aria-hidden="true" />
            <PersonCard atlas={atlas} character={s} onClick={onSelect} isSpouse />
          </div>
        ))}
      </div>
      {hasChildren && (
        <>
          <button
            type="button"
            className="ftv-tree-node__expand"
            onClick={() => setExpanded(!expanded)}
            aria-expanded={expanded}
            aria-label={expanded ? "Collapse children" : "Expand children"}
          >
            <span className="ftv-tree-node__vline" aria-hidden="true" />
            <span className="ftv-tree-node__expand-icon">{expanded ? "\u25B4" : "\u25BE"}</span>
            {!expanded && <span className="ftv-tree-node__child-count">{node.children.length}</span>}
          </button>
          {expanded && (
            <div className="ftv-tree-node__children">
              {node.children.map(child => (
                <TreeNode
                  key={child.character.id}
                  atlas={atlas}
                  node={child}
                  onSelect={onSelect}
                  depth={depth + 1}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// House card for the landing grid
// ---------------------------------------------------------------------------

function HouseCard({
  atlas,
  houseId,
  shortName,
  color,
  onClick,
}: {
  atlas: AtlasStore;
  houseId: string;
  shortName: string;
  color: string;
  onClick: () => void;
}) {
  const house = getHouse(atlas, houseId);
  if (!house) return null;

  return (
    <button
      type="button"
      className="ftv-house-card"
      onClick={onClick}
      style={{
        "--house-accent": color,
        "--house-accent-glow": color + "33",
      } as React.CSSProperties}
    >
      {house.coatOfArmsImageUrl && (
        <img
          src={house.coatOfArmsImageUrl}
          alt={house.name}
          className="ftv-house-card__crest"
          loading="lazy"
        />
      )}
      <div className="ftv-house-card__copy">
        <h3 className="ftv-house-card__name">{shortName}</h3>
        {house.words && (
          <p className="ftv-house-card__words">{house.words}</p>
        )}
        <p className="ftv-house-card__region">{house.region}</p>
      </div>
    </button>
  );
}

// ---------------------------------------------------------------------------
// Main view
// ---------------------------------------------------------------------------

export default function FamilyTreeView() {
  const atlas = useAppStore(s => s.atlas);
  const selectCharacter = useAppStore(s => s.selectCharacter);

  const [selectedHouseId, setSelectedHouseId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [pathfinderA, setPathfinderA] = useState<string | null>(null);
  const [pathfinderB, setPathfinderB] = useState<string | null>(null);
  const [showPathfinder, setShowPathfinder] = useState(false);

  const treeContainerRef = useRef<HTMLDivElement>(null);

  // Memoize family maps (heavy computation, do once)
  const familyMaps = useMemo(() => {
    if (!atlas) return null;
    return buildFamilyMaps(atlas);
  }, [atlas]);

  // Build house tree when a house is selected
  const houseTree = useMemo(() => {
    if (!atlas || !familyMaps || !selectedHouseId) return null;
    return buildHouseTree(atlas, selectedHouseId, familyMaps);
  }, [atlas, familyMaps, selectedHouseId]);

  // Search results
  const searchResults = useMemo(() => {
    if (!atlas || !searchQuery.trim()) return [];
    return searchCharacters(atlas, searchQuery, "all").slice(0, 30);
  }, [atlas, searchQuery]);

  // Pathfinder result
  const pathResult = useMemo(() => {
    if (!atlas || !familyMaps || !pathfinderA || !pathfinderB) return undefined;
    return findRelationshipPath(atlas, familyMaps, pathfinderA, pathfinderB);
  }, [atlas, familyMaps, pathfinderA, pathfinderB]);

  const handleSelectCharacter = useCallback((id: string) => {
    const char = atlas ? getCharacter(atlas, id) : null;
    if (char) {
      selectCharacter(id, char.displayName);
    }
  }, [atlas, selectCharacter]);

  const handleSelectHouse = useCallback((houseId: string) => {
    setSelectedHouseId(houseId);
    setSearchQuery("");
    // Scroll tree into view
    setTimeout(() => {
      treeContainerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  }, []);

  const handleBackToHouses = useCallback(() => {
    setSelectedHouseId(null);
    setSearchQuery("");
  }, []);

  if (!atlas) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-[var(--text-secondary)] animate-pulse">Loading atlas data...</p>
      </div>
    );
  }

  const selectedHouse = selectedHouseId ? getHouse(atlas, selectedHouseId) : null;
  const houseEntry = MAJOR_HOUSES.find(h => h.id === selectedHouseId);

  return (
    <div className="ftv">
      {/* ----------------------------------------------------------------- */}
      {/* Top Bar: Search + Pathfinder toggle + Back button                  */}
      {/* ----------------------------------------------------------------- */}
      <div className="ftv__topbar">
        {selectedHouse && (
          <button
            type="button"
            className="ftv__back"
            onClick={handleBackToHouses}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5" /><path d="M12 19l-7-7 7-7" />
            </svg>
            All Houses
          </button>
        )}

        <div className="ftv__search-wrapper">
          <svg className="ftv__search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            className="ftv__search"
            type="text"
            placeholder="Search characters across all houses..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="ftv__search-clear"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
            >
              &times;
            </button>
          )}
        </div>

        <button
          type="button"
          className={`ftv__pathfinder-toggle${showPathfinder ? " ftv__pathfinder-toggle--active" : ""}`}
          onClick={() => setShowPathfinder(!showPathfinder)}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="5" cy="12" r="3" /><circle cx="19" cy="12" r="3" />
            <path d="M8 12h8" />
          </svg>
          How are they related?
        </button>
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* Pathfinder panel                                                   */}
      {/* ----------------------------------------------------------------- */}
      {showPathfinder && (
        <div className="ftv__pathfinder">
          <h3 className="ftv__pathfinder-title">Relationship Pathfinder</h3>
          <p className="ftv__pathfinder-desc">
            Select two characters to discover how they are connected.
          </p>
          <div className="ftv__pathfinder-inputs">
            <CharacterAutocomplete
              atlas={atlas}
              label="Character A"
              value={pathfinderA}
              onChange={setPathfinderA}
            />
            <span className="ftv__pathfinder-arrow" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14" /><path d="M12 5l7 7-7 7" />
              </svg>
            </span>
            <CharacterAutocomplete
              atlas={atlas}
              label="Character B"
              value={pathfinderB}
              onChange={setPathfinderB}
            />
          </div>

          {pathfinderA && pathfinderB && (
            <div className="ftv__pathfinder-result">
              {pathResult === null ? (
                <p className="ftv__pathfinder-no-path">
                  No family connection found between these characters.
                </p>
              ) : pathResult === undefined ? null : (
                <div className="ftv__path-chain">
                  {pathResult.map((step, i) => {
                    const char = getCharacter(atlas, step.characterId);
                    if (!char) return null;
                    return (
                      <div key={step.characterId} className="ftv__path-step">
                        {i > 0 && (
                          <span className="ftv__path-label">{step.label}</span>
                        )}
                        <button
                          type="button"
                          className="ftv__path-node"
                          onClick={() => handleSelectCharacter(char.id)}
                        >
                          <span className="ftv__path-node-name">{char.displayName}</span>
                          <span className="ftv__path-node-house">
                            {getPrimaryHouse(atlas, char)?.name ?? ""}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* Search results overlay                                             */}
      {/* ----------------------------------------------------------------- */}
      {searchQuery.trim() && (
        <div className="ftv__search-results">
          <h3 className="ftv__section-title">
            Search Results
            <span className="ftv__section-count">{searchResults.length} found</span>
          </h3>
          {searchResults.length === 0 ? (
            <p className="ftv__empty">No characters match your search.</p>
          ) : (
            <div className="ftv__person-grid">
              {searchResults.map(c => (
                <PersonCard
                  key={c.id}
                  atlas={atlas}
                  character={c}
                  onClick={handleSelectCharacter}
                  compact
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* House selector grid (landing state)                                */}
      {/* ----------------------------------------------------------------- */}
      {!selectedHouseId && !searchQuery.trim() && (
        <div className="ftv__houses">
          <div className="ftv__houses-header">
            <h2 className="ftv__title">The Great Houses of Westeros</h2>
            <p className="ftv__subtitle">
              Select a house to explore its family tree and lineage.
            </p>
          </div>
          <div className="ftv__houses-grid">
            {MAJOR_HOUSES.map(h => (
              <HouseCard
                key={h.id}
                atlas={atlas}
                houseId={h.id}
                shortName={h.shortName}
                color={h.color}
                onClick={() => handleSelectHouse(h.id)}
              />
            ))}
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* House family tree                                                  */}
      {/* ----------------------------------------------------------------- */}
      {selectedHouse && !searchQuery.trim() && (
        <div className="ftv__tree" ref={treeContainerRef}>
          <div className="ftv__tree-header">
            {selectedHouse.coatOfArmsImageUrl && (
              <img
                src={selectedHouse.coatOfArmsImageUrl}
                alt={selectedHouse.name}
                className="ftv__tree-crest"
              />
            )}
            <div>
              <h2
                className="ftv__tree-title"
                style={{ color: houseEntry?.color ?? "var(--text-gold)" }}
              >
                {selectedHouse.name}
              </h2>
              {selectedHouse.words && (
                <p className="ftv__tree-words">{selectedHouse.words}</p>
              )}
              <p className="ftv__tree-region">{selectedHouse.region}</p>
            </div>
          </div>

          {houseTree && houseTree.roots.length > 0 && (
            <div className="ftv__tree-body">
              <h3 className="ftv__section-title">Family Lineage</h3>
              <div className="ftv__tree-roots">
                {houseTree.roots.map(root => (
                  <TreeNode
                    key={root.character.id}
                    atlas={atlas}
                    node={root}
                    onSelect={handleSelectCharacter}
                    depth={0}
                  />
                ))}
              </div>
            </div>
          )}

          {houseTree && houseTree.unlinked.length > 0 && (
            <div className="ftv__tree-members">
              <h3 className="ftv__section-title">
                Other Members
                <span className="ftv__section-count">{houseTree.unlinked.length}</span>
              </h3>
              <div className="ftv__person-grid">
                {houseTree.unlinked.map(c => (
                  <PersonCard
                    key={c.id}
                    atlas={atlas}
                    character={c}
                    onClick={handleSelectCharacter}
                    compact
                  />
                ))}
              </div>
            </div>
          )}

          {houseTree && houseTree.roots.length === 0 && houseTree.unlinked.length === 0 && (
            <div className="ftv__empty-tree">
              <p>No members found for this house.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
