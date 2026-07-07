import { Color } from "three";

export function bandColorForHeight(
  y: number,
  minY: number,
  maxY: number,
  hexColors: string[],
): Color {
  if (hexColors.length === 0) return new Color(0.6, 0.6, 0.6);
  if (hexColors.length === 1) return new Color(hexColors[0]);

  const range = maxY - minY;
  const t = range > 0 ? (y - minY) / range : 0;
  const clampedT = Math.min(1 - 1e-9, Math.max(0, t));
  const bandIdx = Math.min(
    hexColors.length - 1,
    Math.floor(clampedT * hexColors.length),
  );
  return new Color(hexColors[bandIdx]);
}

/**
 * Returns the sorted list of Y heights (in ascending order, strictly
 * between minY and maxY) where a color band boundary falls.
 */
export function bandBoundaryHeights(
  minY: number,
  maxY: number,
  numColors: number,
): number[] {
  if (numColors <= 1) return [];
  const range = maxY - minY;
  const boundaries: number[] = [];
  for (let i = 1; i < numColors; i++) {
    boundaries.push(minY + (range * i) / numColors);
  }
  return boundaries;
}
