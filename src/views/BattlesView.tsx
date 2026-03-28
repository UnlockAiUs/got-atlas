import { useEffect, useMemo, useState } from "react";
import { useAppStore } from "../stores/atlasStore";

// ---------------------------------------------------------------------------
// House color mapping
// ---------------------------------------------------------------------------

const HOUSE_COLORS: Record<string, string> = {
  Stark: "#81A1C1",
  Targaryen: "#E05A4A",
  Lannister: "#EAB64D",
  Baratheon: "#E8D08C",
  "Night's Watch": "#A1B1C4",
  Wildlings: "#8B7441",
  "White Walkers": "#88C0D0",
  Bolton: "#8B0000",
  Frey: "#666360",
  Living: "#C8A951",
  Dead: "#88C0D0",
};

function getHouseColor(house: string): string {
  return HOUSE_COLORS[house] ?? "#A8A5A0";
}

// ---------------------------------------------------------------------------
// Battle data
// ---------------------------------------------------------------------------

interface BattleData {
  id: string;
  name: string;
  season: number;
  episode: number;
  location: string;
  attackerHouse: string;
  defenderHouse: string;
  victor: string;
  significance: string;
  casualties: string;
}

const BATTLES: BattleData[] = [
  {
    id: "blackwater",
    name: "Battle of the Blackwater",
    season: 2,
    episode: 9,
    location: "King's Landing",
    attackerHouse: "Baratheon",
    defenderHouse: "Lannister",
    victor: "Lannister",
    significance:
      "Stannis Baratheon's fleet was destroyed by wildfire, securing Lannister control of the Iron Throne. The Tyrell-Lannister alliance proved decisive.",
    casualties: "Thousands lost at sea to wildfire; heavy infantry losses on both sides",
  },
  {
    id: "red-wedding",
    name: "Red Wedding",
    season: 3,
    episode: 9,
    location: "The Twins",
    attackerHouse: "Frey",
    defenderHouse: "Stark",
    victor: "Frey",
    significance:
      "The massacre of Robb Stark, his mother Catelyn, and his bannermen shattered the Northern independence movement. A devastating betrayal of guest right.",
    casualties: "Robb Stark, Catelyn Stark, and most of the Northern army leadership slain",
  },
  {
    id: "castle-black",
    name: "Battle of Castle Black",
    season: 4,
    episode: 9,
    location: "Castle Black",
    attackerHouse: "Wildlings",
    defenderHouse: "Night's Watch",
    victor: "Night's Watch",
    significance:
      "The Night's Watch held the Wall against Mance Rayder's massive wildling host. Stannis Baratheon's timely arrival sealed the victory.",
    casualties: "Heavy wildling losses; significant Night's Watch casualties including key rangers",
  },
  {
    id: "hardhome",
    name: "Massacre at Hardhome",
    season: 5,
    episode: 8,
    location: "Hardhome",
    attackerHouse: "White Walkers",
    defenderHouse: "Night's Watch",
    victor: "White Walkers",
    significance:
      "Jon Snow witnessed the true scale of the White Walker threat as thousands of wildlings were slaughtered and raised as wights. Valyrian steel was proven effective against the Others.",
    casualties: "Tens of thousands of wildlings killed and reanimated; catastrophic losses",
  },
  {
    id: "battle-of-bastards",
    name: "Battle of the Bastards",
    season: 6,
    episode: 9,
    location: "Winterfell",
    attackerHouse: "Stark",
    defenderHouse: "Bolton",
    victor: "Stark",
    significance:
      "Jon Snow and Sansa Stark reclaimed Winterfell from Ramsay Bolton, restoring Stark rule in the North. The Knights of the Vale turned the tide at the last moment.",
    casualties: "Massive losses on both sides; Bolton forces annihilated; Rickon Stark killed",
  },
  {
    id: "loot-train",
    name: "Loot Train Attack",
    season: 7,
    episode: 4,
    location: "The Reach",
    attackerHouse: "Targaryen",
    defenderHouse: "Lannister",
    victor: "Targaryen",
    significance:
      "Daenerys unleashed Drogon against the Lannister army for the first time in Westeros. The devastating attack demonstrated the overwhelming power of dragonfire in open battle.",
    casualties: "Lannister supply train destroyed; hundreds burned alive; Targaryen losses minimal",
  },
  {
    id: "long-night",
    name: "The Long Night",
    season: 8,
    episode: 3,
    location: "Winterfell",
    attackerHouse: "Dead",
    defenderHouse: "Living",
    victor: "Living",
    significance:
      "The combined forces of the living made their last stand against the Night King and his army of the dead. Arya Stark struck the killing blow, ending the Long Night.",
    casualties:
      "Catastrophic losses for the living; Dothraki nearly wiped out; Jorah Mormont, Theon Greyjoy among the fallen",
  },
  {
    id: "kings-landing",
    name: "Battle of King's Landing",
    season: 8,
    episode: 5,
    location: "King's Landing",
    attackerHouse: "Targaryen",
    defenderHouse: "Lannister",
    victor: "Targaryen",
    significance:
      "Daenerys destroyed King's Landing with dragonfire despite the city's surrender, killing countless civilians. The fall of Cersei Lannister ended the dynasty's hold on the throne.",
    casualties:
      "Hundreds of thousands of civilians dead; Lannister forces obliterated; Cersei and Jaime Lannister killed",
  },
];

