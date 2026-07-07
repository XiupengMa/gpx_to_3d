import type { PlanarPoint } from "./project";

export function resampleByDistance(
  points: PlanarPoint[],
  targetSpacingM: number,
): PlanarPoint[] {
  if (points.length < 2) return points;

  const totalDistance = points[points.length - 1].distance;
  const numSamples = Math.max(2, Math.round(totalDistance / targetSpacingM));

  const result: PlanarPoint[] = [];
  let srcIdx = 0;

  for (let i = 0; i <= numSamples; i++) {
    const targetDist = (i / numSamples) * totalDistance;

    while (
      srcIdx < points.length - 2 &&
      points[srcIdx + 1].distance < targetDist
    ) {
      srcIdx++;
    }

    const a = points[srcIdx];
    const b = points[Math.min(srcIdx + 1, points.length - 1)];
    const span = b.distance - a.distance;
    const t = span > 0 ? (targetDist - a.distance) / span : 0;

    result.push({
      x: a.x + (b.x - a.x) * t,
      z: a.z + (b.z - a.z) * t,
      ele: a.ele + (b.ele - a.ele) * t,
      distance: targetDist,
      gradientPct: a.gradientPct + (b.gradientPct - a.gradientPct) * t,
    });
  }

  return result;
}
