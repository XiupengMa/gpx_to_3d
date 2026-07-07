import { Color } from "three";

const STOPS: Array<{ pct: number; color: [number, number, number] }> = [
  { pct: -3, color: [0.05, 0.55, 0.15] },
  { pct: 0, color: [0.4, 0.75, 0.15] },
  { pct: 3, color: [0.95, 0.85, 0.1] },
  { pct: 6, color: [0.95, 0.55, 0.05] },
  { pct: 9, color: [0.9, 0.15, 0.05] },
  { pct: 14, color: [0.55, 0.05, 0.05] },
];

const tmpColor = new Color();

export function gradientToColor(pct: number): Color {
  if (pct <= STOPS[0].pct) {
    const [r, g, b] = STOPS[0].color;
    return tmpColor.setRGB(r, g, b).clone();
  }
  for (let i = 0; i < STOPS.length - 1; i++) {
    const curr = STOPS[i];
    const next = STOPS[i + 1];
    if (pct >= curr.pct && pct <= next.pct) {
      const t = (pct - curr.pct) / (next.pct - curr.pct);
      const r = curr.color[0] + (next.color[0] - curr.color[0]) * t;
      const g = curr.color[1] + (next.color[1] - curr.color[1]) * t;
      const b = curr.color[2] + (next.color[2] - curr.color[2]) * t;
      return tmpColor.setRGB(r, g, b).clone();
    }
  }
  const last = STOPS[STOPS.length - 1].color;
  return tmpColor.setRGB(last[0], last[1], last[2]).clone();
}
