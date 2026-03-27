import { EntityChip } from "./EntityChip";
import "./HouseExplorer.css";
import {
  getCharacter,
  getHouse,
  getHouseCadetBranches,
  getHouseFeaturedCharacters,
  getHouseSwornMembers,
  getPrimaryHouse,
  type AtlasCharacter,
  type AtlasHouse,
  type AtlasStore,
} from "../lib/atlas";

interface HouseExplorerProps {
  atlas: AtlasStore;
  className?: string;
  house: AtlasHouse | string | null | undefined;
  onSelectCharacter?: (characterId: string) => void;
  onSelectHouse?: (houseId: string) => void;
}

function getCharacterSubtitle(atlas: AtlasStore, character: AtlasCharacter) {
  return getPrimaryHouse(atlas, character)?.name ?? character.culture ?? "Independent";
}

function getHouseSubtitle(house: AtlasHouse) {
  return house.region || "Unknown region";
}

function resolveHouse(atlas: AtlasStore, house: AtlasHouse | string | null | undefined) {
  if (!house) {
    return null;
  }

  return typeof house === "string" ? getHouse(atlas, house) : house;
}

function HouseEntityList({
  atlas,
  emptyLabel,
  entities,
  kind,
  onSelectCharacter,
  onSelectHouse,
}: {
  atlas: AtlasStore;
  emptyLabel: string;
  entities: Array<AtlasCharacter | AtlasHouse>;
  kind: "character" | "house";
  onSelectCharacter?: (characterId: string) => void;
  onSelectHouse?: (houseId: string) => void;
}) {
  if (entities.length === 0) {
    return <p className="empty-state house-explorer__empty">{emptyLabel}</p>;
  }

  return (
    <div className="chip-grid">
      {entities.map((entity) => {
        if (kind === "character") {
          const character = entity as AtlasCharacter;
          return (
            <EntityChip
              href={onSelectCharacter ? null : character.sourceUrl}
              key={character.id}
              onClick={onSelectCharacter ? () => onSelectCharacter(character.id) : undefined}
              subtitle={getCharacterSubtitle(atlas, character)}
              title={character.displayName}
            />
          );
        }

        const house = entity as AtlasHouse;
        return (
          <EntityChip
            href={onSelectHouse ? null : house.sourceUrl}
            key={house.id}
            onClick={onSelectHouse ? () => onSelectHouse(house.id) : undefined}
            subtitle={getHouseSubtitle(house)}
            title={house.name}
          />
        );
      })}
    </div>
  );
}

