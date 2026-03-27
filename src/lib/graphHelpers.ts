/**
 * Graph data transformation helpers for the Dynasty Graph View.
 *
 * Converts AtlasStore data into @antv/g6 v5 GraphData format
 * for both Dynasty (house-centric) and Ego (character-centric) modes.
 */

import type { GraphData, NodeData, EdgeData, ComboData } from "@antv/g6";
import type { AtlasStore, AtlasCharacter, AtlasHouse, AtlasRelationship } from "./atlas";
import { getCharacter, getHouse, getPrimaryHouse } from "./atlas";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Minimum sworn members for a house to qualify as a "major" house */
const MAJOR_HOUSE_MEMBER_THRESHOLD = 3;

/** Maximum member nodes to show when a house is expanded */
const MAX_EXPANDED_MEMBERS = 12;

/** Maximum edges in dynasty view to avoid visual noise */
const MAX_DYNASTY_EDGES = 200;

/** Edge colors by relationship category */
export const EDGE_COLORS: Record<string, string> = {
  family: "#5B8CB8",   // steel blue
  marriage: "#D4A843", // gold
  allegiance: "#4A9D5B", // green
  conflict: "#C04040",  // red
  default: "#6B7280",   // gray
};

/** House color palette, loosely inspired by heraldry */
const HOUSE_PALETTE: Record<string, string> = {
  "House Stark": "#7A8B9A",
  "House Lannister": "#C8A951",
  "House Targaryen": "#8B2020",
  "House Baratheon": "#2A2A2A",
  "House Greyjoy": "#3A5A6E",
  "House Tyrell": "#4A7A4A",
  "House Martell": "#CC6633",
  "House Arryn": "#6A7DCC",
  "House Tully": "#4A6A8A",
  "House Bolton": "#6A2020",
  "House Frey": "#5A5A5A",
  "House Mormont": "#3A5A3A",
  "House Tarth": "#4A6ACA",
  "House Clegane": "#5A5A2A",
};

// ---------------------------------------------------------------------------
// Relationship index (adjacency map) for O(1) lookups
// ---------------------------------------------------------------------------

interface RelIndex {
  /** All relationships that touch a given entity ID (character or house) */
  byEntity: Map<string, AtlasRelationship[]>;
}

/** WeakMap cache so the index is built once per AtlasStore instance */
const relIndexCache = new WeakMap<AtlasStore, RelIndex>();

function getRelIndex(atlas: AtlasStore): RelIndex {
  const cached = relIndexCache.get(atlas);
  if (cached) return cached;

  const byEntity = new Map<string, AtlasRelationship[]>();
  for (const rel of atlas.relationships) {
    let src = byEntity.get(rel.source);
    if (!src) {
      src = [];
      byEntity.set(rel.source, src);
    }
    src.push(rel);

    let tgt = byEntity.get(rel.target);
    if (!tgt) {
      tgt = [];
      byEntity.set(rel.target, tgt);
    }
    tgt.push(rel);
  }

  const index: RelIndex = { byEntity };
  relIndexCache.set(atlas, index);
  return index;
}

// ---------------------------------------------------------------------------
// Relationship categorization
// ---------------------------------------------------------------------------

export type RelationshipCategory = "family" | "marriage" | "allegiance" | "conflict";

export function categorizeRelationship(type: string): RelationshipCategory {
  if (["father", "mother", "parent", "parent-of", "sibling"].includes(type)) {
    return "family";
  }
  if (["spouse"].includes(type)) {
    return "marriage";
  }
  if (["killed", "killed-by", "abducted", "abducted-by"].includes(type)) {
    return "conflict";
  }
  return "allegiance";
}

export function getEdgeColor(type: string): string {
  const category = categorizeRelationship(type);
  return EDGE_COLORS[category] ?? EDGE_COLORS.default;
}

// ---------------------------------------------------------------------------
// House color helper
// ---------------------------------------------------------------------------

function hashHue(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) % 360;
  }
  return hash;
}

export function getHouseColor(house: AtlasHouse): string {
  return HOUSE_PALETTE[house.name] ?? `hsl(${hashHue(house.name)}, 45%, 35%)`;
}

