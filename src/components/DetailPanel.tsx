import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useNavigate } from "react-router-dom";
import { Drawer } from "vaul";
import { useAppStore } from "../stores/atlasStore";
import type {
  AtlasCharacter,
  AtlasHouse,
  AtlasPlace,
  AtlasStore,
} from "../lib/atlas";
import {
  getCharacter,
  getCharacterRelationshipLedger,
  getHouse,
  getHouseCadetBranches,
  getHouseSwornMembers,
  getPlace,
  getPrimaryHouse,
} from "../lib/atlas";
import type {
  EnrichedDataStore,
} from "../lib/enrichedData";
import {
  getLocationDetails,
  getCharacterDetails,
  getEventDetails,
  getBattleDetails,
} from "../lib/enrichedData";

// ===========================================================================
// useIsMobile hook — matches Tailwind's md breakpoint (768px)
// ===========================================================================

const MOBILE_MQ = "(max-width: 767px)";

function subscribeToMediaQuery(cb: () => void) {
  const mql = window.matchMedia(MOBILE_MQ);
  mql.addEventListener("change", cb);
  return () => mql.removeEventListener("change", cb);
}

function getIsMobileSnapshot() {
  return window.matchMedia(MOBILE_MQ).matches;
}

function getIsMobileServerSnapshot() {
  return false; // SSR fallback
}

function useIsMobile() {
  return useSyncExternalStore(subscribeToMediaQuery, getIsMobileSnapshot, getIsMobileServerSnapshot);
}

// ===========================================================================
// SVG Icons (small, inline, typed entity icons)
// ===========================================================================

