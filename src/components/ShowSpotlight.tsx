import {
  getCharacterContinuities,
  getCharacterShowProfile,
  getShowEpisode,
  type AtlasCharacter,
  type AtlasStore,
} from "../lib/atlas";
import "./ShowSpotlight.css";

interface ShowSpotlightProps {
  atlas: AtlasStore;
  character: AtlasCharacter;
  className?: string;
}

function continuityLabel(continuities: string[]) {
  if (continuities.length === 0) {
    return "Structured record only";
  }

  if (continuities.length === 1) {
    return continuities[0] === "show" ? "Show continuity" : "Book continuity";
  }

  return "Book + show continuity";
}

function asList(value: string | string[] | null | undefined) {
  if (Array.isArray(value)) {
    return value.filter(Boolean);
  }

  return value ? [value] : [];
}

function limitList(values: string[], size: number) {
  return values.slice(0, size);
}

function seasonEpisodeLabel(seasonNum: number, episodeNum: number) {
  return `S${String(seasonNum).padStart(2, "0")}E${String(episodeNum).padStart(2, "0")}`;
}

function ShowStat({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <article className="show-spotlight__stat">
      <strong>{value}</strong>
      <span>{label}</span>
    </article>
  );
}

export function ShowSpotlight({ atlas, character, className }: ShowSpotlightProps) {
  const continuities = getCharacterContinuities(character);
  const showProfile = getCharacterShowProfile(character);
  const houseNames = asList(showProfile?.houseName);
  const topLocations = limitList(showProfile?.locations ?? [], 10);
  const topOpeningLocations = limitList(showProfile?.openingLocations ?? [], 10);
  const topSubLocations = limitList(showProfile?.subLocations ?? [], 8);
  const timeline = (showProfile?.timeline ?? []).slice(0, 14);
  const firstEpisode = getShowEpisode(atlas, showProfile?.firstEpisodeId);
  const lastEpisode = getShowEpisode(atlas, showProfile?.lastEpisodeId);

  return (
    <article className={`panel show-spotlight${className ? ` ${className}` : ""}`}>
      <header className="section-heading">
        <div className="show-spotlight__header-copy">
          <p className="eyebrow">Show Lens</p>
          <h2>{continuityLabel(continuities)}</h2>
          <p className="show-spotlight__lede">
            TV metadata, actor context, opening-title geography, and per-episode scene beats for {character.displayName}.
          </p>
        </div>

        <div className="show-spotlight__links">
          {showProfile?.characterLink ? (
            <a href={showProfile.characterLink} rel="noreferrer" target="_blank">
              Character page
            </a>
          ) : null}
          {showProfile?.actorLink ? (
            <a href={showProfile.actorLink} rel="noreferrer" target="_blank">
              Actor page
            </a>
          ) : null}
        </div>
      </header>

      <div className="show-spotlight__stats">
        <ShowStat label="continuity lanes" value={continuities.length || 1} />
        <ShowStat label="show episodes" value={showProfile?.episodeCount ?? 0} />
        <ShowStat label="show scenes" value={showProfile?.sceneCount ?? 0} />
        <ShowStat label="opening map nodes" value={showProfile?.openingLocations.length ?? 0} />
      </div>

      <div className="show-spotlight__grid">
        <section className="show-spotlight__card">
          <h3>Continuity and credits</h3>
          <div className="tag-row dense">
            {continuities.map((continuity) => (
              <span className="tag" key={continuity}>
                {continuity}
              </span>
            ))}
            {showProfile?.royal ? <span className="tag">Royal line</span> : null}
            {showProfile?.nickname ? <span className="tag muted">{showProfile.nickname}</span> : null}
            {character.playedBy.map((actor) => (
              <span className="tag muted" key={actor}>
                {actor}
              </span>
            ))}
            {continuities.length === 0 && character.playedBy.length === 0 ? (
              <span className="empty-state">No extra continuity labels are attached yet.</span>
            ) : null}
          </div>

          <dl className="fact-grid">
            <div>
              <dt>Actor</dt>
              <dd>{showProfile?.actorName ?? character.playedBy[0] ?? "No actor linked"}</dd>
            </div>
            <div>
              <dt>First episode</dt>
              <dd>{firstEpisode ? `${seasonEpisodeLabel(firstEpisode.seasonNum, firstEpisode.tvEpisodeNum)} ${firstEpisode.title}` : "Not mapped"}</dd>
            </div>
            <div>
              <dt>Last episode</dt>
              <dd>{lastEpisode ? `${seasonEpisodeLabel(lastEpisode.seasonNum, lastEpisode.tvEpisodeNum)} ${lastEpisode.title}` : "Not mapped"}</dd>
            </div>
            <div>
              <dt>House lens</dt>
              <dd>{houseNames.length > 0 ? houseNames.join(", ") : "No TV house label"}</dd>
            </div>
          </dl>
        </section>

        <section className="show-spotlight__card">
          <h3>Geography and title-sequence footprint</h3>
          <div className="show-spotlight__tag-group">
            <span className="show-spotlight__label">Regions visited</span>
            <div className="tag-row dense">
              {topLocations.map((location) => (
                <span className="tag" key={location}>
                  {location}
                </span>
              ))}
              {topLocations.length === 0 ? <span className="empty-state">No scene-region data attached.</span> : null}
            </div>
          </div>

          <div className="show-spotlight__tag-group">
            <span className="show-spotlight__label">Opening sequence nodes</span>
            <div className="tag-row dense">
              {topOpeningLocations.map((location) => (
                <span className="tag muted" key={location}>
                  {location}
                </span>
              ))}
              {topOpeningLocations.length === 0 ? <span className="empty-state">No title-sequence nodes linked.</span> : null}
            </div>
          </div>

          <div className="show-spotlight__tag-group">
            <span className="show-spotlight__label">Notable sublocations</span>
            <div className="tag-row dense">
              {topSubLocations.map((location) => (
                <span className="tag" key={location}>
                  {location}
                </span>
              ))}
              {topSubLocations.length === 0 ? <span className="empty-state">No sublocation breakdown mapped.</span> : null}
            </div>
          </div>
        </section>
      </div>

      <section className="show-spotlight__timeline">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Episode Trail</p>
            <h3>Show timeline beats</h3>
          </div>
          <span className="meta-note">
            {showProfile?.episodeCount ?? 0} episodes in the TV overlay
          </span>
        </div>

        <div className="show-spotlight__timeline-list">
          {timeline.map((entry) => {
            const episode = getShowEpisode(atlas, entry.episodeId);

            return (
              <a
                className="show-spotlight__episode-card"
                href={episode?.sourceUrl ?? episode?.url ?? showProfile?.characterLink ?? character.sourceUrl}
                key={entry.episodeId}
                rel="noreferrer"
                target="_blank"
              >
                <div className="show-spotlight__episode-index">
                  {seasonEpisodeLabel(entry.seasonNum, entry.tvEpisodeNum)}
                </div>
                <div className="show-spotlight__episode-copy">
                  <div className="show-spotlight__episode-header">
                    <strong>{entry.episodeTitle}</strong>
                    <span>{entry.sceneCount} scenes</span>
                  </div>
                  <p>{entry.episodeDescription ?? "No episode synopsis attached."}</p>
                  {entry.events.length > 0 ? (
                    <div className="tag-row dense">
                      {entry.events.slice(0, 4).map((event) => (
                        <span className="tag" key={event}>
                          {event}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  {entry.flags.length > 0 ? (
                    <div className="tag-row dense">
                      {entry.flags.map((flag) => (
                        <span className="tag muted" key={flag}>
                          {flag}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              </a>
            );
          })}
          {timeline.length === 0 ? (
            <div className="empty-state tall">
              No show scene timeline is attached to this character yet. The record still remains searchable through the atlas directory and relationship graph.
            </div>
          ) : null}
        </div>
      </section>
    </article>
  );
}