// ---------------------------------------------------------------------------
// Identify major houses
// ---------------------------------------------------------------------------

export function getMajorHouses(atlas: AtlasStore): AtlasHouse[] {
  const featuredIds = atlas.featuredHouseIds;
  const houses: AtlasHouse[] = [];

  for (const house of atlas.houses) {
    const isFeatured = featuredIds.includes(house.id);
    const hasEnoughMembers = house.swornMemberIds.length >= MAJOR_HOUSE_MEMBER_THRESHOLD;
    if (isFeatured || hasEnoughMembers) {
      houses.push(house);
    }
  }

  // Sort by member count descending
  houses.sort((a, b) => b.swornMemberIds.length - a.swornMemberIds.length);
  return houses;
}

// ---------------------------------------------------------------------------
// Character -> house mapping
// ---------------------------------------------------------------------------

function getCharacterHouseId(atlas: AtlasStore, characterId: string): string | null {
  const character = getCharacter(atlas, characterId);
  if (!character) return null;
  return character.allegianceHouseIds[0] ?? null;
}

// ---------------------------------------------------------------------------
// Dynasty mode data builder
// ---------------------------------------------------------------------------

interface InterHouseEdge {
  sourceHouseId: string;
  targetHouseId: string;
  count: number;
  types: Set<string>;
}

