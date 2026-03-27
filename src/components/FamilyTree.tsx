import type { ReactNode } from "react";
import { getCharacter, getPrimaryHouse, type AtlasCharacter, type AtlasStore } from "../lib/atlas";
import "./family-tree.css";

export interface FamilyTreeData {
  children: AtlasCharacter[];
  parents: AtlasCharacter[];
  siblings: AtlasCharacter[];
  spouse: AtlasCharacter | null;
  subject: AtlasCharacter;
}

interface FamilyTreeProps {
  atlas: AtlasStore;
  className?: string;
  onSelect?: (characterId: string) => void;
  selectedCharacterId: string;
}

type FamilyRelationKind = "child" | "parent" | "sibling" | "spouse";

interface FamilyRelationshipMaps {
  childrenByParentId: Map<string, Set<string>>;
  parentsByChildId: Map<string, Set<string>>;
  siblingsByCharacterId: Map<string, Set<string>>;
  spousesByCharacterId: Map<string, Set<string>>;
}

function sortCharacters(characters: AtlasCharacter[]) {
  return [...characters].sort((left, right) => left.displayName.localeCompare(right.displayName));
}

function dedupeCharacters(characters: AtlasCharacter[]) {
  return Array.from(new Map(characters.map((character) => [character.id, character])).values());
}

function addToMapSet(map: Map<string, Set<string>>, key: string | null | undefined, value: string | null | undefined) {
  if (!key || !value || key === value) {
    return;
  }

  const existing = map.get(key);
  if (existing) {
    existing.add(value);
    return;
  }

  map.set(key, new Set([value]));
}

function getFamilyRelationKind(type: string): FamilyRelationKind | null {
  const normalized = type.toLowerCase();

  if (
    normalized.includes("spouse") ||
    normalized.includes("married") ||
    normalized.includes("wife") ||
    normalized.includes("husband") ||
    normalized.includes("partner") ||
    normalized.includes("engaged")
  ) {
    return "spouse";
  }

  if (normalized === "sibling" || normalized.includes("brother") || normalized.includes("sister")) {
    return "sibling";
  }

  if (normalized === "parent-of" || normalized === "child" || normalized === "child-of") {
    return "child";
  }

  if (normalized === "father" || normalized === "mother" || normalized === "parent") {
    return "parent";
  }

  return null;
}

function buildFamilyRelationshipMaps(atlas: AtlasStore): FamilyRelationshipMaps {
  const childrenByParentId = new Map<string, Set<string>>();
  const parentsByChildId = new Map<string, Set<string>>();
  const siblingsByCharacterId = new Map<string, Set<string>>();
  const spousesByCharacterId = new Map<string, Set<string>>();

  for (const character of atlas.characters) {
    addToMapSet(parentsByChildId, character.id, character.fatherId);
    addToMapSet(parentsByChildId, character.id, character.motherId);
    addToMapSet(childrenByParentId, character.fatherId, character.id);
    addToMapSet(childrenByParentId, character.motherId, character.id);
    addToMapSet(spousesByCharacterId, character.id, character.spouseId);
    addToMapSet(spousesByCharacterId, character.spouseId, character.id);
  }

  for (const relationship of atlas.relationships) {
    const kind = getFamilyRelationKind(relationship.type);
    if (!kind) {
      continue;
    }

    const sourceCharacter = getCharacter(atlas, relationship.source);
    const targetCharacter = getCharacter(atlas, relationship.target);
    if (!sourceCharacter || !targetCharacter) {
      continue;
    }

    if (kind === "spouse") {
      addToMapSet(spousesByCharacterId, sourceCharacter.id, targetCharacter.id);
      addToMapSet(spousesByCharacterId, targetCharacter.id, sourceCharacter.id);
      continue;
    }

    if (kind === "sibling") {
      addToMapSet(siblingsByCharacterId, sourceCharacter.id, targetCharacter.id);
      addToMapSet(siblingsByCharacterId, targetCharacter.id, sourceCharacter.id);
      continue;
    }

    if (kind === "parent") {
      addToMapSet(parentsByChildId, sourceCharacter.id, targetCharacter.id);
      addToMapSet(childrenByParentId, targetCharacter.id, sourceCharacter.id);
      continue;
    }

    addToMapSet(childrenByParentId, sourceCharacter.id, targetCharacter.id);
    addToMapSet(parentsByChildId, targetCharacter.id, sourceCharacter.id);
  }

  return {
    childrenByParentId,
    parentsByChildId,
    siblingsByCharacterId,
    spousesByCharacterId,
  };
}

