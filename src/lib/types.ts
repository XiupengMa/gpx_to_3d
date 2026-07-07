export interface TrackPoint {
  lat: number;
  lon: number;
  ele: number;
  time: number | null;
  power: number | null;
  distance: number;
}

export interface ParsedTrack {
  points: TrackPoint[];
  name: string;
}