export function buildDynastyData(
  atlas: AtlasStore,
  expandedHouseIds: Set<string>,
  edgeFilter: Set<RelationshipCategory>,
): GraphData {
  const relIndex = getRelIndex(atlas);
  const majorHouses = getMajorHouses(atlas);
  const majorHouseIds = new Set(majorHouses.map((h) => h.id));

  // Build character-to-house lookup (only for characters in major houses)
  const charToHouse = new Map<string, string>();
  for (const house of majorHouses) {
    for (const memberId of house.swornMemberIds) {
      charToHouse.set(memberId, house.id);
    }
  }

  // Also map via allegiance
  for (const char of atlas.characters) {
    if (charToHouse.has(char.id)) continue;
    for (const houseId of char.allegianceHouseIds) {
      if (majorHouseIds.has(houseId)) {
        charToHouse.set(char.id, houseId);
        break;
      }
    }
  }

  const nodes: NodeData[] = [];
  const edges: EdgeData[] = [];
  const combos: ComboData[] = [];

  // Create combo nodes for expanded houses
  for (const houseId of expandedHouseIds) {
    if (!majorHouseIds.has(houseId)) continue;
    const house = getHouse(atlas, houseId);
    if (!house) continue;
    combos.push({
      id: `combo:${houseId}`,
      data: {
        label: house.name.replace("House ", ""),
        houseId: house.id,
        color: getHouseColor(house),
      },
      style: {
        fill: getHouseColor(house),
        fillOpacity: 0.08,
        stroke: getHouseColor(house),
        lineWidth: 1,
        labelText: house.name.replace("House ", ""),
        labelFill: "#E8E6E1",
        labelFontSize: 11,
        labelFontFamily: "Cinzel, serif",
      },
    });
  }

  // Create house nodes
  for (const house of majorHouses) {
    const memberCount = house.swornMemberIds.length;
    const isExpanded = expandedHouseIds.has(house.id);

    if (isExpanded) {
      // When expanded, show member nodes inside the combo
      const memberChars: AtlasCharacter[] = [];
      const relationCounts = new Map<string, number>();

      // Count relationships per member using the index (O(members) instead of O(members * R))
      for (const memberId of house.swornMemberIds) {
        const char = getCharacter(atlas, memberId);
        if (!char) continue;
        const rels = relIndex.byEntity.get(memberId);
        const count = rels ? rels.length : 0;
        relationCounts.set(memberId, count);
        memberChars.push(char);
      }

      // Also add lord, founder, heir
      for (const specialId of [house.currentLordId, house.founderId, house.heirId]) {
        if (!specialId) continue;
        const char = getCharacter(atlas, specialId);
        if (char && !memberChars.find((c) => c.id === char.id)) {
          relationCounts.set(char.id, 999); // high priority
          memberChars.push(char);
        }
      }

      // Sort by relationship count and take top N
      memberChars.sort(
        (a, b) => (relationCounts.get(b.id) ?? 0) - (relationCounts.get(a.id) ?? 0),
      );
      const topMembers = memberChars.slice(0, MAX_EXPANDED_MEMBERS);

      for (const char of topMembers) {
        nodes.push({
          id: char.id,
          combo: `combo:${house.id}`,
          data: {
            kind: "character",
            label: char.displayName,
            houseId: house.id,
            houseName: house.name,
            houseColor: getHouseColor(house),
            imageUrl: char.image?.url ?? null,
            initial: char.displayName.charAt(0).toUpperCase(),
          },
        });
      }
    } else {
      // Collapsed: single house node
      nodes.push({
        id: house.id,
        data: {
          kind: "house",
          label: house.name,
          memberCount,
          coatOfArmsUrl: house.coatOfArmsImageUrl,
          color: getHouseColor(house),
          region: house.region,
          words: house.words,
        },
      });
    }
  }

  // Build inter-house relationship edges
  const interHouseMap = new Map<string, InterHouseEdge>();

  for (const rel of atlas.relationships) {
    const category = categorizeRelationship(rel.type);
    if (!edgeFilter.has(category)) continue;

    // Determine house for source and target
    let sourceHouseId: string | null = null;
    let targetHouseId: string | null = null;

    if (majorHouseIds.has(rel.source)) {
      sourceHouseId = rel.source;
    } else {
      sourceHouseId = charToHouse.get(rel.source) ?? getCharacterHouseId(atlas, rel.source);
    }

    if (majorHouseIds.has(rel.target)) {
      targetHouseId = rel.target;
    } else {
      targetHouseId = charToHouse.get(rel.target) ?? getCharacterHouseId(atlas, rel.target);
    }

    if (!sourceHouseId || !targetHouseId) continue;
    if (!majorHouseIds.has(sourceHouseId) || !majorHouseIds.has(targetHouseId)) continue;
    if (sourceHouseId === targetHouseId) continue;

    // Normalize edge key (smaller id first)
    const [a, b] = sourceHouseId < targetHouseId
      ? [sourceHouseId, targetHouseId]
      : [targetHouseId, sourceHouseId];
    const key = `${a}::${b}`;

    const existing = interHouseMap.get(key);
    if (existing) {
      existing.count++;
      existing.types.add(rel.type);
    } else {
      interHouseMap.set(key, {
        sourceHouseId: a,
        targetHouseId: b,
        count: 1,
        types: new Set([rel.type]),
      });
    }
  }

  // Convert aggregated edges to G6 edges
  const sortedEdges = Array.from(interHouseMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, MAX_DYNASTY_EDGES);

  for (const edge of sortedEdges) {
    const sourceExpanded = expandedHouseIds.has(edge.sourceHouseId);
    const targetExpanded = expandedHouseIds.has(edge.targetHouseId);

    // If expanded, pick a representative member node as source/target
    let sourceId = edge.sourceHouseId;
    let targetId = edge.targetHouseId;

    if (sourceExpanded) {
      const house = getHouse(atlas, edge.sourceHouseId);
      const firstMember = house?.currentLordId ?? house?.swornMemberIds[0];
      if (firstMember && nodes.find((n) => n.id === firstMember)) {
        sourceId = firstMember;
      }
    }
    if (targetExpanded) {
      const house = getHouse(atlas, edge.targetHouseId);
      const firstMember = house?.currentLordId ?? house?.swornMemberIds[0];
      if (firstMember && nodes.find((n) => n.id === firstMember)) {
        targetId = firstMember;
      }
    }

    // Determine dominant category for color
    const typeArr = Array.from(edge.types);
    const dominantType = typeArr[0] ?? "allegiance";

    edges.push({
      id: `dynasty-edge:${edge.sourceHouseId}::${edge.targetHouseId}`,
      source: sourceId,
      target: targetId,
      data: {
        weight: Math.min(edge.count, 20),
        category: categorizeRelationship(dominantType),
        types: typeArr,
        count: edge.count,
      },
    });
  }

  return { nodes, edges, combos };
}

