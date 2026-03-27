import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Graph, NodeEvent } from "@antv/g6";
import type {
  GraphData,
  GraphOptions,
  NodeData,
  EdgeData,
  ComboData,
  IElementEvent,
  ElementDatum,
} from "@antv/g6";
import { useAppStore } from "../stores/atlasStore";
import {
  buildG6GraphData,
  EDGE_COLORS,
  type RelationshipCategory,
} from "../lib/graphHelpers";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type GraphMode = "dynasty" | "ego";

const ALL_CATEGORIES: RelationshipCategory[] = [
  "family",
  "marriage",
  "allegiance",
  "conflict",
];

// ---------------------------------------------------------------------------
// G6 option builders
// ---------------------------------------------------------------------------

function buildGraphOptions(
  container: HTMLDivElement,
  mode: GraphMode,
  data: GraphData,
): GraphOptions {
  const isDynasty = mode === "dynasty";

  const layout: GraphOptions["layout"] = isDynasty
    ? {
        type: "d3-force",
        manyBody: { strength: -800 },
        link: { distance: 200 },
        collide: { radius: 60 },
        x: { strength: 0.05 },
        y: { strength: 0.05 },
      }
    : {
        type: "concentric",
        maxLevelDiff: 1,
        sortBy: "data.hop",
        preventOverlap: true,
        nodeSpacing: 40,
      };

  return {
    container,
    autoResize: true,
    animation: false,
    data,
    layout,
    behaviors: [
      "drag-canvas",
      "zoom-canvas",
      "drag-element",
      { type: "click-select", multiple: false },
    ],
    plugins: [
      {
        type: "tooltip",
        key: "graph-tooltip",
        getContent: (
          _event: IElementEvent,
          items: ElementDatum[],
        ): Promise<string> => {
          if (!items || items.length === 0) return Promise.resolve("");
          const item = items[0];
          const d = (item as NodeData)?.data as
            | Record<string, unknown>
            | undefined;
          if (!d) return Promise.resolve("");
          const kind = d.kind as string;
          if (kind === "house") {
            const members = (d.memberCount as number) ?? 0;
            const region = (d.region as string) ?? "";
            const label = (d.label as string) ?? "";
            const words = d.words as string | undefined;
            return Promise.resolve(
              `<div style="padding:8px 12px;font-family:Cinzel,serif;font-size:13px;color:#E8E6E1;background:rgba(17,17,22,0.95);border:1px solid rgba(200,169,81,0.3);border-radius:6px;backdrop-filter:blur(8px)">
              <div style="font-weight:600;color:#E8D08C">${label}</div>
              <div style="font-size:11px;color:#A8A5A0;margin-top:2px">${region}</div>
              <div style="font-size:11px;color:#A8A5A0">${members} sworn members</div>
              ${words ? `<div style="font-size:10px;color:#8A8784;margin-top:4px;font-style:italic">"${words}"</div>` : ""}
            </div>`,
            );
          }
          if (kind === "character") {
            const label = (d.label as string) ?? "";
            const houseName = (d.houseName as string) ?? "";
            return Promise.resolve(
              `<div style="padding:8px 12px;font-family:Cinzel,serif;font-size:13px;color:#E8E6E1;background:rgba(17,17,22,0.95);border:1px solid rgba(200,169,81,0.3);border-radius:6px;backdrop-filter:blur(8px)">
              <div style="font-weight:600;color:#E8D08C">${label}</div>
              <div style="font-size:11px;color:#A8A5A0;margin-top:2px">${houseName}</div>
            </div>`,
            );
          }
          return Promise.resolve("");
        },
      },
    ],
    node: {
      type: (datum: NodeData) => {
        const kind = (datum.data as Record<string, unknown>)?.kind;
        if (kind === "house") return "rect";
        return "circle";
      },
      style: (datum: NodeData) => {
        const d = datum.data as Record<string, unknown>;
        const kind = d?.kind as string;

        if (kind === "house") {
          const color = (d.color as string) ?? "#4A5568";
          return {
            fill: color,
            fillOpacity: 0.85,
            stroke: "#C8A951",
            lineWidth: 2,
            radius: 8,
            size: [140, 56] as [number, number],
            labelText: (d.label as string) ?? "",
            labelFill: "#E8E6E1",
            labelFontSize: 13,
            labelFontFamily: "Cinzel, serif",
            labelFontWeight: "600",
            labelPlacement: "center" as const,
            cursor: "pointer",
            shadowColor: "rgba(200, 169, 81, 0.15)",
            shadowBlur: 12,
            badges: [
              {
                text: `${(d.memberCount as number) ?? 0}`,
                placement: "right-top" as const,
                fill: "#C8A951",
                fontSize: 9,
                padding: [2, 6],
                backgroundFill: "rgba(17, 17, 22, 0.9)",
                backgroundStroke: "#C8A951",
                backgroundLineWidth: 1,
                backgroundRadius: 8,
              },
            ],
          };
        }

        // Character node
        const hop = (d?.hop as number) ?? 0;
        const isCenter = (d?.isCenter as boolean) ?? false;
        const houseColor = (d?.houseColor as string) ?? "#4A5568";
        const imageUrl = d?.imageUrl as string | null;
        const initial = (d?.initial as string) ?? "?";

        const baseSize = isCenter ? 48 : hop === 0 ? 40 : hop === 1 ? 32 : 24;
        const opacity = hop <= 1 ? 1 : 0.6;

        const style: Record<string, unknown> = {
          size: baseSize,
          fill: houseColor,
          fillOpacity: opacity * 0.8,
          stroke: isCenter ? "#FFD700" : houseColor,
          lineWidth: isCenter ? 3 : 1.5,
          cursor: "pointer",
          labelText: (d?.label as string) ?? "",
          labelFill: "#E8E6E1",
          labelFontSize: hop <= 1 ? 11 : 9,
          labelPlacement: "bottom" as const,
          labelOffsetY: 4,
          labelFontFamily: "Cinzel, serif",
          labelOpacity: opacity,
        };

        if (isCenter) {
          style.shadowColor = "rgba(255, 215, 0, 0.4)";
          style.shadowBlur = 20;
        }

        if (imageUrl) {
          style.iconSrc = imageUrl;
          style.iconWidth = baseSize - 8;
          style.iconHeight = baseSize - 8;
          style.iconRadius = (baseSize - 8) / 2;
        } else {
          style.iconText = initial;
          style.iconFill = "#E8E6E1";
          style.iconFontSize = baseSize * 0.4;
          style.iconFontFamily = "Cinzel, serif";
        }

        return style;
      },
      state: {
        selected: {
          stroke: "#FFD700",
          lineWidth: 3,
          shadowColor: "rgba(255, 215, 0, 0.5)",
          shadowBlur: 20,
          labelFontWeight: "bold",
        },
        active: {
          fillOpacity: 1,
          lineWidth: 2,
        },
      },
    },
    edge: {
      type: "line",
      style: (datum: EdgeData) => {
        const d = datum.data as Record<string, unknown>;
        const weight = (d?.weight as number) ?? 1;
        const category = (d?.category as string) ?? "default";
        const color = EDGE_COLORS[category] ?? EDGE_COLORS.default;

        return {
          stroke: color,
          lineWidth: Math.max(1, Math.min(weight * 0.5, 6)),
          opacity: 0.5,
          endArrow: false,
          cursor: "pointer",
          labelText: d?.label ? String(d.label) : undefined,
          labelFill: "#A8A5A0",
          labelFontSize: 9,
          labelBackground: true,
          labelBackgroundFill: "rgba(17, 17, 22, 0.8)",
          labelBackgroundRadius: 3,
          labelBackgroundPadding: [2, 4],
        };
      },
      state: {
        active: {
          opacity: 0.9,
          lineWidth: 3,
        },
      },
    },
    combo: {
      type: "rect",
      style: (datum: ComboData) => {
        const d = datum.data as Record<string, unknown> | undefined;
        const color = (d?.color as string) ?? "#4A5568";
        return {
          fill: color,
          fillOpacity: 0.06,
          stroke: color,
          lineWidth: 1,
          lineDash: [4, 4],
          radius: 12,
          padding: 20,
          labelText: (d?.label as string) ?? "",
          labelFill: "#E8D08C",
          labelFontSize: 14,
          labelFontFamily: "Cinzel, serif",
          labelFontWeight: "600",
          labelPlacement: "top" as const,
          cursor: "pointer",
        };
      },
    },
  };
}

