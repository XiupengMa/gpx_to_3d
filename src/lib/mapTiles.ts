export type MapLayer = "street" | "satellite" | "terrain";
export type MapQuality = "standard" | "high" | "ultra";

const TILE_SIZE = 256;

const QUALITY_ZOOM_BOOST: Record<MapQuality, number> = {
  standard: 0,
  high: 1,
  ultra: 2,
};

function lonToTileX(lon: number, zoom: number): number {
  return ((lon + 180) / 360) * 2 ** zoom;
}

function latToTileY(lat: number, zoom: number): number {
  const latRad = (lat * Math.PI) / 180;
  return (
    (1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) *
    2 ** (zoom - 1)
  );
}

function tileUrl(layer: MapLayer, z: number, x: number, y: number): string {
  const wrappedX = ((x % 2 ** z) + 2 ** z) % 2 ** z;
  switch (layer) {
    case "street":
      return `https://tile.openstreetmap.org/${z}/${wrappedX}/${y}.png`;
    case "satellite":
      return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${wrappedX}`;
    case "terrain":
      return `https://a.tile.opentopomap.org/${z}/${wrappedX}/${y}.png`;
  }
}

export interface StitchedMap {
  canvas: HTMLCanvasElement;
  boundsLatLon: { north: number; south: number; east: number; west: number };
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load tile: ${url}`));
    img.src = url;
  });
}

const MAX_ZOOM = 18;

function pickZoomForBounds(
  minLat: number,
  maxLat: number,
  minLon: number,
  maxLon: number,
  targetTilesPerSide = 4,
): number {
  for (let zoom = MAX_ZOOM; zoom >= 1; zoom--) {
    const tileSpanX = lonToTileX(maxLon, zoom) - lonToTileX(minLon, zoom);
    const tileSpanY = latToTileY(minLat, zoom) - latToTileY(maxLat, zoom);
    if (Math.max(tileSpanX, tileSpanY) <= targetTilesPerSide) {
      return zoom;
    }
  }
  return 1;
}

export async function fetchStitchedMap(
  minLat: number,
  maxLat: number,
  minLon: number,
  maxLon: number,
  layer: MapLayer,
  paddingFraction = 0.15,
  quality: MapQuality = "standard",
): Promise<StitchedMap> {
  const latPad = (maxLat - minLat) * paddingFraction || 0.001;
  const lonPad = (maxLon - minLon) * paddingFraction || 0.001;
  const north = maxLat + latPad;
  const south = minLat - latPad;
  const east = maxLon + lonPad;
  const west = minLon - lonPad;

  const baseZoom = pickZoomForBounds(south, north, west, east);
  const zoom = Math.min(MAX_ZOOM, baseZoom + QUALITY_ZOOM_BOOST[quality]);

  const xMinF = lonToTileX(west, zoom);
  const xMaxF = lonToTileX(east, zoom);
  const yMinF = latToTileY(north, zoom);
  const yMaxF = latToTileY(south, zoom);

  const xMin = Math.floor(xMinF);
  const xMax = Math.floor(xMaxF);
  const yMin = Math.floor(yMinF);
  const yMax = Math.floor(yMaxF);

  const cols = xMax - xMin + 1;
  const rows = yMax - yMin + 1;

  const canvas = document.createElement("canvas");
  canvas.width = cols * TILE_SIZE;
  canvas.height = rows * TILE_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not create canvas context");

  const tilePromises: Promise<void>[] = [];
  for (let ty = yMin; ty <= yMax; ty++) {
    for (let tx = xMin; tx <= xMax; tx++) {
      const url = tileUrl(layer, zoom, tx, ty);
      tilePromises.push(
        loadImage(url).then((img) => {
          ctx.drawImage(
            img,
            (tx - xMin) * TILE_SIZE,
            (ty - yMin) * TILE_SIZE,
          );
        }),
      );
    }
  }
  await Promise.all(tilePromises);

  // The stitched canvas covers whole tiles, which — due to tile-grid
  // snapping — is usually larger than the requested bbox and not centered
  // on it. Crop to exactly the requested bbox so the returned bounds match
  // what the caller asked for, keeping the map plane correctly sized and
  // centered on the route regardless of tile alignment.
  const lonToPx = (lon: number) => (lonToTileX(lon, zoom) - xMin) * TILE_SIZE;
  const latToPx = (lat: number) => (latToTileY(lat, zoom) - yMin) * TILE_SIZE;

  const cropXMinPx = lonToPx(west);
  const cropXMaxPx = lonToPx(east);
  const cropYMinPx = latToPx(north);
  const cropYMaxPx = latToPx(south);

  const cropWidthPx = Math.max(1, Math.round(cropXMaxPx - cropXMinPx));
  const cropHeightPx = Math.max(1, Math.round(cropYMaxPx - cropYMinPx));

  const croppedCanvas = document.createElement("canvas");
  croppedCanvas.width = cropWidthPx;
  croppedCanvas.height = cropHeightPx;
  const croppedCtx = croppedCanvas.getContext("2d");
  if (!croppedCtx) throw new Error("Could not create canvas context");
  croppedCtx.drawImage(
    canvas,
    cropXMinPx,
    cropYMinPx,
    cropWidthPx,
    cropHeightPx,
    0,
    0,
    cropWidthPx,
    cropHeightPx,
  );

  const boundsLatLon = { north, south, east, west };

  return { canvas: croppedCanvas, boundsLatLon };
}