// ---------------------------------------------------------------------------
// Ego mode data builder
// ---------------------------------------------------------------------------

export function buildEgoData(
  atlas: AtlasStore,
  centerId: string,
  edgeFilter: Set<RelationshipCategory>,
): GraphData {
  const centerChar = getCharacter(atlas, centerId);
  if (!centerChar) return { nodes: [], edges: [] };

  const relIndex = getRelIndex(atlas);
  const nodes: NodeData[] = [];
  const edges: EdgeData[] = [];
  const nodeSet = new Set<string>();
  const edgeSet = new Set<string>();

  // Helper to add a character node
  const addCharNode = (char: AtlasCharacter, hop: number) => {
    if (nodeSet.has(char.id)) return;
    nodeSet.add(char.id);
    const house = getPrimaryHouse(atlas, char);
    nodes.push({
      id: char.id,
      data: {
        kind: "character",
        label: char.displayName,
        hop,
        houseId: house?.id ?? null,
        houseName: house?.name ?? null,
        houseColor: house ? getHouseColor(house) : "#4A5568",
        imageUrl: char.image?.url ?? null,
        initial: char.displayName.charAt(0).toUpperCase(),
        isCenter: char.id === centerId,
      },
    });
  };

  // Helper to add an edge
  const addEdge = (rel: AtlasRelationship) => {
    if (edgeSet.has(rel.id)) return;
    const category = categorizeRelationship(rel.type);
    if (!edgeFilter.has(category)) return;
    // Only add if both endpoints are in our node set
    if (!nodeSet.has(rel.source) || !nodeSet.has(rel.target)) return;
    edgeSet.add(rel.id);
    edges.push({
      id: rel.id,
      source: rel.source,
      target: rel.target,
      data: {
        label: rel.label,
        type: rel.type,
        category,
      },
    });
  };

  // Add center node
  addCharNode(centerChar, 0);

  // Collect 1-hop neighbors using the index (O(degree) instead of O(R))
  const hop1Ids = new Set<string>();
  const hop1Rels: AtlasRelationship[] = [];

  const centerRels = relIndex.byEntity.get(centerId) ?? [];
  for (const rel of centerRels) {
    const isSource = rel.source === centerId;
    const otherId = isSource ? rel.target : rel.source;
    const otherChar = getCharacter(atlas, otherId);
    if (!otherChar) continue;

    hop1Ids.add(otherId);
    hop1Rels.push(rel);
    addCharNode(otherChar, 1);
  }

  // Add 1-hop edges
  for (const rel of hop1Rels) {
    addEdge(rel);
  }

  // Collect 2-hop neighbors using the index (O(sum of degrees) instead of O(hop1 * R))
  const hop2Rels: AtlasRelationship[] = [];

  for (const hop1Id of hop1Ids) {
    const hop1EntityRels = relIndex.byEntity.get(hop1Id) ?? [];
    for (const rel of hop1EntityRels) {
      const isSource = rel.source === hop1Id;
      const otherId = isSource ? rel.target : rel.source;
      if (otherId === centerId) continue;
      if (hop1Ids.has(otherId)) {
        // Edge between two 1-hop nodes
        hop2Rels.push(rel);
        continue;
      }

      const otherChar = getCharacter(atlas, otherId);
      if (!otherChar) continue;
      // Only add featured characters at 2-hop to limit size
      if (!atlas.featuredCharacterIdSet.has(otherId)) continue;

      addCharNode(otherChar, 2);
      hop2Rels.push(rel);
    }
  }

  // Add 2-hop edges (only where both nodes exist)
  for (const rel of hop2Rels) {
    addEdge(rel);
  }

  return { nodes, edges };
}

// ---------------------------------------------------------------------------
// Unified builder
// ---------------------------------------------------------------------------

export function buildG6GraphData(
  atlas: AtlasStore,
  mode: string,
  edgeFilter: Set<RelationshipCategory>,
  centerId?: string | null,
  expandedHouseIds?: Set<string>,
): GraphData {
  if (mode === "ego" && centerId) {
    return buildEgoData(atlas, centerId, edgeFilter);
  }
  return buildDynastyData(atlas, expandedHouseIds ?? new Set(), edgeFilter);
}