function getParents(atlas: AtlasStore, character: AtlasCharacter, familyMaps: FamilyRelationshipMaps) {
  const parentIds = [
    ...(familyMaps.parentsByChildId.get(character.id) ?? []),
    character.fatherId,
    character.motherId,
  ].filter(Boolean) as string[];

  return dedupeCharacters(parentIds.map((parentId) => getCharacter(atlas, parentId)).filter(Boolean) as AtlasCharacter[]);
}

function getChildren(atlas: AtlasStore, character: AtlasCharacter, familyMaps: FamilyRelationshipMaps) {
  const childIds = [...(familyMaps.childrenByParentId.get(character.id) ?? [])];
  return dedupeCharacters(childIds.map((childId) => getCharacter(atlas, childId)).filter(Boolean) as AtlasCharacter[]);
}

function getSpouse(atlas: AtlasStore, character: AtlasCharacter, familyMaps: FamilyRelationshipMaps) {
  const spouseFromField = getCharacter(atlas, character.spouseId);
  if (spouseFromField) {
    return spouseFromField;
  }

  const spouseCandidates = [...(familyMaps.spousesByCharacterId.get(character.id) ?? [])]
    .map((spouseId) => getCharacter(atlas, spouseId))
    .filter(Boolean) as AtlasCharacter[];

  if (spouseCandidates.length === 0) {
    return null;
  }

  return sortCharacters(spouseCandidates)[0] ?? null;
}

function getSiblings(atlas: AtlasStore, character: AtlasCharacter, familyMaps: FamilyRelationshipMaps) {
  const siblingIds = new Set<string>(familyMaps.siblingsByCharacterId.get(character.id) ?? []);
  const parentIds = new Set<string>(familyMaps.parentsByChildId.get(character.id) ?? []);

  if (parentIds.size === 0) {
    return dedupeCharacters(
      [...siblingIds]
        .map((siblingId) => getCharacter(atlas, siblingId))
        .filter(Boolean) as AtlasCharacter[],
    );
  }

  for (const candidate of atlas.characters) {
    if (candidate.id === character.id) {
      continue;
    }

    const candidateParentIds = new Set<string>(familyMaps.parentsByChildId.get(candidate.id) ?? []);
    if (candidate.fatherId) {
      candidateParentIds.add(candidate.fatherId);
    }
    if (candidate.motherId) {
      candidateParentIds.add(candidate.motherId);
    }

    for (const parentId of parentIds) {
      if (candidateParentIds.has(parentId)) {
        siblingIds.add(candidate.id);
        break;
      }
    }
  }

  return dedupeCharacters(
    [...siblingIds]
      .map((siblingId) => getCharacter(atlas, siblingId))
      .filter(Boolean) as AtlasCharacter[],
  );
}

export function getFamilyTreeData(atlas: AtlasStore, selectedCharacterId: string): FamilyTreeData | null {
  const subject = getCharacter(atlas, selectedCharacterId);
  if (!subject) {
    return null;
  }

  const familyMaps = buildFamilyRelationshipMaps(atlas);
  const parents = sortCharacters(getParents(atlas, subject, familyMaps));
  const spouse = getSpouse(atlas, subject, familyMaps);
  const siblings = sortCharacters(getSiblings(atlas, subject, familyMaps));
  const children = sortCharacters(getChildren(atlas, subject, familyMaps));

  return {
    children,
    parents,
    siblings,
    spouse,
    subject,
  };
}

function RelationalCard({
  children,
  href,
  onClick,
  subtitle,
  title,
}: {
  children?: ReactNode;
  href?: string;
  onClick?: () => void;
  subtitle: string;
  title: string;
}) {
  const className = "family-tree__card";

  if (href) {
    return (
      <a className={className} href={href} rel="noreferrer" target="_blank">
        <strong>{title}</strong>
        <span>{subtitle}</span>
        {children}
      </a>
    );
  }

  if (onClick) {
    return (
      <button className={className} onClick={onClick} type="button">
        <strong>{title}</strong>
        <span>{subtitle}</span>
        {children}
      </button>
    );
  }

  return (
    <div className={className}>
      <strong>{title}</strong>
      <span>{subtitle}</span>
      {children}
    </div>
  );
}

