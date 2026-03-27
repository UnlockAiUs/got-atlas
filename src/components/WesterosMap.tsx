import { useEffect, useRef } from "react";
import L from "leaflet";
import {
  getCharacter,
  getCharacterAccent,
  getPathSegments,
  getPlace,
  getPrimaryHouse,
  type AtlasStore,
  type AtlasPathPoint,
} from "../lib/atlas";

interface WesterosMapProps {
  atlas: AtlasStore;
  selectedCharacterId: string;
}

function tileToQuad(x: number, y: number, zoom: number) {
  let scale = 2 ** zoom;
  let tileX = x;
  let tileY = y;
  let code = "t";

  for (let index = 0; index < zoom; index += 1) {
    scale /= 2;
    if (tileY < scale) {
      if (tileX < scale) {
        code += "q";
      } else {
        code += "r";
        tileX -= scale;
      }
    } else if (tileX < scale) {
      code += "t";
      tileY -= scale;
    } else {
      code += "s";
      tileX -= scale;
      tileY -= scale;
    }
  }

  return code;
}

function resolvePoint(atlas: AtlasStore, point: AtlasPathPoint) {
  if (point.kind === "coord") {
    return { label: `${point.lat.toFixed(2)}, ${point.lng.toFixed(2)}`, lat: point.lat, lng: point.lng };
  }

  const place = getPlace(atlas, point.placeId);
  return place
    ? { label: place.name, lat: place.lat, lng: place.lng }
    : null;
}

function createQuartermaesterLayer(mode: "labels" | "plain") {
  const folder = mode === "labels" ? "fsm" : "nat";
  const layer = L.tileLayer("", {
    attribution:
      'Map tiles from Quartermaester / serMountainGoat fan project. For local research use; review rights before public deployment.',
    maxZoom: 5,
    minZoom: 1,
    noWrap: true,
  });

  layer.getTileUrl = (coords) => `https://quartermaester.info/${folder}/${tileToQuad(coords.x, coords.y, coords.z)}.jpg`;
  return layer;
}

export function WesterosMap({ atlas, selectedCharacterId }: WesterosMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const overlayRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) {
      return;
    }

    const labels = createQuartermaesterLayer("labels");
    const noLabels = createQuartermaesterLayer("plain");

    const map = L.map(mapContainerRef.current, {
      attributionControl: true,
      center: atlas.maps.defaultCenter,
      layers: [labels],
      maxBounds: [
        [-85, -180],
        [85, 180],
      ],
      maxBoundsViscosity: 0.4,
      maxZoom: 5,
      minZoom: 1,
      preferCanvas: true,
      zoom: atlas.maps.defaultZoom,
      zoomControl: false,
    });

    L.control.zoom({ position: "bottomright" }).addTo(map);
    L.control
      .layers(
        {
          "Atlas Labels": labels,
          "Terrain Only": noLabels,
        },
        {},
        { collapsed: true, position: "bottomleft" },
      )
      .addTo(map);

    overlayRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const overlay = overlayRef.current;
    const character = getCharacter(atlas, selectedCharacterId);
    if (!map || !overlay || !character) {
      return;
    }

    overlay.clearLayers();

    const accent = getCharacterAccent(atlas, character);
    const bounds = L.latLngBounds([]);
    const pathSegments = getPathSegments(atlas, selectedCharacterId);
    const house = getPrimaryHouse(atlas, character);
    const seatPlaces = atlas.maps.places.filter((place) =>
      house?.seats.some((seat) => seat.toLowerCase() === place.name.toLowerCase()),
    );

    for (const segment of pathSegments) {
      if (segment.kind === "marker") {
        const resolved = resolvePoint(atlas, segment.location);
        if (!resolved) {
          continue;
        }

        const marker = L.circleMarker([resolved.lat, resolved.lng], {
          color: accent,
          fillColor: "#f6d9a2",
          fillOpacity: 0.88,
          radius: 6,
          weight: 2,
        });

        const chapterText = segment.chapters ? `Chapter window: ${segment.chapters[0]}-${segment.chapters[1]}` : "Chapter window: unknown";
        const episodeText = segment.episodes ? `Episode window: ${segment.episodes[0]}-${segment.episodes[1]}` : "Episode window: n/a";
        marker.bindPopup(`<strong>${resolved.label}</strong><br />${chapterText}<br />${episodeText}`);
        marker.addTo(overlay);
        bounds.extend([resolved.lat, resolved.lng]);
        continue;
      }

      const coordinates = segment.points.map((point) => resolvePoint(atlas, point)).filter(Boolean) as Array<{
        label: string;
        lat: number;
        lng: number;
      }>;

      if (coordinates.length < 2) {
        continue;
      }

      const line = L.polyline(
        coordinates.map((coordinate) => [coordinate.lat, coordinate.lng] as [number, number]),
        {
          color: segment.color ?? accent,
          opacity: 0.78,
          weight: 4,
        },
      );

      line.bindPopup(
        `<strong>${coordinates[0].label}</strong> to <strong>${coordinates[coordinates.length - 1].label}</strong>`,
      );
      line.addTo(overlay);
      coordinates.forEach((coordinate) => bounds.extend([coordinate.lat, coordinate.lng]));
    }

    if (pathSegments.length === 0) {
      for (const place of seatPlaces) {
        const marker = L.circleMarker([place.lat, place.lng], {
          color: "#7c2d12",
          fillColor: "#facc15",
          fillOpacity: 0.85,
          radius: 7,
          weight: 2,
        });
        marker.bindPopup(`<strong>${place.name}</strong><br />${house?.name ?? "House seat"}`);
        marker.addTo(overlay);
        bounds.extend([place.lat, place.lng]);
      }
    }

    if (bounds.isValid()) {
      map.fitBounds(bounds.pad(0.26), { animate: true, duration: 0.35 });
    } else {
      map.setView(atlas.maps.defaultCenter, atlas.maps.defaultZoom);
    }
  }, [atlas, selectedCharacterId]);

  return <div className="map-canvas" ref={mapContainerRef} />;
}
