import type { ParsedTrack, TrackPoint } from "./types";
import { haversineDistance } from "./geo";

function textOf(el: Element, tag: string): string | null {
  const child = el.getElementsByTagName(tag)[0];
  return child?.textContent ?? null;
}

export function parseGpx(xmlText: string, fallbackName: string): ParsedTrack {
  const doc = new DOMParser().parseFromString(xmlText, "application/xml");
  const parserError = doc.getElementsByTagName("parsererror")[0];
  if (parserError) {
    throw new Error("Invalid GPX file: could not parse XML");
  }

  const nameEl = doc.getElementsByTagName("name")[0];
  const name = nameEl?.textContent?.trim() || fallbackName;

  const trkpts = Array.from(doc.getElementsByTagName("trkpt"));
  if (trkpts.length === 0) {
    throw new Error("No track points found in GPX file");
  }

  const points: TrackPoint[] = [];
  let cumulativeDistance = 0;

  for (const trkpt of trkpts) {
    const lat = parseFloat(trkpt.getAttribute("lat") ?? "");
    const lon = parseFloat(trkpt.getAttribute("lon") ?? "");
    if (Number.isNaN(lat) || Number.isNaN(lon)) continue;

    const eleText = textOf(trkpt, "ele");
    const ele = eleText !== null ? parseFloat(eleText) : 0;

    const timeText = textOf(trkpt, "time");
    const time = timeText !== null ? Date.parse(timeText) : null;

    let power: number | null = null;
    const extensions = trkpt.getElementsByTagName("extensions")[0];
    if (extensions) {
      const powerEl =
        extensions.getElementsByTagName("power")[0] ??
        extensions.getElementsByTagName("pwr:PowerInWatts")[0];
      if (powerEl?.textContent) {
        power = parseFloat(powerEl.textContent);
      }
    }
    if (power === null) {
      const directPower = textOf(trkpt, "power");
      if (directPower !== null) power = parseFloat(directPower);
    }

    if (points.length > 0) {
      const prev = points[points.length - 1];
      cumulativeDistance += haversineDistance(prev.lat, prev.lon, lat, lon);
    }

    points.push({
      lat,
      lon,
      ele,
      time,
      power,
      distance: cumulativeDistance,
    });
  }

  return { points, name };
}
