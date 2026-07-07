import type { PlanarPoint } from "./project";

export function computeRouteSpanM(planarPoints: PlanarPoint[]): number {
  if (planarPoints.length === 0) return 1;
  const xs = planarPoints.map((p) => p.x);
  const zs = planarPoints.map((p) => p.z);
  return Math.max(
    Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)),
    1,
  );
}

export function computePlaneScale(
  planarPoints: PlanarPoint[],
  targetSizeMm: number,
): number {
  const routeSpanM = computeRouteSpanM(planarPoints);
  return targetSizeMm / routeSpanM;
}

export function computeHeightScale(
  planarPoints: PlanarPoint[],
  planeScale: number,
  heightExaggeration: number,
): number {
  if (planarPoints.length === 0) return 1;

  const eles = planarPoints.map((p) => p.ele);
  const distanceRange = computeRouteSpanM(planarPoints);
  const eleRange = Math.max(Math.max(...eles) - Math.min(...eles), 1);

  const targetMaxHeightMm = distanceRange * planeScale * 0.35;
  return (targetMaxHeightMm / eleRange) * heightExaggeration;
}

export function computeCenterOffset(
  planarPoints: PlanarPoint[],
): { x: number; z: number } {
  if (planarPoints.length === 0) return { x: 0, z: 0 };
  const xs = planarPoints.map((p) => p.x);
  const zs = planarPoints.map((p) => p.z);
  return {
    x: (Math.max(...xs) + Math.min(...xs)) / 2,
    z: (Math.max(...zs) + Math.min(...zs)) / 2,
  };
}

export function computeFootprint(
  planarPoints: PlanarPoint[],
  widthMm: number,
  planeScale: number,
): { width: number; depth: number } {
  if (planarPoints.length === 0) return { width: 0, depth: 0 };

  const xs = planarPoints.map((p) => p.x);
  const zs = planarPoints.map((p) => p.z);
  const spanX = Math.max(...xs) - Math.min(...xs);
  const spanZ = Math.max(...zs) - Math.min(...zs);

  return {
    width: spanX * planeScale + widthMm,
    depth: spanZ * planeScale + widthMm,
  };
}
