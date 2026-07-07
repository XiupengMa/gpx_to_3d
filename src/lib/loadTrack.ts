import type { ParsedTrack } from "./types";
import { parseGpx } from "./parseGpx";
import { parseFit } from "./parseFit";

export async function loadTrackFile(file: File): Promise<ParsedTrack> {
  const lowerName = file.name.toLowerCase();
  const fallbackName = file.name.replace(/\.(gpx|fit)$/i, "");

  if (lowerName.endsWith(".gpx")) {
    const text = await file.text();
    return parseGpx(text, fallbackName);
  }

  if (lowerName.endsWith(".fit")) {
    const buffer = await file.arrayBuffer();
    return parseFit(buffer, fallbackName);
  }

  throw new Error("Unsupported file type. Please upload a .gpx or .fit file.");
}