// ---------------------------------------------------------------------------
// Stats helpers
// ---------------------------------------------------------------------------

interface BattleStats {
  totalBattles: number;
  totalCasualtiesEstimate: string;
  deadliestBattle: string;
  victoriesByHouse: Array<{ house: string; wins: number }>;
}

function computeStats(battles: BattleData[]): BattleStats {
  const victoryCounts = new Map<string, number>();
  for (const battle of battles) {
    const count = victoryCounts.get(battle.victor) ?? 0;
    victoryCounts.set(battle.victor, count + 1);
  }

  const victoriesByHouse = Array.from(victoryCounts.entries())
    .map(([house, wins]) => ({ house, wins }))
    .sort((a, b) => b.wins - a.wins);

  return {
    totalBattles: battles.length,
    totalCasualtiesEstimate: "~300,000+",
    deadliestBattle: "Battle of King's Landing",
    victoriesByHouse,
  };
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function EpisodeBadge({ season, episode }: { season: number; episode: number }) {
  return (
    <div
      style={{
        position: "absolute",
        top: 12,
        right: 12,
        background: "var(--bg-overlay)",
        border: "1px solid var(--border-medium)",
        borderRadius: 6,
        padding: "2px 8px",
        fontFamily: "'Inter', sans-serif",
        fontSize: 11,
        fontWeight: 600,
        color: "var(--text-gold)",
        letterSpacing: "0.5px",
      }}
    >
      S{season}E{episode}
    </div>
  );
}

function VictoryBadge({ isVictor }: { isVictor: boolean }) {
  return (
    <span
      style={{
        display: "inline-block",
        padding: "2px 10px",
        borderRadius: 4,
        fontSize: 11,
        fontWeight: 600,
        fontFamily: "'Inter', sans-serif",
        letterSpacing: "0.3px",
        background: isVictor ? "rgba(76, 175, 80, 0.15)" : "rgba(139, 0, 0, 0.15)",
        color: isVictor ? "#66BB6A" : "#E05A4A",
        border: isVictor ? "1px solid rgba(76, 175, 80, 0.3)" : "1px solid rgba(139, 0, 0, 0.3)",
      }}
    >
      {isVictor ? "Victory" : "Defeat"}
    </span>
  );
}

function HouseColumn({
  role,
  house,
  isVictor,
  accentColor,
}: {
  role: string;
  house: string;
  isVictor: boolean;
  accentColor: string;
}) {
  return (
    <div style={{ flex: 1, textAlign: "center", opacity: isVictor ? 1 : 0.6 }}>
      <div
        style={{
          fontFamily: "'Inter', sans-serif",
          fontSize: 10,
          fontWeight: 600,
          textTransform: "uppercase",
          letterSpacing: "1px",
          color: "var(--text-tertiary)",
          marginBottom: 6,
        }}
      >
        {role}
      </div>
      <div
        style={{
          fontFamily: "'Cinzel', serif",
          fontSize: 15,
          fontWeight: 700,
          color: accentColor,
          marginBottom: 6,
        }}
      >
        {house}
      </div>
      <VictoryBadge isVictor={isVictor} />
    </div>
  );
}

function VsDivider() {
  return (
    <div className="battles-vs-divider">
      <div className="battles-vs-divider__line" />
      <div
        style={{
          fontFamily: "'Cinzel', serif",
          fontSize: 12,
          fontWeight: 700,
          color: "var(--blood-bright)",
          padding: "4px 0",
          letterSpacing: "1px",
        }}
      >
        VS
      </div>
      <div className="battles-vs-divider__line" />
    </div>
  );
}

function BattleCard({
  battle,
  animationDelay,
}: {
  battle: BattleData;
  animationDelay: number;
}) {
  const [visible, setVisible] = useState(false);
  const [tooltipVisible, setTooltipVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), animationDelay);
    return () => clearTimeout(timer);
  }, [animationDelay]);

  const attackerColor = getHouseColor(battle.attackerHouse);
  const defenderColor = getHouseColor(battle.defenderHouse);
  const attackerWon = battle.victor === battle.attackerHouse;
  const borderColor = getHouseColor(battle.victor);

  return (
    <div
      className="card p-3 md:p-4"
      style={{
        position: "relative",
        borderTop: `2px solid ${borderColor}`,
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(16px)",
        transition: "opacity 400ms ease-out, transform 400ms ease-out",
      }}
    >
      <EpisodeBadge season={battle.season} episode={battle.episode} />

      {/* Battle name */}
      <h3
        className="text-[15px] md:text-[18px]"
        style={{
          fontFamily: "'Cinzel', serif",
          fontWeight: 700,
          color: "var(--text-primary)",
          marginBottom: 4,
          paddingRight: 64,
        }}
      >
        {battle.name}
      </h3>

      {/* Location */}
      <div
        style={{
          fontFamily: "'Inter', sans-serif",
          fontSize: 12,
          color: "var(--text-secondary)",
          marginBottom: 16,
          display: "flex",
          alignItems: "center",
          gap: 4,
        }}
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
        {battle.location}
      </div>

      {/* Attacker vs Defender — stacks vertically on mobile */}
      <div className="battles-vs-layout">
        <HouseColumn
          role="Attacker"
          house={battle.attackerHouse}
          isVictor={attackerWon}
          accentColor={attackerColor}
        />
        <VsDivider />
        <HouseColumn
          role="Defender"
          house={battle.defenderHouse}
          isVictor={!attackerWon}
          accentColor={defenderColor}
        />
      </div>

      {/* Significance */}
      <p
        style={{
          fontFamily: "'Inter', sans-serif",
          fontSize: 13,
          lineHeight: 1.6,
          color: "var(--text-secondary)",
          marginBottom: 12,
        }}
      >
        {battle.significance}
      </p>

      {/* Casualties */}
      <div
        style={{
          fontFamily: "'Inter', sans-serif",
          fontSize: 11,
          color: "var(--text-tertiary)",
          marginBottom: 16,
          padding: "8px 12px",
          background: "var(--bg-elevated)",
          borderRadius: 8,
          borderLeft: `3px solid var(--blood-primary)`,
        }}
      >
        <span style={{ fontWeight: 600, color: "var(--blood-bright)" }}>Casualties: </span>
        {battle.casualties}
      </div>

      {/* View Details button (disabled) — wrapper captures mouse events since
           disabled buttons do not fire pointer events in many browsers */}
      <div
        style={{ position: "relative", display: "inline-flex", alignItems: "center", gap: 8 }}
        onMouseEnter={() => setTooltipVisible(true)}
        onMouseLeave={() => setTooltipVisible(false)}
        onTouchStart={() => setTooltipVisible(true)}
      >
        <button
          disabled
          className="btn-secondary"
          style={{
            opacity: 0.5,
            cursor: "not-allowed",
            fontSize: 12,
            padding: "6px 16px",
            pointerEvents: "none",
            minHeight: 44,
          }}
        >
          View Details
        </button>
        <span
          className="md:hidden"
          style={{
            fontFamily: "'Inter', sans-serif",
            fontSize: 11,
            color: "var(--text-tertiary)",
            fontStyle: "italic",
          }}
        >
          Coming Soon
        </span>
        {tooltipVisible && (
          <div
            className="hidden md:block"
            style={{
              position: "absolute",
              bottom: "calc(100% + 8px)",
              left: "50%",
              transform: "translateX(-50%)",
              background: "var(--bg-overlay)",
              border: "1px solid var(--border-medium)",
              borderRadius: 6,
              padding: "4px 10px",
              fontFamily: "'Inter', sans-serif",
              fontSize: 11,
              color: "var(--text-secondary)",
              whiteSpace: "nowrap",
              pointerEvents: "none",
              zIndex: 10,
            }}
          >
            Coming Soon
          </div>
        )}
      </div>
    </div>
  );
}

