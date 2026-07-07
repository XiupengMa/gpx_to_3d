import { Color } from "three";

const tmpColor = new Color();

export function elevationToColor(
  ele: number,
  minEle: number,
  maxEle: number,
  hexColors: string[],
): Color {
  if (hexColors.length === 0) {
    return tmpColor.setRGB(0.6, 0.6, 0.6).clone();
  }
  if (hexColors.length === 1) {
    return tmpColor.set(hexColors[0]).clone();
  }

  const range = maxEle - minEle;
  const t = range > 0 ? (ele - minEle) / range : 0;
  const clampedT = Math.min(1, Math.max(0, t));

  const numSegments = hexColors.length - 1;
  const scaled = clampedT * numSegments;
  const segmentIdx = Math.min(Math.floor(scaled), numSegments - 1);
  const localT = scaled - segmentIdx;

  const colorA = new Color(hexColors[segmentIdx]);
  const colorB = new Color(hexColors[segmentIdx + 1]);

  return tmpColor.copy(colorA).lerp(colorB, localT).clone();
}