export function FamilyTree({ atlas, className, onSelect, selectedCharacterId }: FamilyTreeProps) {
  const tree = getFamilyTreeData(atlas, selectedCharacterId);

  if (!tree) {
    return (
      <section className={`family-tree${className ? ` ${className}` : ""}`}>
        <div className="family-tree__empty">No character is selected.</div>
      </section>
    );
  }

  const { subject, parents, spouse, siblings, children } = tree;
  const house = getPrimaryHouse(atlas, subject);
  const canSelect = typeof onSelect === "function";

  return (
    <section className={`family-tree${className ? ` ${className}` : ""}`} aria-label={`${subject.displayName} family tree`}>
      <header className="family-tree__header">
        <div className="family-tree__header-copy">
          <p className="family-tree__eyebrow">Family Tree</p>
          <h2>{subject.displayName}</h2>
          <p className="family-tree__lede">
            {house?.name ?? subject.culture ?? "Independent"} {subject.titles[0] ? `• ${subject.titles[0]}` : ""}
          </p>
        </div>

        <a className="family-tree__source" href={subject.sourceUrl} rel="noreferrer" target="_blank">
          API source
        </a>
      </header>

      <div className="family-tree__stage">
        <section className="family-tree__lane">
          <div className="family-tree__lane-label">Parents</div>
          <div className="family-tree__cards family-tree__cards--two">
            {parents.map((parent) => (
              <RelationalCard
                key={parent.id}
                onClick={canSelect ? () => onSelect(parent.id) : undefined}
                subtitle={getPrimaryHouse(atlas, parent)?.name ?? parent.culture ?? parent.gender}
                title={parent.displayName}
              >
                <span className="family-tree__meta">Parent</span>
              </RelationalCard>
            ))}
            {parents.length === 0 ? <div className="family-tree__empty family-tree__empty--inline">No parent records are attached.</div> : null}
          </div>
        </section>

        <div className="family-tree__subject">
          <div className="family-tree__subject-label">Selected</div>
          <RelationalCard href={subject.sourceUrl} subtitle={subject.gender} title={subject.displayName}>
            <span className="family-tree__meta">{house?.name ?? subject.culture ?? "Unknown origins"}</span>
          </RelationalCard>
        </div>

        <section className="family-tree__lane">
          <div className="family-tree__lane-label">Spouse</div>
          <div className="family-tree__cards">
            {spouse ? (
              <RelationalCard
                onClick={canSelect ? () => onSelect(spouse.id) : undefined}
                subtitle={getPrimaryHouse(atlas, spouse)?.name ?? spouse.culture ?? spouse.gender}
                title={spouse.displayName}
              >
                <span className="family-tree__meta">Spouse</span>
              </RelationalCard>
            ) : (
              <div className="family-tree__empty family-tree__empty--inline">No spouse link is present in the atlas seed.</div>
            )}
          </div>
        </section>

        <section className="family-tree__lane">
          <div className="family-tree__lane-label">Siblings</div>
          <div className="family-tree__cards family-tree__cards--wrap">
            {siblings.map((sibling) => (
              <RelationalCard
                key={sibling.id}
                onClick={canSelect ? () => onSelect(sibling.id) : undefined}
                subtitle={getPrimaryHouse(atlas, sibling)?.name ?? sibling.culture ?? sibling.gender}
                title={sibling.displayName}
              >
                <span className="family-tree__meta">Sibling</span>
              </RelationalCard>
            ))}
            {siblings.length === 0 ? <div className="family-tree__empty family-tree__empty--inline">No siblings inferred from shared parents.</div> : null}
          </div>
        </section>

        <section className="family-tree__lane">
          <div className="family-tree__lane-label">Children</div>
          <div className="family-tree__cards family-tree__cards--wrap">
            {children.map((child) => (
              <RelationalCard
                key={child.id}
                onClick={canSelect ? () => onSelect(child.id) : undefined}
                subtitle={getPrimaryHouse(atlas, child)?.name ?? child.culture ?? child.gender}
                title={child.displayName}
              >
                <span className="family-tree__meta">Child</span>
              </RelationalCard>
            ))}
            {children.length === 0 ? <div className="family-tree__empty family-tree__empty--inline">No children are attached to this record.</div> : null}
          </div>
        </section>
      </div>
    </section>
  );
}