function IconPerson({ size = 12 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function IconCastle({ size = 12 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 21h18" />
      <path d="M5 21V7l3-3 3 3v14" />
      <path d="M13 21V7l3-3 3 3v14" />
      <path d="M9 21v-4h2v4" />
      <path d="M17 21v-4h2v4" />
    </svg>
  );
}

function IconSwords({ size = 12 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14.5 17.5L3 6V3h3l11.5 11.5" />
      <path d="M13 19l6-6" />
      <path d="M16 16l4 4" />
      <path d="M9.5 6.5L21 18v3h-3L6.5 9.5" />
      <path d="M5 8l4-4" />
    </svg>
  );
}

function IconClock({ size = 12 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

function IconShield({ size = 12 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );
}

function IconSkull({ size = 12 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="10" r="8" />
      <path d="M12 18v4" />
      <path d="M8 22h8" />
      <circle cx="9" cy="10" r="1.5" fill="currentColor" />
      <circle cx="15" cy="10" r="1.5" fill="currentColor" />
    </svg>
  );
}

function IconMap() {
  return (
    <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
      <line x1="8" y1="2" x2="8" y2="18" />
      <line x1="16" y1="6" x2="16" y2="22" />
    </svg>
  );
}

function IconGraph() {
  return (
    <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
    </svg>
  );
}

function IconTree() {
  return (
    <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5" />
      <path d="M9 21v-6" />
      <path d="M9 7V3" />
      <circle cx="9" cy="9" r="2" />
      <path d="M19 15v-2a4 4 0 0 0-4-4" />
    </svg>
  );
}

function IconClose() {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function IconChevronRight() {
  return (
    <svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

function IconArrowLeft({ size = 16 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="12 19 5 12 12 5" />
    </svg>
  );
}

function IconStar({ size = 10 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" stroke="none">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}

// ===========================================================================
// Shared Sub-components
// ===========================================================================

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-2">
      {children}
    </h3>
  );
}

function Divider() {
  return <hr className="divider-ornate my-4" />;
}

function MetaTag({ children, color }: { children: React.ReactNode; color?: string }) {
  const style = color ? { borderColor: color, color } : undefined;
  return (
    <span
      className="inline-block px-2 py-0.5 text-[10px] font-medium rounded-full bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
      style={style}
    >
      {children}
    </span>
  );
}

function StatusBadge({ alive }: { alive: boolean }) {
  return alive ? (
    <span className="inline-block px-2 py-0.5 text-[10px] font-semibold rounded-full bg-emerald-900/40 text-emerald-400 border border-emerald-700/40">
      Alive
    </span>
  ) : (
    <span className="inline-block px-2 py-0.5 text-[10px] font-semibold rounded-full bg-red-900/40 text-red-400 border border-red-700/40">
      Dead
    </span>
  );
}

// The core rabbit-hole navigation element -- typed inline chips
function EntityChip({
  type,
  label,
  subtitle,
  onClick,
}: {
  type: "character" | "house" | "place" | "event" | "battle";
  label: string;
  subtitle?: string | null;
  onClick: () => void;
}) {
  const iconMap = {
    character: <IconPerson size={10} />,
    house: <IconShield size={10} />,
    place: <IconCastle size={10} />,
    event: <IconClock size={10} />,
    battle: <IconSwords size={10} />,
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className="group inline-flex items-center gap-1 px-2 py-1 text-xs rounded-md bg-white/[0.04] hover:bg-white/[0.08] text-[var(--text-primary)] border border-white/[0.06] hover:border-[var(--accent-primary)]/30 transition-all duration-150 cursor-pointer text-left"
      title={label}
    >
      <span className="text-[var(--text-tertiary)] group-hover:text-[var(--accent-primary)] transition-colors shrink-0">
        {iconMap[type]}
      </span>
      <span className="truncate max-w-[180px]">{label}</span>
      {subtitle && (
        <span className="text-[var(--text-tertiary)] text-[10px] truncate max-w-[100px]">
          {subtitle}
        </span>
      )}
    </button>
  );
}

function ActionButton({
  label,
  onClick,
  icon,
}: {
  label: string;
  onClick: () => void;
  icon: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/20 border border-[var(--accent-primary)]/20 transition-colors cursor-pointer"
    >
      {icon}
      {label}
    </button>
  );
}

function ImportanceStars({ importance }: { importance: number }) {
  const filled = Math.min(5, Math.max(1, Math.round(importance / 2)));
  return (
    <span className="inline-flex gap-0.5 text-[var(--accent-primary)]">
      {Array.from({ length: filled }).map((_, i) => (
        <IconStar key={i} size={10} />
      ))}
    </span>
  );
}

/** Event type color mapping */
function eventTypeColor(type: string): string {
  const colors: Record<string, string> = {
    death: "#dc2626",
    battle: "#ef4444",
    betrayal: "#f97316",
    political: "#3b82f6",
    marriage: "#ec4899",
    white_walker: "#06b6d4",
    magic: "#8b5cf6",
    coronation: "#eab308",
    trial: "#64748b",
    escape: "#22c55e",
    conquest: "#b91c1c",
    assassination: "#991b1b",
    siege: "#ea580c",
    execution: "#7f1d1d",
    resurrection: "#a78bfa",
    revelation: "#6366f1",
    dragon: "#f59e0b",
  };
  return colors[type] ?? "#94a3b8";
}

// ===========================================================================
// Breadcrumb Trail
// ===========================================================================

const BREADCRUMB_ICON_MAP: Record<string, React.ReactNode> = {
  character: <IconPerson size={10} />,
  house: <IconShield size={10} />,
  place: <IconCastle size={10} />,
  event: <IconClock size={10} />,
  battle: <IconSwords size={10} />,
};

function BreadcrumbTrail() {
  const breadcrumbs = useAppStore((s) => s.breadcrumbs);
  const navigateBreadcrumb = useAppStore((s) => s.navigateBreadcrumb);

  if (breadcrumbs.length <= 1) return null;

  // Smart truncation: always show first 2 and last 2, collapse middle
  const MAX_VISIBLE = 5;
  let visible: typeof breadcrumbs;
  let startIndices: number[];
  let showEllipsis = false;
  let ellipsisPosition = -1;

  if (breadcrumbs.length <= MAX_VISIBLE) {
    visible = breadcrumbs;
    startIndices = breadcrumbs.map((_, i) => i);
  } else {
    // Show first 2, ..., last 2
    const first = breadcrumbs.slice(0, 2);
    const last = breadcrumbs.slice(-2);
    visible = [...first, ...last];
    startIndices = [0, 1, breadcrumbs.length - 2, breadcrumbs.length - 1];
    showEllipsis = true;
    ellipsisPosition = 2; // After the first 2 items
  }

  return (
    <div className="flex items-center gap-1.5 px-4 py-2 overflow-x-auto scrollbar-none border-b border-[var(--border-subtle)]/50 bg-black/15 shrink-0">
      {visible.map((crumb, i) => {
        const absoluteIndex = startIndices[i];
        const isLast = absoluteIndex === breadcrumbs.length - 1;

        return (
          <span key={`${crumb.type}-${crumb.id}-${absoluteIndex}`} className="contents">
            {/* Ellipsis before this item if needed */}
            {showEllipsis && i === ellipsisPosition && (
              <>
                <span className="shrink-0 text-[var(--text-tertiary)] opacity-40">
                  <IconChevronRight />
                </span>
                <span className="shrink-0 text-[10px] text-[var(--text-tertiary)] opacity-60 px-1">
                  ...
                </span>
              </>
            )}
            {/* Chevron separator */}
            {i > 0 && (
              <span className="shrink-0 text-[var(--text-tertiary)] opacity-40">
                <IconChevronRight />
              </span>
            )}
            {/* Breadcrumb chip */}
            {isLast ? (
              <span className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-md bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] border border-[var(--accent-primary)]/25 shrink-0">
                <span className="shrink-0 opacity-80">
                  {BREADCRUMB_ICON_MAP[crumb.type]}
                </span>
                <span className="truncate max-w-[140px]">{crumb.label}</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => navigateBreadcrumb(absoluteIndex)}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded-md bg-white/[0.04] hover:bg-white/[0.08] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] border border-white/[0.06] hover:border-[var(--accent-primary)]/30 transition-all duration-150 cursor-pointer shrink-0"
                title={`Go back to ${crumb.label}`}
              >
                <span className="shrink-0 opacity-60">
                  {BREADCRUMB_ICON_MAP[crumb.type]}
                </span>
                <span className="truncate max-w-[120px]">{crumb.label}</span>
              </button>
            )}
          </span>
        );
      })}
    </div>
  );
}

// ===========================================================================
// Location Detail (Place)
// ===========================================================================

function PlaceDetail({
  atlas,
  place,
  enrichedStore,
}: {
  atlas: AtlasStore;
  place: AtlasPlace;
  enrichedStore: EnrichedDataStore | null;
}) {
  const selectCharacter = useAppStore((s) => s.selectCharacter);
  const selectHouse = useAppStore((s) => s.selectHouse);
  const selectEvent = useAppStore((s) => s.selectEvent);
  const selectBattle = useAppStore((s) => s.selectBattle);
  const [placeImgFailed, setPlaceImgFailed] = useState(false);

  const locationDetails = useMemo(() => {
    if (!enrichedStore) return null;
    return getLocationDetails(enrichedStore, place.id);
  }, [enrichedStore, place.id]);

  const enriched = locationDetails?.enriched ?? null;
  const events = locationDetails?.events ?? [];
  const battles = locationDetails?.battles ?? [];

  // Find associated house
  const associatedHouse = useMemo(() => {
    if (!place.houseName) return null;
    return atlas.houses.find((h) => h.name === place.houseName) ?? null;
  }, [atlas.houses, place.houseName]);

  // Resolve notable residents to atlas characters
  const residentChips = useMemo(() => {
    if (!enriched?.notableResidents) return [];
    return enriched.notableResidents.map((name) => {
      const found = atlas.characters.find(
        (c) => c.displayName.toLowerCase() === name.toLowerCase()
          || c.name.toLowerCase() === name.toLowerCase(),
      );
      return { name, character: found ?? null };
    });
  }, [enriched, atlas.characters]);

  return (
    <div className="flex flex-col gap-3">
      {/* Coat of arms */}
      {place.coatOfArmsUrl && !placeImgFailed && (
        <div className="w-full aspect-square max-w-[120px] mx-auto rounded-lg overflow-hidden bg-[var(--bg-elevated)] p-2">
          <img
            src={place.coatOfArmsUrl}
            alt={`${place.name} emblem`}
            className="w-full h-full object-contain"
            loading="lazy"
            onError={() => setPlaceImgFailed(true)}
          />
        </div>
      )}

      {/* Name + type badge */}
      <div className="flex flex-col gap-1.5">
        <h2 className="font-[Cinzel] text-xl font-semibold text-[var(--text-gold)] leading-tight">
          {place.name}
        </h2>
        <div className="flex flex-wrap gap-1.5">
          {enriched?.type && <MetaTag>{enriched.type}</MetaTag>}
          {enriched?.region && <MetaTag>{enriched.region}</MetaTag>}
          {!enriched && place.title && place.title !== place.name && (
            <MetaTag>{place.title}</MetaTag>
          )}
        </div>
      </div>

      {/* Description */}
      {enriched?.description && (
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          {enriched.description}
        </p>
      )}

      {/* Significance */}
      {enriched?.significance && (
        <p className="text-[11px] text-[var(--text-tertiary)] leading-relaxed italic">
          {enriched.significance}
        </p>
      )}

      {/* House */}
      {associatedHouse && (
        <>
          <Divider />
          <SectionHeading>Ruling House</SectionHeading>
          <EntityChip
            type="house"
            label={associatedHouse.name}
            subtitle={associatedHouse.words}
            onClick={() => selectHouse(associatedHouse.id, associatedHouse.name)}
          />
        </>
      )}

      {/* Who Lives Here */}
      {residentChips.length > 0 && (
        <>
          <Divider />
          <SectionHeading>Notable Residents</SectionHeading>
          <div className="flex flex-wrap gap-1.5">
            {residentChips.map(({ name, character: c }) =>
              c ? (
                <EntityChip
                  key={c.id}
                  type="character"
                  label={c.displayName}
                  onClick={() => selectCharacter(c.id, c.displayName)}
                />
              ) : (
                <MetaTag key={name}>{name}</MetaTag>
              ),
            )}
          </div>
        </>
      )}

      {/* Events Here */}
      {events.length > 0 && (
        <>
          <Divider />
          <SectionHeading>Events Here ({events.length})</SectionHeading>
          <div className="flex flex-col gap-1.5 max-h-[240px] overflow-y-auto">
            {events.map((evt) => (
              <button
                key={evt.id}
                type="button"
                onClick={() => selectEvent(evt.id, evt.name)}
                className="flex items-start gap-2 p-2 rounded-md bg-white/[0.02] hover:bg-white/[0.06] border border-transparent hover:border-white/[0.06] transition-all cursor-pointer text-left"
              >
                <span className="shrink-0 mt-0.5" style={{ color: eventTypeColor(evt.type) }}>
                  <IconClock size={11} />
                </span>
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="text-xs text-[var(--text-primary)] font-medium truncate">{evt.name}</span>
                  <span className="text-[10px] text-[var(--text-tertiary)]">
                    S{evt.season}E{evt.episode} &middot; {evt.type}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      {/* Battles Here */}
      {battles.length > 0 && (
        <>
          <Divider />
          <SectionHeading>Battles Here ({battles.length})</SectionHeading>
          <div className="flex flex-col gap-2">
            {battles.map((battle) => (
              <button
                key={battle.id}
                type="button"
                onClick={() => selectBattle(battle.id, battle.name)}
                className="flex flex-col gap-1 p-2.5 rounded-lg bg-red-950/20 hover:bg-red-950/30 border border-red-900/20 hover:border-red-800/30 transition-all cursor-pointer text-left"
              >
                <div className="flex items-center gap-2">
                  <span className="text-red-400"><IconSwords size={12} /></span>
                  <span className="text-xs font-[Cinzel] text-[var(--text-primary)] font-medium">{battle.name}</span>
                </div>
                <div className="text-[10px] text-[var(--text-tertiary)] flex items-center gap-2">
                  <span>{battle.attackers.name}</span>
                  <span className="text-red-400 font-bold">vs</span>
                  <span>{battle.defenders.name}</span>
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      {/* Culture */}
      {enriched?.culture && (
        <>
          <Divider />
          <SectionHeading>Culture</SectionHeading>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{enriched.culture}</p>
        </>
      )}
    </div>
  );
}

// ===========================================================================
// Character Detail
// ===========================================================================

function CharacterDetail({
  atlas,
  character,
  enrichedStore,
}: {
  atlas: AtlasStore;
  character: AtlasCharacter;
  enrichedStore: EnrichedDataStore | null;
}) {
  const selectCharacter = useAppStore((s) => s.selectCharacter);
  const selectHouse = useAppStore((s) => s.selectHouse);
  const navigate = useNavigate();

  const selectPlace = useAppStore((s) => s.selectPlace);
  const primaryHouse = useMemo(() => getPrimaryHouse(atlas, character), [atlas, character]);
  const ledger = useMemo(
    () => getCharacterRelationshipLedger(atlas, character),
    [atlas, character],
  );

  const familyEntries = useMemo(() => ledger.filter((e) => e.category === "family"), [ledger]);

  const father = useMemo(() => getCharacter(atlas, character.fatherId), [atlas, character.fatherId]);
  const mother = useMemo(() => getCharacter(atlas, character.motherId), [atlas, character.motherId]);
  const spouse = useMemo(() => getCharacter(atlas, character.spouseId), [atlas, character.spouseId]);

  const allegianceHouses = useMemo(
    () =>
      character.allegianceHouseIds
        .map((hid) => getHouse(atlas, hid))
        .filter((h): h is AtlasHouse => h !== null),
    [atlas, character.allegianceHouseIds],
  );

  // Find the character's home location (via house seat → place)
  const homePlace = useMemo(() => {
    if (!primaryHouse?.seats?.length) return null;
    for (const seatName of primaryHouse.seats) {
      const place = atlas.maps.places.find(
        (p) => p.name.toLowerCase() === seatName.toLowerCase() ||
               p.name.toLowerCase().includes(seatName.toLowerCase().replace(/\s*\(.*\)/, ""))
      );
      if (place) return place;
    }
    return null;
  }, [atlas, primaryHouse]);

  // Enriched character data
  const charDetails = useMemo(() => {
    if (!enrichedStore) return null;
    return getCharacterDetails(enrichedStore, character.id);
  }, [enrichedStore, character.id]);
  const enriched = charDetails?.enriched ?? null;

  // Show profile info
  const showProfile = character.showProfile;
  const seasons = useMemo(() => {
    if (!showProfile?.timeline?.length) return [];
    const set = new Set(showProfile.timeline.map((t) => t.seasonNum));
    return Array.from(set).sort((a, b) => a - b);
  }, [showProfile]);

  const isAlive = enriched?.status === "alive" || (enriched == null && character.death === null);
  const imageUrl = character.image.url;
  const [imgFailed, setImgFailed] = useState(false);

  // Resolve allies/enemies to atlas characters
  const resolveNames = useCallback(
    (names: string[]) => {
      return names.map((name) => {
        const found = atlas.characters.find(
          (c) =>
            c.displayName.toLowerCase() === name.toLowerCase() ||
            c.name.toLowerCase() === name.toLowerCase(),
        );
        return { name, character: found ?? null };
      });
    },
    [atlas.characters],
  );

  const alliesResolved = useMemo(() => resolveNames(enriched?.allies ?? []), [resolveNames, enriched]);
  const enemiesResolved = useMemo(() => resolveNames(enriched?.enemies ?? []), [resolveNames, enriched]);

  const flyToPlace = useAppStore((s) => s.flyToPlace);

  const handleShowOnMap = useCallback(() => {
    // Fly to the character's home location (house seat)
    if (homePlace) {
      flyToPlace(homePlace.id);
      navigate("/map");
    } else {
      // Fallback: select character to show journey path (if any)
      selectCharacter(null);
      setTimeout(() => {
        selectCharacter(character.id, character.displayName);
        navigate("/map");
      }, 50);
    }
  }, [homePlace, flyToPlace, character.id, character.displayName, selectCharacter, navigate]);

  const handleShowRelationships = useCallback(() => {
    selectCharacter(character.id, character.displayName);
    navigate("/graph/ego");
  }, [character.id, character.displayName, selectCharacter, navigate]);

  const handleShowFamilyTree = useCallback(() => {
    selectCharacter(character.id, character.displayName);
    navigate("/graph/family");
  }, [character.id, character.displayName, selectCharacter, navigate]);

  return (
    <div className="flex flex-col gap-3">
      {/* Portrait */}
      {imageUrl && !imgFailed ? (
        <div className="w-full aspect-[4/5] md:aspect-[4/5] max-h-[200px] md:max-h-none rounded-lg overflow-hidden bg-[var(--bg-elevated)]">
          <img
            src={imageUrl}
            alt={character.displayName}
            className="w-full h-full object-cover"
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        </div>
      ) : (
        <div className="w-full aspect-[4/5] md:aspect-[4/5] max-h-[200px] md:max-h-none rounded-lg overflow-hidden bg-[var(--bg-elevated)] flex items-center justify-center">
          <span className="font-[Cinzel] text-4xl text-[var(--text-tertiary)]">
            {character.displayName[0]?.toUpperCase() ?? "?"}
          </span>
        </div>
      )}

      {/* Name + epithet */}
      <div>
        <h2 className="font-[Cinzel] text-xl font-semibold text-[var(--text-gold)] leading-tight">
          {character.displayName}
        </h2>
        {enriched?.epithet && (
          <p className="text-xs text-[var(--text-secondary)] mt-0.5 italic">{enriched.epithet}</p>
        )}
      </div>

      {/* Meta tags */}
      <div className="flex flex-wrap gap-1.5">
        {primaryHouse && (
          <EntityChip
            type="house"
            label={primaryHouse.name}
            onClick={() => selectHouse(primaryHouse.id, primaryHouse.name)}
          />
        )}
        {homePlace && (
          <EntityChip
            type="place"
            label={homePlace.name}
            onClick={() => {
              selectPlace(homePlace.id, homePlace.name);
              navigate("/map");
            }}
          />
        )}
        {character.culture && <MetaTag>{character.culture}</MetaTag>}
        <StatusBadge alive={isAlive} />
      </div>

      {/* Bio */}
      {enriched?.bio && (
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          {enriched.bio}
        </p>
      )}

      {/* Quote */}
      {enriched?.bestQuote && (
        <blockquote className="border-l-2 border-[var(--accent-primary)]/40 pl-3 py-1">
          <p className="font-[Cormorant_Garamond] italic text-sm text-[var(--text-secondary)] leading-relaxed">
            &ldquo;{enriched.bestQuote}&rdquo;
          </p>
        </blockquote>
      )}

      {/* Stats row */}
      {enriched && (
        <div className="flex flex-wrap gap-3 py-2 px-3 rounded-lg bg-white/[0.02] border border-white/[0.04]">
          {enriched.killCount > 0 && (
            <div className="flex items-center gap-1 text-[10px]">
              <span className="text-red-400"><IconSkull size={11} /></span>
              <span className="text-[var(--text-primary)] font-semibold">{enriched.killCount}</span>
              <span className="text-[var(--text-tertiary)]">kills</span>
            </div>
          )}
          {seasons.length > 0 && (
            <div className="flex items-center gap-1 text-[10px]">
              <span className="text-[var(--text-tertiary)]">Seasons:</span>
              <span className="text-[var(--text-primary)] font-semibold">{seasons.join(", ")}</span>
            </div>
          )}
          {showProfile && showProfile.episodeCount > 0 && (
            <div className="flex items-center gap-1 text-[10px]">
              <span className="text-[var(--text-tertiary)]">{showProfile.episodeCount} ep</span>
            </div>
          )}
        </div>
      )}

      {/* Key Moments */}
      {enriched?.keyMoments && enriched.keyMoments.length > 0 && (
        <>
          <Divider />
          <SectionHeading>Key Moments</SectionHeading>
          <div className="flex flex-col gap-1 relative pl-3 border-l border-[var(--accent-primary)]/20">
            {enriched.keyMoments.map((moment, i) => (
              <div key={i} className="flex flex-col gap-0.5 py-1 relative">
                <div className="absolute -left-[13px] top-[7px] w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)]/60" />
                <span className="text-xs text-[var(--text-primary)]">{moment.event}</span>
                <span className="text-[10px] text-[var(--text-tertiary)]">
                  Season {moment.season}, Episode {moment.episode}
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Notable Kills */}
      {enriched?.notableKills && enriched.notableKills.length > 0 && (
        <>
          <Divider />
          <SectionHeading>Notable Kills</SectionHeading>
          <div className="flex flex-wrap gap-1.5">
            {enriched.notableKills.map((killName) => {
              const victim = atlas.characters.find(
                (c) =>
                  c.displayName.toLowerCase() === killName.toLowerCase() ||
                  c.name.toLowerCase() === killName.toLowerCase(),
              );
              return victim ? (
                <EntityChip
                  key={victim.id}
                  type="character"
                  label={victim.displayName}
                  onClick={() => selectCharacter(victim.id, victim.displayName)}
                />
              ) : (
                <MetaTag key={killName} color="#dc2626">{killName}</MetaTag>
              );
            })}
          </div>
        </>
      )}

      {/* Killed By */}
      {enriched?.killedBy && (
        <>
          <Divider />
          <SectionHeading>Killed By</SectionHeading>
          <p className="text-xs text-red-400">{enriched.killedBy}</p>
          {enriched.causeOfDeath && (
            <p className="text-[10px] text-[var(--text-tertiary)] mt-0.5">{enriched.causeOfDeath}</p>
          )}
        </>
      )}

      {/* Family */}
      {(father || mother || spouse || familyEntries.length > 0) && (
        <>
          <Divider />
          <SectionHeading>Family</SectionHeading>
          <div className="flex flex-col gap-1.5">
            {father && (
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-[var(--text-tertiary)] w-12 shrink-0">Father</span>
                <EntityChip
                  type="character"
                  label={father.displayName}
                  onClick={() => selectCharacter(father.id, father.displayName)}
                />
              </div>
            )}
            {mother && (
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-[var(--text-tertiary)] w-12 shrink-0">Mother</span>
                <EntityChip
                  type="character"
                  label={mother.displayName}
                  onClick={() => selectCharacter(mother.id, mother.displayName)}
                />
              </div>
            )}
            {spouse && (
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-[var(--text-tertiary)] w-12 shrink-0">Spouse</span>
                <EntityChip
                  type="character"
                  label={spouse.displayName}
                  onClick={() => selectCharacter(spouse.id, spouse.displayName)}
                />
              </div>
            )}
            {familyEntries
              .filter(
                (e) =>
                  e.target.id !== character.fatherId &&
                  e.target.id !== character.motherId &&
                  e.target.id !== character.spouseId,
              )
              .map((entry) => (
                <div key={entry.id} className="flex items-center gap-2">
                  <span className="text-[10px] text-[var(--text-tertiary)] w-12 shrink-0 truncate">{entry.label}</span>
                  <EntityChip
                    type={entry.target.kind}
                    label={entry.target.title}
                    subtitle={entry.target.subtitle}
                    onClick={() => {
                      if (entry.target.kind === "character") {
                        selectCharacter(entry.target.id, entry.target.title);
                      } else {
                        selectHouse(entry.target.id, entry.target.title);
                      }
                    }}
                  />
                </div>
              ))}
          </div>
        </>
      )}

      {/* Allies & Enemies */}
      {(alliesResolved.length > 0 || enemiesResolved.length > 0) && (
        <>
          <Divider />
          <SectionHeading>Allies &amp; Enemies</SectionHeading>
          <div className="grid grid-cols-2 gap-3">
            {alliesResolved.length > 0 && (
              <div className="flex flex-col gap-1">
                <span className="text-[10px] text-emerald-400 font-semibold uppercase tracking-wider mb-1">Allies</span>
                {alliesResolved.map(({ name, character: c }) =>
                  c ? (
                    <EntityChip
                      key={c.id}
                      type="character"
                      label={c.displayName}
                      onClick={() => selectCharacter(c.id, c.displayName)}
                    />
                  ) : (
                    <MetaTag key={name}>{name}</MetaTag>
                  ),
                )}
              </div>
            )}
            {enemiesResolved.length > 0 && (
              <div className="flex flex-col gap-1">
                <span className="text-[10px] text-red-400 font-semibold uppercase tracking-wider mb-1">Enemies</span>
                {enemiesResolved.map(({ name, character: c }) =>
                  c ? (
                    <EntityChip
                      key={c.id}
                      type="character"
                      label={c.displayName}
                      onClick={() => selectCharacter(c.id, c.displayName)}
                    />
                  ) : (
                    <MetaTag key={name}>{name}</MetaTag>
                  ),
                )}
              </div>
            )}
          </div>
        </>
      )}

      {/* Allegiances */}
      {allegianceHouses.length > 0 && (
        <>
          <Divider />
          <SectionHeading>Allegiances</SectionHeading>
          <div className="flex flex-wrap gap-1.5">
            {allegianceHouses.map((house) => (
              <EntityChip
                key={house.id}
                type="house"
                label={house.name}
                subtitle={house.region}
                onClick={() => selectHouse(house.id, house.name)}
              />
            ))}
          </div>
        </>
      )}

      {/* Titles */}
      {character.titles.length > 0 && character.titles[0] !== "" && (
        <>
          <Divider />
          <SectionHeading>Titles</SectionHeading>
          <div className="flex flex-wrap gap-1">
            {character.titles.filter(Boolean).map((t) => (
              <MetaTag key={t}>{t}</MetaTag>
            ))}
          </div>
        </>
      )}

      {/* TV Appearances */}
      {showProfile?.actorName && (
        <div className="text-xs text-[var(--text-secondary)]">
          Played by <span className="text-[var(--text-primary)] font-medium">{showProfile.actorName}</span>
        </div>
      )}

      {/* Quick actions */}
      <Divider />
      <div className="flex flex-wrap gap-2">
        <ActionButton label="Show on Map" onClick={handleShowOnMap} icon={<IconMap />} />
        <ActionButton label="Relationships" onClick={handleShowRelationships} icon={<IconGraph />} />
        <ActionButton label="Family Tree" onClick={handleShowFamilyTree} icon={<IconTree />} />
      </div>
    </div>
  );
}

// ===========================================================================
// House Detail
// ===========================================================================

function HouseDetail({
  atlas,
  house,
  enrichedStore,
}: {
  atlas: AtlasStore;
  house: AtlasHouse;
  enrichedStore: EnrichedDataStore | null;
}) {
  const selectCharacter = useAppStore((s) => s.selectCharacter);
  const selectHouse = useAppStore((s) => s.selectHouse);
  const selectPlace = useAppStore((s) => s.selectPlace);
  const selectEvent = useAppStore((s) => s.selectEvent);
  const selectBattle = useAppStore((s) => s.selectBattle);
  const [coaFailed, setCoaFailed] = useState(false);

  const currentLord = useMemo(() => getCharacter(atlas, house.currentLordId), [atlas, house.currentLordId]);
  const founder = useMemo(() => getCharacter(atlas, house.founderId), [atlas, house.founderId]);
  const heir = useMemo(() => getCharacter(atlas, house.heirId), [atlas, house.heirId]);
  const cadetBranches = useMemo(() => getHouseCadetBranches(atlas, house), [atlas, house]);
  const swornMembers = useMemo(() => getHouseSwornMembers(atlas, house), [atlas, house]);

  // Find seat as a Place
  const seatPlace = useMemo(() => {
    if (!house.seats.length) return null;
    const seatName = house.seats.find(Boolean);
    if (!seatName) return null;
    return atlas.maps.places.find(
      (p) => p.name.toLowerCase() === seatName.toLowerCase(),
    ) ?? null;
  }, [atlas.maps.places, house.seats]);

  // Find events and battles involving this house
  const houseEvents = useMemo(() => {
    if (!enrichedStore) return [];
    const houseName = house.name.toLowerCase();
    return enrichedStore.events.filter((e) =>
      e.involvedHouses.some((h) => h.toLowerCase() === houseName),
    );
  }, [enrichedStore, house.name]);

  const houseBattles = useMemo(() => {
    if (!enrichedStore) return [];
    const houseName = house.name.toLowerCase();
    return enrichedStore.battles.filter(
      (b) =>
        b.attackers.houses.some((h) => h.toLowerCase() === houseName) ||
        b.defenders.houses.some((h) => h.toLowerCase() === houseName),
    );
  }, [enrichedStore, house.name]);

  const VISIBLE_SWORN = 10;

  return (
    <div className="flex flex-col gap-3">
      {/* Coat of arms */}
      {house.coatOfArmsImageUrl && !coaFailed && (
        <div className="w-full aspect-square max-w-[160px] mx-auto rounded-lg overflow-hidden bg-[var(--bg-elevated)] p-2">
          <img
            src={house.coatOfArmsImageUrl}
            alt={`${house.name} coat of arms`}
            className="w-full h-full object-contain"
            loading="lazy"
            onError={() => setCoaFailed(true)}
          />
        </div>
      )}

      {/* Name */}
      <h2 className="font-[Cinzel] text-xl font-semibold text-[var(--text-gold)] leading-tight">
        {house.name}
      </h2>

      {/* Words / motto */}
      {house.words && (
        <blockquote className="border-l-2 border-[var(--accent-primary)]/40 pl-3 py-1">
          <p className="font-[Cormorant_Garamond] italic text-sm text-[var(--text-secondary)] leading-relaxed">
            &ldquo;{house.words}&rdquo;
          </p>
        </blockquote>
      )}

      {/* Region, seat, founded */}
      <div className="flex flex-wrap gap-1.5">
        {house.region && <MetaTag>{house.region}</MetaTag>}
        {house.seats.filter(Boolean).map((seat) => (
          <MetaTag key={seat}>{seat}</MetaTag>
        ))}
      </div>

      {(house.founded || house.diedOut) && (
        <div className="text-xs text-[var(--text-secondary)] space-y-0.5">
          {house.founded && <p>Founded: {house.founded}</p>}
          {house.diedOut && <p>Died out: {house.diedOut}</p>}
        </div>
      )}

      {/* Seat as clickable location */}
      {seatPlace && (
        <>
          <Divider />
          <SectionHeading>Seat</SectionHeading>
          <EntityChip
            type="place"
            label={seatPlace.name}
            onClick={() => selectPlace(seatPlace.id, seatPlace.name)}
          />
        </>
      )}

      {/* Titles */}
      {house.titles.length > 0 && house.titles[0] !== "" && (
        <>
          <Divider />
          <SectionHeading>Titles</SectionHeading>
          <div className="flex flex-wrap gap-1">
            {house.titles.filter(Boolean).map((t) => (
              <MetaTag key={t}>{t}</MetaTag>
            ))}
          </div>
        </>
      )}

      {/* Coat of arms description */}
      {house.coatOfArms && (
        <>
          <Divider />
          <SectionHeading>Coat of Arms</SectionHeading>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{house.coatOfArms}</p>
        </>
      )}

      {/* Key members */}
      {(currentLord || founder || heir) && (
        <>
          <Divider />
          <SectionHeading>Key Members</SectionHeading>
          <div className="flex flex-col gap-1.5">
            {currentLord && (
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-[var(--text-tertiary)] w-14 shrink-0">Lord</span>
                <EntityChip
                  type="character"
                  label={currentLord.displayName}
                  onClick={() => selectCharacter(currentLord.id, currentLord.displayName)}
                />
              </div>
            )}
            {founder && (
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-[var(--text-tertiary)] w-14 shrink-0">Founder</span>
                <EntityChip
                  type="character"
                  label={founder.displayName}
                  onClick={() => selectCharacter(founder.id, founder.displayName)}
                />
              </div>
            )}
            {heir && (
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-[var(--text-tertiary)] w-14 shrink-0">Heir</span>
                <EntityChip
                  type="character"
                  label={heir.displayName}
                  onClick={() => selectCharacter(heir.id, heir.displayName)}
                />
              </div>
            )}
          </div>
        </>
      )}

      {/* Sworn members */}
      {swornMembers.length > 0 && (
        <>
          <Divider />
          <SectionHeading>Sworn Members ({swornMembers.length})</SectionHeading>
          <div className="flex flex-wrap gap-1 max-h-[280px] overflow-y-auto">
            {swornMembers.slice(0, VISIBLE_SWORN).map((member) => (
              <EntityChip
                key={member.id}
                type="character"
                label={member.displayName}
                onClick={() => selectCharacter(member.id, member.displayName)}
              />
            ))}
            {swornMembers.length > VISIBLE_SWORN && (
              <span className="text-[10px] text-[var(--text-tertiary)] pt-1">
                + {swornMembers.length - VISIBLE_SWORN} more
              </span>
            )}
          </div>
        </>
      )}

      {/* Key Events */}
      {houseEvents.length > 0 && (
        <>
          <Divider />
          <SectionHeading>Key Events ({houseEvents.length})</SectionHeading>
          <div className="flex flex-col gap-1 max-h-[200px] overflow-y-auto">
            {houseEvents.slice(0, 12).map((evt) => (
              <EntityChip
                key={evt.id}
                type="event"
                label={evt.name}
                subtitle={`S${evt.season}E${evt.episode}`}
                onClick={() => selectEvent(evt.id, evt.name)}
              />
            ))}
          </div>
        </>
      )}

      {/* Battles */}
      {houseBattles.length > 0 && (
        <>
          <Divider />
          <SectionHeading>Battles ({houseBattles.length})</SectionHeading>
          <div className="flex flex-col gap-1 max-h-[200px] overflow-y-auto">
            {houseBattles.map((battle) => (
              <EntityChip
                key={battle.id}
                type="battle"
                label={battle.name}
                subtitle={`S${battle.season}E${battle.episode}`}
                onClick={() => selectBattle(battle.id, battle.name)}
              />
            ))}
          </div>
        </>
      )}

      {/* Cadet branches */}
      {cadetBranches.length > 0 && (
        <>
          <Divider />
          <SectionHeading>Cadet Branches</SectionHeading>
          <div className="flex flex-wrap gap-1.5">
            {cadetBranches.map((branch) => (
              <EntityChip
                key={branch.id}
                type="house"
                label={branch.name}
                subtitle={branch.region}
                onClick={() => selectHouse(branch.id, branch.name)}
              />
            ))}
          </div>
        </>
      )}

      {/* Ancestral weapons */}
      {house.ancestralWeapons.length > 0 && house.ancestralWeapons[0] !== "" && (
        <>
          <Divider />
          <SectionHeading>Ancestral Weapons</SectionHeading>
          <div className="flex flex-wrap gap-1">
            {house.ancestralWeapons.filter(Boolean).map((w) => (
              <MetaTag key={w}>{w}</MetaTag>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ===========================================================================
// Event Detail
// ===========================================================================

function EventDetail({
  atlas,
  eventId,
  enrichedStore,
}: {
  atlas: AtlasStore;
  eventId: string;
  enrichedStore: EnrichedDataStore;
}) {
  const selectCharacter = useAppStore((s) => s.selectCharacter);
  const selectHouse = useAppStore((s) => s.selectHouse);
  const selectPlace = useAppStore((s) => s.selectPlace);
  const selectEvent = useAppStore((s) => s.selectEvent);

  const details = useMemo(() => getEventDetails(enrichedStore, eventId), [enrichedStore, eventId]);

  if (!details) {
    return (
      <div className="text-xs text-[var(--text-tertiary)] text-center py-8">Event not found.</div>
    );
  }

  const { event, relatedEvents } = details;
  const typeColor = eventTypeColor(event.type);

  // Resolve involved characters
  const characterChips = useMemo(() => {
    return event.involvedCharacters.map((name) => {
      const found = atlas.characters.find(
        (c) =>
          c.displayName.toLowerCase() === name.toLowerCase() ||
          c.name.toLowerCase() === name.toLowerCase(),
      );
      return { name, character: found ?? null };
    });
  }, [event.involvedCharacters, atlas.characters]);

  // Resolve involved houses
  const houseChips = useMemo(() => {
    return event.involvedHouses.map((name) => {
      const found = atlas.houses.find(
        (h) => h.name.toLowerCase() === name.toLowerCase(),
      );
      return { name, house: found ?? null };
    });
  }, [event.involvedHouses, atlas.houses]);

  // Resolve location to a place
  const locationPlace = useMemo(() => {
    return atlas.maps.places.find(
      (p) => p.name.toLowerCase() === event.locationName.toLowerCase(),
    ) ?? null;
  }, [atlas.maps.places, event.locationName]);

  return (
    <div className="flex flex-col gap-3">
      {/* Header */}
      <div className="flex flex-col gap-1.5">
        <h2 className="font-[Cinzel] text-xl font-semibold text-[var(--text-gold)] leading-tight">
          {event.name}
        </h2>
        <div className="flex flex-wrap items-center gap-1.5">
          <MetaTag color={typeColor}>{event.type.replace(/_/g, " ")}</MetaTag>
          <ImportanceStars importance={event.importance} />
        </div>
      </div>

      {/* Description */}
      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{event.description}</p>

      {/* When */}
      <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
        <span className="text-[var(--text-tertiary)]"><IconClock size={12} /></span>
        Season {event.season}, Episode {event.episode}
        <span className="text-[var(--text-tertiary)]">&middot;</span>
        <span className="italic">{event.episodeTitle}</span>
      </div>

      {/* Where */}
      {event.locationName && (
        <>
          <Divider />
          <SectionHeading>Where</SectionHeading>
          {locationPlace ? (
            <EntityChip
              type="place"
              label={locationPlace.name}
              onClick={() => selectPlace(locationPlace.id, locationPlace.name)}
            />
          ) : (
            <MetaTag>{event.locationName}</MetaTag>
          )}
        </>
      )}

      {/* Who Was Involved */}
      {characterChips.length > 0 && (
        <>
          <Divider />
          <SectionHeading>Who Was Involved</SectionHeading>
          <div className="flex flex-wrap gap-1.5">
            {characterChips.map(({ name, character: c }) =>
              c ? (
                <EntityChip
                  key={c.id}
                  type="character"
                  label={c.displayName}
                  onClick={() => selectCharacter(c.id, c.displayName)}
                />
              ) : (
                <MetaTag key={name}>{name}</MetaTag>
              ),
            )}
          </div>
        </>
      )}

      {/* Houses Involved */}
      {houseChips.length > 0 && (
        <>
          <Divider />
          <SectionHeading>Houses Involved</SectionHeading>
          <div className="flex flex-wrap gap-1.5">
            {houseChips.map(({ name, house: h }) =>
              h ? (
                <EntityChip
                  key={h.id}
                  type="house"
                  label={h.name}
                  onClick={() => selectHouse(h.id, h.name)}
                />
              ) : (
                <MetaTag key={name}>{name}</MetaTag>
              ),
            )}
          </div>
        </>
      )}

      {/* Consequences */}
      {event.consequences.length > 0 && (
        <>
          <Divider />
          <SectionHeading>Consequences</SectionHeading>
          <ul className="flex flex-col gap-1 pl-3">
            {event.consequences.map((c, i) => (
              <li key={i} className="text-xs text-[var(--text-secondary)] leading-relaxed list-disc list-outside ml-1">
                {c}
              </li>
            ))}
          </ul>
        </>
      )}

      {/* Related Events */}
      {relatedEvents.length > 0 && (
        <>
          <Divider />
          <SectionHeading>Related Events</SectionHeading>
          <div className="flex flex-col gap-1.5">
            {relatedEvents.map((re) => (
              <EntityChip
                key={re.id}
                type="event"
                label={re.name}
                subtitle={`S${re.season}E${re.episode}`}
                onClick={() => selectEvent(re.id, re.name)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ===========================================================================
// Battle Detail
// ===========================================================================

function BattleDetail({
  atlas,
  battleId,
  enrichedStore,
}: {
  atlas: AtlasStore;
  battleId: string;
  enrichedStore: EnrichedDataStore;
}) {
  const selectCharacter = useAppStore((s) => s.selectCharacter);
  const selectPlace = useAppStore((s) => s.selectPlace);

  const battle = useMemo(() => getBattleDetails(enrichedStore, battleId), [enrichedStore, battleId]);

  if (!battle) {
    return (
      <div className="text-xs text-[var(--text-tertiary)] text-center py-8">Battle not found.</div>
    );
  }

  // Resolve location
  const locationPlace = useMemo(() => {
    return atlas.maps.places.find(
      (p) => p.name.toLowerCase() === battle.locationName.toLowerCase(),
    ) ?? null;
  }, [atlas.maps.places, battle.locationName]);

  // Resolve commanders to atlas characters
  const resolveCommanders = useCallback(
    (names: string[]) =>
      names.map((name) => {
        const found = atlas.characters.find(
          (c) =>
            c.displayName.toLowerCase() === name.toLowerCase() ||
            c.name.toLowerCase() === name.toLowerCase(),
        );
        return { name, character: found ?? null };
      }),
    [atlas.characters],
  );

  const attackerCommanders = useMemo(() => resolveCommanders(battle.attackers.commanders), [resolveCommanders, battle]);
  const defenderCommanders = useMemo(() => resolveCommanders(battle.defenders.commanders), [resolveCommanders, battle]);

  const isAttackerVictor = battle.victor.toLowerCase().includes(battle.attackers.houses[0]?.toLowerCase() ?? "---");

  return (
    <div className="flex flex-col gap-3">
      {/* Header */}
      <div className="flex flex-col gap-1.5">
        <h2 className="font-[Cinzel] text-xl font-semibold text-[var(--text-gold)] leading-tight">
          {battle.name}
        </h2>
        <div className="flex flex-wrap items-center gap-1.5">
          <MetaTag color="#ef4444">{battle.type}</MetaTag>
          <MetaTag>S{battle.season}E{battle.episode}</MetaTag>
        </div>
      </div>

      {/* Description */}
      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{battle.description}</p>

      {/* Location */}
      {battle.locationName && (
        <>
          <Divider />
          <SectionHeading>Location</SectionHeading>
          {locationPlace ? (
            <EntityChip
              type="place"
              label={locationPlace.name}
              onClick={() => selectPlace(locationPlace.id, locationPlace.name)}
            />
          ) : (
            <MetaTag>{battle.locationName}</MetaTag>
          )}
        </>
      )}

      {/* Attacker vs Defender */}
      <Divider />
      <div className="grid grid-cols-2 gap-3">
        {/* Attackers */}
        <div className={`flex flex-col gap-2 p-2.5 rounded-lg border ${isAttackerVictor ? "bg-emerald-950/20 border-emerald-800/30" : "bg-red-950/20 border-red-900/20"}`}>
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <IconSwords size={11} />
            <span>Attackers</span>
          </div>
          <span className="text-[10px] text-[var(--text-primary)] font-medium">{battle.attackers.name}</span>
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] text-[var(--text-tertiary)]">Commanders:</span>
            {attackerCommanders.map(({ name, character: c }) =>
              c ? (
                <EntityChip
                  key={c.id}
                  type="character"
                  label={c.displayName}
                  onClick={() => selectCharacter(c.id, c.displayName)}
                />
              ) : (
                <span key={name} className="text-[10px] text-[var(--text-secondary)]">{name}</span>
              ),
            )}
          </div>
          <div className="text-[10px] text-[var(--text-tertiary)]">
            <div>Strength: {battle.attackers.strength}</div>
            <div>Casualties: {battle.attackers.casualties}</div>
          </div>
          {isAttackerVictor && (
            <span className="text-[10px] font-semibold text-emerald-400 uppercase">Victor</span>
          )}
        </div>

        {/* Defenders */}
        <div className={`flex flex-col gap-2 p-2.5 rounded-lg border ${!isAttackerVictor ? "bg-emerald-950/20 border-emerald-800/30" : "bg-red-950/20 border-red-900/20"}`}>
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <IconShield size={11} />
            <span>Defenders</span>
          </div>
          <span className="text-[10px] text-[var(--text-primary)] font-medium">{battle.defenders.name}</span>
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] text-[var(--text-tertiary)]">Commanders:</span>
            {defenderCommanders.map(({ name, character: c }) =>
              c ? (
                <EntityChip
                  key={c.id}
                  type="character"
                  label={c.displayName}
                  onClick={() => selectCharacter(c.id, c.displayName)}
                />
              ) : (
                <span key={name} className="text-[10px] text-[var(--text-secondary)]">{name}</span>
              ),
            )}
          </div>
          <div className="text-[10px] text-[var(--text-tertiary)]">
            <div>Strength: {battle.defenders.strength}</div>
            <div>Casualties: {battle.defenders.casualties}</div>
          </div>
          {!isAttackerVictor && (
            <span className="text-[10px] font-semibold text-emerald-400 uppercase">Victor</span>
          )}
        </div>
      </div>

      {/* Outcome */}
      <div className="text-xs text-[var(--text-secondary)] leading-relaxed">{battle.outcome}</div>

      {/* Key Moments */}
      {battle.keyMoments.length > 0 && (
        <>
          <Divider />
          <SectionHeading>Key Moments</SectionHeading>
          <ol className="flex flex-col gap-1.5 pl-4">
            {battle.keyMoments.map((moment, i) => (
              <li key={i} className="text-xs text-[var(--text-secondary)] leading-relaxed list-decimal list-outside">
                {moment}
              </li>
            ))}
          </ol>
        </>
      )}

      {/* Significance */}
      {battle.significance && (
        <>
          <Divider />
          <SectionHeading>Significance</SectionHeading>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{battle.significance}</p>
        </>
      )}

      {/* Casualties */}
      {battle.casualties_estimate > 0 && (
        <>
          <Divider />
          <SectionHeading>Estimated Casualties</SectionHeading>
          <div className="flex items-center gap-2">
            <span className="text-red-400"><IconSkull size={14} /></span>
            <span className="text-lg font-[Cinzel] font-bold text-red-400">
              {battle.casualties_estimate.toLocaleString()}
            </span>
          </div>
        </>
      )}
    </div>
  );
}

// ===========================================================================
// Empty State
// ===========================================================================

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-4 py-8">
      <div className="text-[var(--text-tertiary)] mb-3">
        <IconMap />
      </div>
      <p className="text-xs text-[var(--text-tertiary)]">
        Select a location, character, house, or event to explore the world of Westeros.
      </p>
    </div>
  );
}

// ===========================================================================
// Main DetailPanel
// ===========================================================================

// ===========================================================================
// Snap point type & constants
// ===========================================================================

type SnapPoint = number | string;

const SNAP_PEEK: SnapPoint = "120px";
const SNAP_HALF: SnapPoint = 0.5;
const SNAP_FULL: SnapPoint = 0.9;
const SNAP_POINTS: SnapPoint[] = [SNAP_PEEK, SNAP_HALF, SNAP_FULL];

// ===========================================================================
// Entity type icon for the peek header
// ===========================================================================

const ENTITY_TYPE_ICONS: Record<string, React.ReactNode> = {
  character: <IconPerson size={11} />,
  house: <IconShield size={11} />,
  place: <IconCastle size={11} />,
  event: <IconClock size={11} />,
  battle: <IconSwords size={11} />,
};

const ENTITY_TYPE_LABELS: Record<string, string> = {
  character: "Character",
  house: "House",
  place: "Location",
  event: "Event",
  battle: "Battle",
};

// ===========================================================================
// Main DetailPanel
// ===========================================================================

export default function DetailPanel() {
  const atlas = useAppStore((s) => s.atlas);
  const enrichedData = useAppStore((s) => s.enrichedData);
  const detailPanelOpen = useAppStore((s) => s.detailPanelOpen);
  const selectedCharacterId = useAppStore((s) => s.selectedCharacterId);
  const selectedHouseId = useAppStore((s) => s.selectedHouseId);
  const selectedPlaceId = useAppStore((s) => s.selectedPlaceId);
  const selectedEventId = useAppStore((s) => s.selectedEventId);
  const selectedBattleId = useAppStore((s) => s.selectedBattleId);
  const closeDetailPanel = useAppStore((s) => s.closeDetailPanel);
  const goBack = useAppStore((s) => s.goBack);
  const breadcrumbs = useAppStore((s) => s.breadcrumbs);
  const loadEnrichedData = useAppStore((s) => s.loadEnrichedData);
  const enrichedStatus = useAppStore((s) => s.enrichedStatus);

  const canGoBack = breadcrumbs.length > 1;
  const isMobile = useIsMobile();

  // ----- Mobile bottom-sheet snap state -----
  const [activeSnap, setActiveSnap] = useState<SnapPoint>(SNAP_HALF);
  const prevEntityKeyRef = useRef<string | null>(null);

  // Compute a stable key for the currently-selected entity so we know when it changes
  const entityKey = selectedCharacterId
    ?? selectedHouseId
    ?? selectedPlaceId
    ?? selectedEventId
    ?? selectedBattleId
    ?? null;

  // Reset to half snap whenever the selected entity changes
  useEffect(() => {
    if (entityKey && entityKey !== prevEntityKeyRef.current) {
      setActiveSnap(SNAP_HALF);
    }
    prevEntityKeyRef.current = entityKey;
  }, [entityKey]);

  // Lazy-load enriched data on first open
  useEffect(() => {
    if (detailPanelOpen && enrichedStatus === "idle") {
      loadEnrichedData();
    }
  }, [detailPanelOpen, enrichedStatus, loadEnrichedData]);

  // Resolve selected entities
  const character = useMemo(
    () => (atlas ? getCharacter(atlas, selectedCharacterId) : null),
    [atlas, selectedCharacterId],
  );
  const house = useMemo(
    () => (atlas ? getHouse(atlas, selectedHouseId) : null),
    [atlas, selectedHouseId],
  );
  const place = useMemo(
    () => (atlas ? getPlace(atlas, selectedPlaceId) : null),
    [atlas, selectedPlaceId],
  );

  // Derive entity name and type for the peek header
  const entityMeta = useMemo(() => {
    if (character) return { name: character.displayName, type: "character" };
    if (house) return { name: house.name, type: "house" };
    if (place) return { name: place.name, type: "place" };
    if (selectedEventId && enrichedData) {
      const evt = enrichedData.events.find((e) => e.id === selectedEventId);
      if (evt) return { name: evt.name, type: "event" };
    }
    if (selectedBattleId && enrichedData) {
      const battle = enrichedData.battles.find((b) => b.id === selectedBattleId);
      if (battle) return { name: battle.name, type: "battle" };
    }
    return null;
  }, [character, house, place, selectedEventId, selectedBattleId, enrichedData]);

  // Escape key: go back if there's history, otherwise close
  useEffect(() => {
    if (!detailPanelOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        const currentBreadcrumbs = useAppStore.getState().breadcrumbs;
        if (currentBreadcrumbs.length > 1) {
          goBack();
        } else {
          closeDetailPanel();
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [detailPanelOpen, closeDetailPanel, goBack]);

  if (!detailPanelOpen) return null;

  const panelContent = atlas && character ? (
    <CharacterDetail atlas={atlas} character={character} enrichedStore={enrichedData} />
  ) : atlas && house ? (
    <HouseDetail atlas={atlas} house={house} enrichedStore={enrichedData} />
  ) : atlas && place ? (
    <PlaceDetail atlas={atlas} place={place} enrichedStore={enrichedData} />
  ) : atlas && selectedEventId && enrichedData ? (
    <EventDetail atlas={atlas} eventId={selectedEventId} enrichedStore={enrichedData} />
  ) : atlas && selectedBattleId && enrichedData ? (
    <BattleDetail atlas={atlas} battleId={selectedBattleId} enrichedStore={enrichedData} />
  ) : (
    <EmptyState />
  );

  // ----- Determine which sections to show based on snap -----
  const isAtPeek = activeSnap === SNAP_PEEK;
  const isAtFull = activeSnap === SNAP_FULL;

  // ----- Mobile: Vaul Drawer -----
  if (isMobile) {
    return (
      <Drawer.Root
        open={detailPanelOpen}
        onOpenChange={(open) => {
          if (!open) closeDetailPanel();
        }}
        snapPoints={SNAP_POINTS}
        activeSnapPoint={activeSnap}
        setActiveSnapPoint={setActiveSnap as (snapPoint: string | number | null) => void}
        modal={false}
      >
        <Drawer.Portal>
          <Drawer.Content
            aria-label="Detail panel"
            className="fixed inset-x-0 bottom-0 z-40 flex flex-col rounded-t-2xl bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] outline-none"
            style={{ maxHeight: "90vh" }}
          >
            {/* ---- Drag handle ---- */}
            <div className="flex justify-center pt-3 pb-2 shrink-0">
              <div className="w-10 h-1 rounded-full bg-[var(--accent-primary)]" />
            </div>

            {/* ---- Peek header: always visible ---- */}
            <div className="flex items-center gap-2 px-4 pb-2 shrink-0">
              {canGoBack && (
                <button
                  type="button"
                  onClick={goBack}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/20 border border-[var(--accent-primary)]/25 hover:border-[var(--accent-primary)]/40 transition-all duration-150 cursor-pointer"
                  aria-label="Go back to previous item"
                >
                  <IconArrowLeft size={14} />
                </button>
              )}
              {entityMeta && (
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <h2 className="font-[Cinzel] text-base font-semibold text-[var(--text-gold)] truncate leading-tight">
                    {entityMeta.name}
                  </h2>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-medium rounded-full bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] shrink-0">
                    {ENTITY_TYPE_ICONS[entityMeta.type]}
                    {ENTITY_TYPE_LABELS[entityMeta.type]}
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={closeDetailPanel}
                className="p-1.5 rounded-lg hover:bg-white/[0.08] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors shrink-0"
                aria-label="Close detail panel"
              >
                <IconClose />
              </button>
            </div>

            {/* ---- "Swipe up" hint at peek ---- */}
            {isAtPeek && (
              <div className="flex justify-center pb-2">
                <span className="text-[10px] text-[var(--text-tertiary)] animate-pulse">
                  Swipe up for more
                </span>
              </div>
            )}

            {/* ---- Main content: hidden at peek ---- */}
            {!isAtPeek && (
              <div
                className={`flex flex-col min-h-0 flex-1 ${isAtFull ? "overflow-y-auto" : "overflow-hidden"}`}
              >
                <BreadcrumbTrail />
                <div className="px-4 pb-6" style={{ paddingBottom: "calc(24px + env(safe-area-inset-bottom))" }}>
                  {panelContent}
                </div>
              </div>
            )}
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    );
  }

  // ----- Desktop: side panel (unchanged) -----
  return (
    <aside
      aria-label="Detail panel"
      className="hidden md:flex shrink-0 w-[400px] border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] flex-col overflow-hidden transition-all duration-200"
    >
      {/* Navigation header */}
      <div className="flex items-center gap-2 px-4 pt-3 pb-2 shrink-0">
        {/* Back button */}
        {canGoBack && (
          <button
            type="button"
            onClick={goBack}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/20 border border-[var(--accent-primary)]/25 hover:border-[var(--accent-primary)]/40 transition-all duration-150 cursor-pointer"
            aria-label="Go back to previous item"
            title="Go back (Esc)"
          >
            <IconArrowLeft size={14} />
            <span>Back</span>
          </button>
        )}
        {!canGoBack && (
          <span className="text-[10px] font-semibold text-[var(--text-tertiary)] uppercase tracking-wider">Details</span>
        )}
        <div className="flex-1" />
        {/* Close button */}
        <button
          type="button"
          onClick={closeDetailPanel}
          className="p-1.5 rounded-lg hover:bg-white/[0.08] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors"
          aria-label="Close detail panel"
          title="Close panel"
        >
          <IconClose />
        </button>
      </div>
      <BreadcrumbTrail />
      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto px-4 pb-6">
        {panelContent}
      </div>
    </aside>
  );
}