export function HouseExplorer({
  atlas,
  className,
  house,
  onSelectCharacter,
  onSelectHouse,
}: HouseExplorerProps) {
  const resolvedHouse = resolveHouse(atlas, house);

  if (!resolvedHouse) {
    return (
      <article className={`panel house-explorer${className ? ` ${className}` : ""}`} aria-label="House explorer">
        <p className="empty-state tall">No house is selected.</p>
      </article>
    );
  }

  const currentLord = getCharacter(atlas, resolvedHouse.currentLordId);
  const founder = getCharacter(atlas, resolvedHouse.founderId);
  const heir = getCharacter(atlas, resolvedHouse.heirId);
  const cadetBranches = getHouseCadetBranches(atlas, resolvedHouse);
  const leadershipIds = new Set([currentLord?.id, founder?.id, heir?.id].filter(Boolean) as string[]);
  const swornMembers = getHouseSwornMembers(atlas, resolvedHouse).filter((member) => !leadershipIds.has(member.id));
  const featuredCharacters = getHouseFeaturedCharacters(atlas, resolvedHouse).filter(
    (character) => !leadershipIds.has(character.id),
  );

  return (
    <article
      className={`panel house-explorer${className ? ` ${className}` : ""}`}
      aria-label={`${resolvedHouse.name} house explorer`}
    >
      <header className="section-heading">
        <div className="house-explorer__header-copy">
          <p className="eyebrow">House Explorer</p>
          <h2>{resolvedHouse.name}</h2>
        </div>

        <a
          className="house-explorer__source"
          href={resolvedHouse.sourceUrl}
          rel="noreferrer"
          target="_blank"
        >
          API source
        </a>
      </header>

      <div className="profile-card house-explorer__hero">
        <img
          alt={resolvedHouse.name}
          className="house-explorer__crest"
          src={resolvedHouse.coatOfArmsImageUrl ?? ""}
        />

        <div className="profile-copy">
          <div className="tag-row">
            {resolvedHouse.words ? <span className="tag">Words: {resolvedHouse.words}</span> : null}
            <span className="tag">{resolvedHouse.region}</span>
            {resolvedHouse.founded ? <span className="tag">Founded: {resolvedHouse.founded}</span> : null}
            {resolvedHouse.diedOut ? <span className="tag">Died out: {resolvedHouse.diedOut}</span> : null}
          </div>

          <p className="lede">{resolvedHouse.coatOfArms}</p>

          <dl className="fact-grid">
            <div>
              <dt>Region</dt>
              <dd>{resolvedHouse.region}</dd>
            </div>
            <div>
              <dt>Seats</dt>
              <dd>{resolvedHouse.seats.length > 0 ? resolvedHouse.seats.join(", ") : "No seats listed"}</dd>
            </div>
            <div>
              <dt>Current lord</dt>
              <dd>{currentLord?.displayName ?? "Not listed"}</dd>
            </div>
            <div>
              <dt>Founder</dt>
              <dd>{founder?.displayName ?? "Not listed"}</dd>
            </div>
            <div>
              <dt>Heir</dt>
              <dd>{heir?.displayName ?? "Not listed"}</dd>
            </div>
            <div>
              <dt>Cadet branches</dt>
              <dd>{cadetBranches.length}</dd>
            </div>
          </dl>
        </div>
      </div>

      <section className="house-explorer__section">
        <div className="house-explorer__section-title">
          <h3>Leadership and branch network</h3>
        </div>
        <div className="chip-grid">
          {currentLord ? (
            <EntityChip
              href={onSelectCharacter ? null : currentLord.sourceUrl}
              onClick={onSelectCharacter ? () => onSelectCharacter(currentLord.id) : undefined}
              subtitle={getCharacterSubtitle(atlas, currentLord)}
              title={currentLord.displayName}
            />
          ) : null}
          {founder ? (
            <EntityChip
              href={onSelectCharacter ? null : founder.sourceUrl}
              onClick={onSelectCharacter ? () => onSelectCharacter(founder.id) : undefined}
              subtitle={getCharacterSubtitle(atlas, founder)}
              title={founder.displayName}
            />
          ) : null}
          {heir ? (
            <EntityChip
              href={onSelectCharacter ? null : heir.sourceUrl}
              onClick={onSelectCharacter ? () => onSelectCharacter(heir.id) : undefined}
              subtitle={getCharacterSubtitle(atlas, heir)}
              title={heir.displayName}
            />
          ) : null}
          {cadetBranches.map((branch) => (
            <EntityChip
              href={onSelectHouse ? null : branch.sourceUrl}
              key={branch.id}
              onClick={onSelectHouse ? () => onSelectHouse(branch.id) : undefined}
              subtitle={getHouseSubtitle(branch)}
              title={branch.name}
            />
          ))}
          {cadetBranches.length === 0 ? (
            <p className="empty-state house-explorer__empty">No cadet branches are recorded for this house.</p>
          ) : null}
        </div>
      </section>

      <section className="house-explorer__section">
        <div className="house-explorer__section-title">
          <h3>Sworn members</h3>
        </div>
        <HouseEntityList
          atlas={atlas}
          emptyLabel="No sworn members are recorded for this house."
          entities={swornMembers}
          kind="character"
          onSelectCharacter={onSelectCharacter}
        />
      </section>

      <section className="house-explorer__section">
        <div className="house-explorer__section-title">
          <h3>Related featured characters</h3>
        </div>
        <HouseEntityList
          atlas={atlas}
          emptyLabel="No featured characters are currently linked to this house."
          entities={featuredCharacters}
          kind="character"
          onSelectCharacter={onSelectCharacter}
        />
      </section>
    </article>
  );
}
