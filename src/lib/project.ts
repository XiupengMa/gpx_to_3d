import type { TrackPoint } from "./types";

export interface PlanarPoint {
  x: number;
  z: number;
  ele: number;
  distance: number;
  gradientPct: number;
}

export interface PlanarOrigin {
  lat0: number;
  lon0: number;
}

const EARTH_RADIUS_M = 6371000;

export function computePlanarOrigin(points: TrackPoint[]): PlanarOrigin {
  const lat0 = points.reduce((sum, p) => sum + p.lat, 0) / points.length;
  const lon0 = points.reduce((sum, p) => sum + p.lon, 0) / points.length;
  return { lat0, lon0 };
}

export function latLonToPlanar(
  lat: number,
  lon: number,
  origin: PlanarOrigin,
): { x: number; z: number } {
  const lat0Rad = (origin.lat0 * Math.PI) / 180;
  const cosLat0 = Math.cos(lat0Rad);
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  return {
    x: EARTH_RADIUS_M * toRad(lon - origin.lon0) * cosLat0,
    z: -EARTH_RADIUS_M * toRad(lat - origin.lat0),
  };
}

export function projectToPlanar(points: TrackPoint[]): PlanarPoint[] {
  const origin = computePlanarOrigin(points);

  const planar: PlanarPoint[] = points.map((p) => {
    const { x, z } = latLonToPlanar(p.lat, p.lon, origin);
    return { x, z, ele: p.ele, distance: p.distance, gradientPct: 0 };
  });

  const smoothWindowM = 15;
  for (let i = 0; i < planar.length; i++) {
    const targetDist = planar[i].distance;
    let lo = i;
    while (lo > 0 && targetDist - planar[lo].distance < smoothWindowM / 2) lo--;
    let hi = i;
    while (
      hi < planar.length - 1 &&
      planar[hi].distance - targetDist < smoothWindowM / 2
    )
      hi++;

    const distSpan = planar[hi].distance - planar[lo].distance;
    const eleSpan = planar[hi].ele - planar[lo].ele;
    planar[i].gradientPct = distSpan > 1 ? (eleSpan / distSpan) * 100 : 0;
  }

  return planar;
}
