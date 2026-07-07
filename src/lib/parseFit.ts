import FitParser from "fit-file-parser";
import type { ParsedTrack, TrackPoint } from "./types";
import { haversineDistance } from "./geo";

interface FitRecord {
  position_lat?: number;
  position_long?: number;
  altitude?: number;
  enhanced_altitude?: number;
  timestamp?: string | Date;
  power?: number;
  distance?: number;
}

interface FitData {
  records?: FitRecord[];
  sessions?: Array<{ sport?: string }>;
}

export async function parseFit(
  buffer: ArrayBuffer,
  fallbackName: string,
): Promise<ParsedTrack> {
  const fitParser = new FitParser({
    force: true,
    speedUnit: "m/s",
    lengthUnit: "m",
    elapsedRecordField: true,
    mode: "list",
  });

  const data = (await fitParser.parseAsync(buffer)) as FitData;
  const records = data.records ?? [];
  if (records.length === 0) {
    throw new Error("No track records found in FIT file");
  }

  const gpsRecords = records.filter(
    (rec) => rec.position_lat != null && rec.position_long != null,
  );
  const hasNativeDistance = gpsRecords.every(
    (rec) => typeof rec.distance === "number",
  );

  const points: TrackPoint[] = [];
  let cumulativeDistance = 0;

  for (const rec of gpsRecords) {
    const lat = rec.position_lat as number;
    const lon = rec.position_long as number;
    const ele = rec.enhanced_altitude ?? rec.altitude ?? 0;
    const time = rec.timestamp
      ? new Date(rec.timestamp).getTime()
      : null;
    const power = typeof rec.power === "number" ? rec.power : null;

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
      distance: hasNativeDistance ? (rec.distance as number) : cumulativeDistance,
    });
  }

  if (points.length === 0) {
    throw new Error("No valid GPS points found in FIT file");
  }

  return { points, name: fallbackName };
}