// ---------------------------------------------------------------------------
// Control Panel component
// ---------------------------------------------------------------------------

interface ControlPanelProps {
  mode: GraphMode;
  onModeChange: (mode: GraphMode) => void;
  edgeFilter: Set<RelationshipCategory>;
  onToggleEdgeFilter: (cat: RelationshipCategory) => void;
  nodeCount: number;
  edgeCount: number;
  onFitView: () => void;
  isMobile: boolean;
  isOpen: boolean;
  onToggle: () => void;
}

function ControlPanel({
  mode,
  onModeChange,
  edgeFilter,
  onToggleEdgeFilter,
  nodeCount,
  edgeCount,
  onFitView,
  isMobile,
  isOpen,
  onToggle,
}: ControlPanelProps) {
  const FILTER_LABELS: Record<
    RelationshipCategory,
    { label: string; color: string }
  > = {
    family: { label: "Family", color: EDGE_COLORS.family },
    marriage: { label: "Marriage", color: EDGE_COLORS.marriage },
    allegiance: { label: "Allegiance", color: EDGE_COLORS.allegiance },
    conflict: { label: "Conflict", color: EDGE_COLORS.conflict },
  };

  // On mobile: FAB button when closed, bottom sheet when open
  if (isMobile && !isOpen) {
    return (
      <button
        type="button"
        onClick={onToggle}
        className="absolute bottom-4 right-4 z-30 flex items-center justify-center w-12 h-12 rounded-full border border-[var(--border-medium)]"
        style={{
          background: "rgba(17, 17, 22, 0.85)",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
          minWidth: 48,
          minHeight: 48,
        }}
        aria-label="Open graph controls"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--text-gold)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      </button>
    );
  }

  const panelClasses = isMobile
    ? "fixed bottom-0 left-0 right-0 z-40 flex flex-col gap-3 p-4 pt-2 rounded-t-2xl border-t border-[var(--border-medium)]"
    : "absolute top-4 right-4 z-30 flex flex-col gap-3 p-4 rounded-xl border border-[var(--border-medium)]";

  return (
    <>
      {/* Backdrop on mobile */}
      {isMobile && isOpen && (
        <div
          className="fixed inset-0 z-30"
          style={{ background: "rgba(0,0,0,0.4)" }}
          onClick={onToggle}
        />
      )}
      <div
        className={panelClasses}
        style={{
          background: isMobile ? "rgba(17, 17, 22, 0.95)" : "rgba(17, 17, 22, 0.75)",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
          minWidth: isMobile ? undefined : 200,
          maxHeight: isMobile ? "60vh" : undefined,
          overflowY: isMobile ? "auto" : undefined,
        }}
      >
        {/* Close button on mobile */}
        {isMobile && (
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs font-semibold text-[var(--text-gold)] uppercase tracking-wider">Graph Controls</span>
            <button
              type="button"
              onClick={onToggle}
              className="flex items-center justify-center w-11 h-11 rounded-lg text-[var(--text-secondary)]"
              aria-label="Close controls"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
            </button>
          </div>
        )}

        {/* View mode toggle */}
        <div>
          <label className="block text-[10px] uppercase tracking-wider text-[var(--text-tertiary)] mb-1.5 font-semibold">
            View Mode
          </label>
          <div className="flex rounded-lg overflow-hidden border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => onModeChange("dynasty")}
              className={`flex-1 px-3 py-2.5 md:py-1.5 text-xs font-medium transition-colors ${
                mode === "dynasty"
                  ? "bg-[var(--accent-primary)] text-[var(--bg-abyss)]"
                  : "bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
              }`}
            >
              Dynasty
            </button>
            <button
              type="button"
              onClick={() => onModeChange("ego")}
              className={`flex-1 px-3 py-2.5 md:py-1.5 text-xs font-medium transition-colors ${
                mode === "ego"
                  ? "bg-[var(--accent-primary)] text-[var(--bg-abyss)]"
                  : "bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
              }`}
            >
              Ego Network
            </button>
          </div>
        </div>

        {/* Edge filters */}
        <div>
          <label className="block text-[10px] uppercase tracking-wider text-[var(--text-tertiary)] mb-1.5 font-semibold">
            Edge Types
          </label>
          <div className={isMobile ? "flex flex-wrap gap-2" : "flex flex-col gap-1"}>
            {ALL_CATEGORIES.map((cat) => {
              const info = FILTER_LABELS[cat];
              const checked = edgeFilter.has(cat);
              return (
                <label
                  key={cat}
                  className="flex items-center gap-2 cursor-pointer group"
                  style={{ minHeight: isMobile ? 44 : undefined }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleEdgeFilter(cat)}
                    className="sr-only"
                  />
                  <span
                    className="flex items-center justify-center w-5 h-5 md:w-3.5 md:h-3.5 rounded border transition-colors"
                    style={{
                      borderColor: checked ? info.color : "var(--text-disabled)",
                      backgroundColor: checked ? info.color : "transparent",
                    }}
                  >
                    {checked && (
                      <svg
                        width="10"
                        height="10"
                        viewBox="0 0 8 8"
                        fill="none"
                        stroke="var(--bg-abyss)"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="1,4 3,6 7,2" />
                      </svg>
                    )}
                  </span>
                  <span
                    className="flex items-center gap-1.5 text-xs transition-colors"
                    style={{
                      color: checked
                        ? "var(--text-primary)"
                        : "var(--text-disabled)",
                    }}
                  >
                    <span
                      className="w-2.5 h-0.5 rounded-full inline-block"
                      style={{ backgroundColor: info.color }}
                    />
                    {info.label}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Fit to view */}
        <button
          type="button"
          onClick={onFitView}
          className="flex items-center justify-center gap-1.5 px-3 py-2.5 md:py-1.5 text-xs font-medium rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors"
          style={{ minHeight: isMobile ? 44 : undefined }}
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M8 3H5a2 2 0 00-2 2v3" />
            <path d="M21 8V5a2 2 0 00-2-2h-3" />
            <path d="M3 16v3a2 2 0 002 2h3" />
            <path d="M16 21h3a2 2 0 002-2v-3" />
          </svg>
          Fit to View
        </button>

        {/* Legend on mobile (since bottom legend is hidden) */}
        {isMobile && (
          <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-[var(--border-subtle)]">
            {ALL_CATEGORIES.filter((cat) => edgeFilter.has(cat)).map((cat) => (
              <div key={cat} className="flex items-center gap-1.5">
                <span className="w-4 h-0.5 rounded-full" style={{ backgroundColor: EDGE_COLORS[cat] }} />
                <span className="text-[10px] text-[var(--text-tertiary)] capitalize">{cat}</span>
              </div>
            ))}
          </div>
        )}

        {/* Stats */}
        <div className="flex items-center justify-between text-[10px] text-[var(--text-tertiary)] tabular-nums pt-1 border-t border-[var(--border-subtle)]">
          <span>{nodeCount} nodes</span>
          <span>{edgeCount} edges</span>
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Main GraphView component
// ---------------------------------------------------------------------------

export default function GraphView() {
  const { mode: modeParam } = useParams<{ mode?: string }>();

  // Store selectors (zustand selectors are stable references)
  const atlas = useAppStore((s) => s.atlas);
  const atlasStatus = useAppStore((s) => s.atlasStatus);
  const selectedCharacterId = useAppStore((s) => s.selectedCharacterId);
  const selectCharacter = useAppStore((s) => s.selectCharacter);
  const selectHouse = useAppStore((s) => s.selectHouse);

  // Resolve view mode
  const resolvedMode: GraphMode = useMemo(() => {
    if (modeParam === "ego") return "ego";
    if (modeParam === "dynasty") return "dynasty";
    // Auto-switch to ego if a character is selected
    if (selectedCharacterId) return "ego";
    return "dynasty";
  }, [modeParam, selectedCharacterId]);

  const [activeMode, setActiveMode] = useState<GraphMode>(resolvedMode);
  const [edgeFilter, setEdgeFilter] = useState<Set<RelationshipCategory>>(
    () => new Set(ALL_CATEGORIES),
  );
  const [expandedHouseIds, setExpandedHouseIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [graphError, setGraphError] = useState<string | null>(null);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Detect mobile viewport
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    setIsMobile(mq.matches);
    const handler = (e: MediaQueryListEvent) => {
      setIsMobile(e.matches);
      if (!e.matches) setControlsOpen(false); // reset when switching to desktop
    };
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  // Sync mode from URL/store
  useEffect(() => {
    setActiveMode(resolvedMode);
  }, [resolvedMode]);

  // Graph refs
  const containerRef = useRef<HTMLDivElement>(null);
  const graphRef = useRef<Graph | null>(null);

  // Refs for latest callbacks — avoids stale closures in G6 event handlers
  // without needing to destroy/recreate the graph when callbacks change.
  const selectCharacterRef = useRef(selectCharacter);
  selectCharacterRef.current = selectCharacter;
  const selectHouseRef = useRef(selectHouse);
  selectHouseRef.current = selectHouse;

  // Build graph data
  const graphData = useMemo<GraphData>(() => {
    if (!atlas) return { nodes: [], edges: [] };
    return buildG6GraphData(
      atlas,
      activeMode,
      edgeFilter,
      selectedCharacterId,
      expandedHouseIds,
    );
  }, [atlas, activeMode, edgeFilter, selectedCharacterId, expandedHouseIds]);

  const nodeCount = graphData.nodes?.length ?? 0;
  const edgeCount = graphData.edges?.length ?? 0;

  // ---------------------------------------------------------------------------
  // G6 lifecycle
  // ---------------------------------------------------------------------------

  const handleFitView = useCallback(() => {
    const graph = graphRef.current;
    if (graph && !graph.destroyed) {
      graph.fitView().catch(() => {
        /* graph may have been destroyed */
      });
    }
  }, []);

  // Create graph instance once; update data on changes
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !atlas) return;

    // If no nodes, clean up any existing graph and bail
    if (nodeCount === 0) {
      if (graphRef.current && !graphRef.current.destroyed) {
        graphRef.current.destroy();
        graphRef.current = null;
      }
      return;
    }

    // Destroy previous instance when mode changes (layout differs)
    if (graphRef.current && !graphRef.current.destroyed) {
      graphRef.current.destroy();
      graphRef.current = null;
    }

    setGraphError(null);

    let graph: Graph;
    try {
      const options = buildGraphOptions(container, activeMode, graphData);
      graph = new Graph(options);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to initialize graph";
      setGraphError(msg);
      return;
    }
    graphRef.current = graph;

    // --- Event handlers use refs to avoid stale closures ---

    graph.on(NodeEvent.CLICK, (evt: IElementEvent) => {
      const target = evt.target as unknown as Record<string, unknown> | undefined;
      const nodeId = target?.id as string | undefined;
      if (!nodeId) return;

      let nodeData: NodeData | undefined;
      try {
        nodeData = graph.getNodeData(nodeId);
      } catch {
        return; // node may not exist if graph is being rebuilt
      }
      const d = nodeData?.data as Record<string, unknown> | undefined;
      if (!d) return;

      if (d.kind === "character") {
        selectCharacterRef.current(nodeId);
      } else if (d.kind === "house") {
        setExpandedHouseIds((prev) => {
          const next = new Set(prev);
          if (next.has(nodeId)) {
            next.delete(nodeId);
          } else {
            next.add(nodeId);
          }
          return next;
        });
      }
    });

    graph.on(NodeEvent.DBLCLICK, (evt: IElementEvent) => {
      const target = evt.target as unknown as Record<string, unknown> | undefined;
      const nodeId = target?.id as string | undefined;
      if (!nodeId) return;

      let nodeData: NodeData | undefined;
      try {
        nodeData = graph.getNodeData(nodeId);
      } catch {
        return;
      }
      const d = nodeData?.data as Record<string, unknown> | undefined;
      if (!d) return;

      if (d.kind === "house") {
        selectHouseRef.current(nodeId);
      } else if (d.kind === "character" && d.houseId) {
        selectHouseRef.current(d.houseId as string);
      }
    });

    // Render and fit
    graph
      .render()
      .then(() => {
        if (!graph.destroyed) {
          return graph.fitView();
        }
      })
      .catch(() => {
        // Render failed -- graph may have been destroyed during async render
      });

    // Cleanup
    return () => {
      if (graphRef.current && !graphRef.current.destroyed) {
        graphRef.current.destroy();
        graphRef.current = null;
      }
    };
  }, [atlas, activeMode, graphData, nodeCount]);

  // ---------------------------------------------------------------------------
  // Mode/filter callbacks
  // ---------------------------------------------------------------------------

  const handleModeChange = useCallback((newMode: GraphMode) => {
    setActiveMode(newMode);
    if (newMode === "dynasty") {
      // Clear expanded houses when switching to dynasty
      setExpandedHouseIds(new Set());
    }
  }, []);

  const handleToggleEdgeFilter = useCallback((cat: RelationshipCategory) => {
    setEdgeFilter((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) {
        next.delete(cat);
      } else {
        next.add(cat);
      }
      return next;
    });
  }, []);

  // ---------------------------------------------------------------------------
  // Loading / error / empty states
  // ---------------------------------------------------------------------------

  if (atlasStatus !== "ready" || !atlas) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[var(--gold-dim)] border-t-[var(--gold-bright)] rounded-full animate-spin" />
          <p className="text-[var(--text-secondary)] text-sm">
            Loading atlas data...
          </p>
        </div>
      </div>
    );
  }

  if (graphError) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 p-8">
        <div className="w-16 h-16 rounded-full bg-[var(--blood-dark)] flex items-center justify-center">
          <svg
            width="32"
            height="32"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--blood-bright)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
        </div>
        <h2 className="font-[Cinzel] text-xl text-[var(--text-primary)]">
          Graph Rendering Error
        </h2>
        <p className="text-[var(--text-secondary)] text-sm text-center max-w-sm">
          {graphError}
        </p>
        <button
          type="button"
          onClick={() => setGraphError(null)}
          className="mt-2 px-4 py-2 text-sm font-medium rounded-lg bg-[var(--accent-primary)] text-[var(--bg-abyss)] hover:bg-[var(--accent-bright)] transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (activeMode === "ego" && !selectedCharacterId) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 p-8">
        <div className="w-16 h-16 rounded-full bg-[var(--bg-elevated)] flex items-center justify-center">
          <svg
            width="32"
            height="32"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--text-tertiary)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M12 1v4" />
            <path d="M12 19v4" />
            <path d="M1 12h4" />
            <path d="M19 12h4" />
            <path d="M4.2 4.2l2.8 2.8" />
            <path d="M17 17l2.8 2.8" />
            <path d="M4.2 19.8l2.8-2.8" />
            <path d="M17 7l2.8-2.8" />
          </svg>
        </div>
        <h2 className="font-[Cinzel] text-xl text-[var(--text-primary)]">
          Ego Network View
        </h2>
        <p className="text-[var(--text-secondary)] text-sm text-center max-w-sm">
          Select a character from the sidebar or command palette to explore their
          relationship network.
        </p>
        <button
          type="button"
          onClick={() => setActiveMode("dynasty")}
          className="mt-2 px-4 py-2 text-sm font-medium rounded-lg bg-[var(--accent-primary)] text-[var(--bg-abyss)] hover:bg-[var(--accent-bright)] transition-colors"
        >
          Switch to Dynasty View
        </button>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* G6 canvas container */}
      <div ref={containerRef} className="w-full h-full" />

      {/* Floating control panel */}
      <ControlPanel
        mode={activeMode}
        onModeChange={handleModeChange}
        edgeFilter={edgeFilter}
        onToggleEdgeFilter={handleToggleEdgeFilter}
        nodeCount={nodeCount}
        edgeCount={edgeCount}
        onFitView={handleFitView}
        isMobile={isMobile}
        isOpen={controlsOpen}
        onToggle={() => setControlsOpen((prev) => !prev)}
      />

      {/* Mode indicator (bottom-left) — hidden on mobile when controls open */}
      <div
        className={`absolute bottom-4 left-4 z-20 flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] ${isMobile && controlsOpen ? "hidden" : ""}`}
        style={{
          background: "rgba(17, 17, 22, 0.75)",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
        }}
      >
        <span
          className="w-2 h-2 rounded-full"
          style={{
            backgroundColor:
              activeMode === "dynasty"
                ? "var(--gold-bright)"
                : "var(--steel-bright)",
          }}
        />
        <span className="text-xs text-[var(--text-secondary)] font-medium">
          {activeMode === "dynasty" ? "Dynasty View" : "Ego Network"}
          {activeMode === "ego" && selectedCharacterId && (
            <span className="text-[var(--text-gold)] ml-1">
              {atlas.charactersById.get(selectedCharacterId)?.displayName ?? ""}
            </span>
          )}
        </span>
      </div>

      {/* Legend (bottom-center) — hidden on mobile (legend is in the control panel overlay) */}
      <div
        className="hidden md:flex absolute bottom-4 left-1/2 -translate-x-1/2 z-20 items-center gap-4 px-4 py-2 rounded-lg border border-[var(--border-subtle)]"
        style={{
          background: "rgba(17, 17, 22, 0.75)",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
        }}
      >
        {ALL_CATEGORIES.filter((cat) => edgeFilter.has(cat)).map((cat) => (
          <div key={cat} className="flex items-center gap-1.5">
            <span
              className="w-4 h-0.5 rounded-full"
              style={{ backgroundColor: EDGE_COLORS[cat] }}
            />
            <span className="text-[10px] text-[var(--text-tertiary)] capitalize">
              {cat}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