function StatsSidebar({ stats, battles }: { stats: BattleStats; battles: BattleData[] }) {
  return (
    <div
      style={{
        position: "sticky",
        top: 24,
      }}
    >
      <div
        className="card"
        style={{
          borderTop: "2px solid var(--gold-primary)",
          marginBottom: 16,
        }}
      >
        <h3
          style={{
            fontFamily: "'Cinzel', serif",
            fontSize: 16,
            fontWeight: 700,
            color: "var(--text-gold)",
            marginBottom: 16,
          }}
        >
          Battle Statistics
        </h3>

        {/* Total battles */}
        <div style={{ marginBottom: 16 }}>
          <div
            style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: 11,
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "1px",
              color: "var(--text-tertiary)",
              marginBottom: 4,
            }}
          >
            Total Battles
          </div>
          <div
            style={{
              fontFamily: "'Cinzel', serif",
              fontSize: 28,
              fontWeight: 700,
              color: "var(--gold-primary)",
            }}
          >
            {stats.totalBattles}
          </div>
        </div>

        <hr className="divider-ornate" style={{ margin: "12px 0" }} />

        {/* Total casualties */}
        <div style={{ marginBottom: 16 }}>
          <div
            style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: 11,
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "1px",
              color: "var(--text-tertiary)",
              marginBottom: 4,
            }}
          >
            Estimated Casualties
          </div>
          <div
            style={{
              fontFamily: "'Cinzel', serif",
              fontSize: 22,
              fontWeight: 700,
              color: "var(--blood-bright)",
            }}
          >
            {stats.totalCasualtiesEstimate}
          </div>
        </div>

        <hr className="divider-ornate" style={{ margin: "12px 0" }} />

        {/* Deadliest battle */}
        <div style={{ marginBottom: 16 }}>
          <div
            style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: 11,
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "1px",
              color: "var(--text-tertiary)",
              marginBottom: 4,
            }}
          >
            Deadliest Battle
          </div>
          <div
            style={{
              fontFamily: "'Cinzel', serif",
              fontSize: 14,
              fontWeight: 700,
              color: "var(--text-primary)",
            }}
          >
            {stats.deadliestBattle}
          </div>
        </div>

        <hr className="divider-ornate" style={{ margin: "12px 0" }} />

        {/* Victories by house */}
        <div>
          <div
            style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: 11,
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "1px",
              color: "var(--text-tertiary)",
              marginBottom: 8,
            }}
          >
            Victories by House
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {stats.victoriesByHouse.map(({ house, wins }) => (
              <div
                key={house}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: getHouseColor(house),
                      flexShrink: 0,
                    }}
                  />
                  <span
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontSize: 13,
                      color: getHouseColor(house),
                      fontWeight: 600,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {house}
                  </span>
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                    flexShrink: 0,
                  }}
                >
                  {/* Victory bar */}
                  <div
                    style={{
                      width: wins * 28,
                      height: 6,
                      borderRadius: 3,
                      background: getHouseColor(house),
                      opacity: 0.6,
                      transition: "width 600ms ease-out",
                    }}
                  />
                  <span
                    style={{
                      fontFamily: "'Cinzel', serif",
                      fontSize: 14,
                      fontWeight: 700,
                      color: "var(--text-primary)",
                      minWidth: 18,
                      textAlign: "right",
                    }}
                  >
                    {wins}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Seasons covered */}
      <div
        className="card"
        style={{
          borderTop: "2px solid var(--steel-mid)",
        }}
      >
        <div
          style={{
            fontFamily: "'Inter', sans-serif",
            fontSize: 11,
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: "1px",
            color: "var(--text-tertiary)",
            marginBottom: 8,
          }}
        >
          Seasons Covered
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => {
            const hasBattle = battles.some((b) => b.season === s);
            return (
              <div
                key={s}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 6,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: "'Cinzel', serif",
                  fontSize: 13,
                  fontWeight: 700,
                  background: hasBattle ? "var(--bg-overlay)" : "var(--bg-elevated)",
                  color: hasBattle ? "var(--gold-primary)" : "var(--text-disabled)",
                  border: hasBattle
                    ? "1px solid var(--border-medium)"
                    : "1px solid var(--border-subtle)",
                }}
              >
                {s}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Responsive styles
