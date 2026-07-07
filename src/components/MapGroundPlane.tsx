import { useEffect, useState } from "react";
import { CanvasTexture, LinearMipmapLinearFilter, LinearFilter } from "three";
import { fetchStitchedMap, type MapLayer, type MapQuality } from "../lib/mapTiles";
import { computePlanarOrigin, latLonToPlanar } from "../lib/project";
import type { TrackPoint } from "../lib/types";

interface MapGroundPlaneProps {
  points: TrackPoint[];
  layer: MapLayer | null;
  quality: MapQuality;
  planeScale: number;
  centerOffset: { x: number; z: number };
  yPosition: number;
}

export function MapGroundPlane({
  points,
  layer,
  quality,
  planeScale,
  centerOffset,
  yPosition,
}: MapGroundPlaneProps) {
  const [state, setState] = useState<{
    texture: CanvasTexture;
    width: number;
    depth: number;
    centerX: number;
    centerZ: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!layer) {
      setState(null);
      return;
    }

    let cancelled = false;
    setError(null);

    const lats = points.map((p) => p.lat);
    const lons = points.map((p) => p.lon);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);

    fetchStitchedMap(minLat, maxLat, minLon, maxLon, layer, 0.15, quality)
      .then(({ canvas, boundsLatLon }) => {
        if (cancelled) return;

        const origin = computePlanarOrigin(points);
        const nw = latLonToPlanar(boundsLatLon.north, boundsLatLon.west, origin);
        const se = latLonToPlanar(boundsLatLon.south, boundsLatLon.east, origin);

        const texture = new CanvasTexture(canvas);
        texture.minFilter = LinearMipmapLinearFilter;
        texture.magFilter = LinearFilter;
        texture.anisotropy = 8;
        texture.needsUpdate = true;

        setState({
          texture,
          width: (se.x - nw.x) * planeScale,
          depth: (se.z - nw.z) * planeScale,
          centerX: ((nw.x + se.x) / 2 - centerOffset.x) * planeScale,
          centerZ: ((nw.z + se.z) / 2 - centerOffset.z) * planeScale,
        });
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load map");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [points, layer, quality, planeScale, centerOffset]);

  if (!layer || !state) {
    if (error) console.warn("MapGroundPlane:", error);
    return null;
  }

  return (
    <mesh
      position={[state.centerX, yPosition, state.centerZ]}
      rotation={[-Math.PI / 2, 0, 0]}
      receiveShadow
    >
      <planeGeometry args={[state.width, state.depth]} />
      <meshStandardMaterial map={state.texture} roughness={0.9} />
    </mesh>
  );
}
