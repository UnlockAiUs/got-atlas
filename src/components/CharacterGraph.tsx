import { useEffect, useRef } from "react";
import CytoscapeComponent from "react-cytoscapejs";
import type cytoscape from "cytoscape";
import { buildGraphElements, type AtlasStore } from "../lib/atlas";

interface CharacterGraphProps {
  atlas: AtlasStore;
  onSelect: (characterId: string) => void;
  selectedCharacterId: string;
}

export function CharacterGraph({ atlas, onSelect, selectedCharacterId }: CharacterGraphProps) {
  const cyRef = useRef<cytoscape.Core | null>(null);
  const elements = buildGraphElements(atlas, selectedCharacterId);

  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) {
      return undefined;
    }

    const handleTap = (event: cytoscape.EventObject) => {
      const characterId = event.target.data("id");
      if (typeof characterId === "string" && characterId.startsWith("character:")) {
        onSelect(characterId);
      }
    };

    cy.on("tap", "node", handleTap);
    return () => {
      cy.off("tap", "node", handleTap);
    };
  }, [onSelect]);

  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) {
      return;
    }

    const node = cy.$id(selectedCharacterId);
    if (node.length > 0) {
      cy.animate({
        duration: 280,
        fit: { eles: node.closedNeighborhood(), padding: 64 },
      });
    }
  }, [selectedCharacterId, elements]);

  return (
    <div className="graph-shell">
      <CytoscapeComponent
        cy={(cy: cytoscape.Core) => {
          cyRef.current = cy;
        }}
        elements={elements}
        layout={{
          animate: false,
          directed: true,
          name: "breadthfirst",
          padding: 24,
          roots: [selectedCharacterId],
          spacingFactor: 1.1,
        }}
        stylesheet={[
          {
            selector: "node",
            style: {
              "background-color": "#6d1b27",
              "border-color": "#f4d7a1",
              "border-width": 2,
              color: "#fff7e6",
              content: "data(label)",
              "font-family": "Source Serif 4, serif",
              "font-size": 11,
              "font-weight": 600,
              height: 82,
              "overlay-opacity": 0,
              "text-halign": "center",
              "text-margin-y": 58,
              "text-max-width": 84,
              "text-wrap": "wrap",
              width: 82,
            },
          },
          {
            selector: "node.house",
            style: {
              "background-color": "#2c1d1a",
              "border-color": "#d39a51",
              "border-width": 3,
              "font-size": 10,
              height: 96,
              shape: "round-rectangle",
              width: 120,
            },
          },
          {
            selector: "node.selected",
            style: {
              "border-color": "#fff3d0",
              "border-width": 4,
              height: 94,
              width: 94,
            },
          },
          {
            selector: "edge",
            style: {
              "curve-style": "bezier",
              "font-family": "IBM Plex Sans, sans-serif",
              "font-size": 9,
              "line-color": "#9f6b4a",
              "mid-target-arrow-color": "#9f6b4a",
              "overlay-opacity": 0,
              "target-arrow-shape": "triangle",
              "target-arrow-color": "#9f6b4a",
              "text-background-color": "#f6ead2",
              "text-background-opacity": 0.88,
              "text-background-padding": 2,
              "text-border-opacity": 0,
              "text-rotation": "autorotate",
              width: 2,
              label: "data(label)",
            },
          },
          {
            selector: "edge.spouse",
            style: {
              "line-color": "#b4445b",
              "target-arrow-color": "#b4445b",
            },
          },
          {
            selector: "edge.allegiance, edge.sworn-member",
            style: {
              "line-color": "#946433",
              "target-arrow-color": "#946433",
            },
          },
        ]}
        style={{ height: "100%", width: "100%" }}
      />
    </div>
  );
}