// ---------------------------------------------------------------------------

const battlesResponsiveStyles = /* css */ `
.battles-vs-layout {
  display: flex;
  align-items: center;
  margin-bottom: 16px;
  padding: 12px 0;
  border-top: 1px solid var(--border-subtle);
  border-bottom: 1px solid var(--border-subtle);
}

.battles-vs-divider {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 0 8px;
}
.battles-vs-divider__line {
  width: 1px;
  height: 16px;
  background: var(--border-medium);
}

@media (max-width: 767px) {
  .battles-vs-layout {
    flex-direction: column;
    gap: 4px;
    padding: 10px 0;
  }
  .battles-vs-layout > div:first-child,
  .battles-vs-layout > div:last-child {
    width: 100%;
  }
  .battles-vs-divider {
    flex-direction: row;
    padding: 4px 0;
    width: 100%;
    gap: 8px;
  }
  .battles-vs-divider__line {
    width: 100%;
    height: 1px;
    flex: 1;
  }
}
`;

// ---------------------------------------------------------------------------
// Main BattlesView
// ---------------------------------------------------------------------------

export default function BattlesView() {
  const spoiler = useAppStore((s) => s.spoiler);

  // Filter battles by spoiler gate so users don't see future battles
  const visibleBattles = useMemo(() => {
    return BATTLES.filter((b) => {
      if (b.season < spoiler.maxSeason) return true;
      if (b.season === spoiler.maxSeason) return b.episode <= spoiler.maxEpisode;
      return false;
    });
  }, [spoiler]);

  const stats = useMemo(() => computeStats(visibleBattles), [visibleBattles]);

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        overflowY: "auto",
        overflowX: "hidden",
        background: "var(--bg-base)",
      }}
    >
      <style>{battlesResponsiveStyles}</style>
      {/* Hero section */}
      <div className="px-4 pt-5 pb-4 md:px-8 md:pt-12 md:pb-8 text-center border-b border-[var(--border-subtle)]">
        <h1
          className="heading-gold text-xl md:text-[var(--text-3xl)]"
          style={{ marginBottom: 8 }}
        >
          The Campaigns
        </h1>
        <p className="font-['Inter',sans-serif] text-sm md:text-base text-[var(--text-secondary)] max-w-[560px] mx-auto leading-relaxed">
          Major battles and military engagements that shaped the fate of Westeros,
          from the Blackwater to the fall of King's Landing.
        </p>
        <hr className="divider-ornate" style={{ maxWidth: 240, margin: "16px auto 0" }} />
      </div>

      {/* Main content */}
      <div className="flex gap-4 md:gap-6 px-4 py-4 md:px-8 md:py-6 md:pb-12 max-w-[1280px] mx-auto">
        {/* Battle cards grid */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-[repeat(auto-fill,minmax(min(100%,420px),1fr))] gap-4 md:gap-5 content-start">

          {visibleBattles.length === 0 ? (
            <div
              style={{
                gridColumn: "1 / -1",
                textAlign: "center",
                padding: "64px 24px",
                color: "var(--text-tertiary)",
                fontFamily: "'Cinzel', serif",
                fontSize: 16,
              }}
            >
              No battles to display at this spoiler level.
            </div>
          ) : (
            visibleBattles.map((battle, index) => (
              <BattleCard
                key={battle.id}
                battle={battle}
                animationDelay={index * 80}
              />
            ))
          )}
        </div>

        {/* Stats sidebar -- hidden on narrow viewports via media query */}
        <div
          style={{
            width: 280,
            flexShrink: 0,
          }}
          className="hidden lg:block"
        >
          <StatsSidebar stats={stats} battles={visibleBattles} />
        </div>
      </div>
    </div>
  );
}
