import { fetchStitchedMap, type MapLayer, type MapQuality } from "./mapTiles";
import { mapAttribution } from "./mapAttribution";
import type { TrackPoint } from "./types";

export interface MapPngOptions {
  layer: MapLayer;
  quality: MapQuality;
  title: string;
  labelLines: string[];
}

const PAGE_WIDTH_PX = 2550;
const PAGE_HEIGHT_PX = 3300;
const MARGIN_PX = 120;
const STATS_BLOCK_HEIGHT_PX = 260;

function latLonToPixel(
  lat: number,
  lon: number,
  bounds: { north: number; south: number; east: number; west: number },
  mapAreaWidth: number,
  mapAreaHeight: number,
): { x: number; y: number } {
  const x = ((lon - bounds.west) / (bounds.east - bounds.west)) * mapAreaWidth;
  const y = ((bounds.north - lat) / (bounds.north - bounds.south)) * mapAreaHeight;
  return { x, y };
}

export async function exportPrintableMapPng(
  points: TrackPoint[],
  options: MapPngOptions,
): Promise<Blob> {
  const { layer, quality, title, labelLines } = options;

  const lats = points.map((p) => p.lat);
  const lons = points.map((p) => p.lon);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);

  const { canvas: tileCanvas, boundsLatLon } = await fetchStitchedMap(
    minLat,
    maxLat,
    minLon,
    maxLon,
    layer,
    0.15,
    quality,
  );

  const canvas = document.createElement("canvas");
  canvas.width = PAGE_WIDTH_PX;
  canvas.height = PAGE_HEIGHT_PX;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not create canvas context");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const mapAreaX = MARGIN_PX;
  const mapAreaY = MARGIN_PX;
  const mapAreaWidth = PAGE_WIDTH_PX - MARGIN_PX * 2;
  const mapAreaHeight =
    PAGE_HEIGHT_PX - MARGIN_PX * 2 - STATS_BLOCK_HEIGHT_PX;

  const tileAspect = tileCanvas.width / tileCanvas.height;
  const areaAspect = mapAreaWidth / mapAreaHeight;
  let drawWidth = mapAreaWidth;
  let drawHeight = mapAreaHeight;
  if (tileAspect > areaAspect) {
    drawHeight = mapAreaWidth / tileAspect;
  } else {
    drawWidth = mapAreaHeight * tileAspect;
  }
  const drawX = mapAreaX + (mapAreaWidth - drawWidth) / 2;
  const drawY = mapAreaY + (mapAreaHeight - drawHeight) / 2;

  ctx.drawImage(tileCanvas, drawX, drawY, drawWidth, drawHeight);
  ctx.strokeStyle = "#999";
  ctx.lineWidth = 2;
  ctx.strokeRect(drawX, drawY, drawWidth, drawHeight);

  ctx.strokeStyle = "#e8341c";
  ctx.lineWidth = 6;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  points.forEach((p, i) => {
    const { x, y } = latLonToPixel(
      p.lat,
      p.lon,
      boundsLatLon,
      drawWidth,
      drawHeight,
    );
    if (i === 0) ctx.moveTo(drawX + x, drawY + y);
    else ctx.lineTo(drawX + x, drawY + y);
  });
  ctx.stroke();

  const startPx = latLonToPixel(
    points[0].lat,
    points[0].lon,
    boundsLatLon,
    drawWidth,
    drawHeight,
  );
  ctx.fillStyle = "#1a9c3f";
  ctx.beginPath();
  ctx.arc(drawX + startPx.x, drawY + startPx.y, 14, 0, Math.PI * 2);
  ctx.fill();

  const endPx = latLonToPixel(
    points[points.length - 1].lat,
    points[points.length - 1].lon,
    boundsLatLon,
    drawWidth,
    drawHeight,
  );
  ctx.fillStyle = "#e8341c";
  ctx.beginPath();
  ctx.arc(drawX + endPx.x, drawY + endPx.y, 14, 0, Math.PI * 2);
  ctx.fill();

  const attribution = mapAttribution(layer);
  ctx.font = "24px system-ui, sans-serif";
  const attrWidth = ctx.measureText(attribution).width;
  ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
  ctx.fillRect(
    drawX + drawWidth - attrWidth - 24,
    drawY + drawHeight - 44,
    attrWidth + 20,
    36,
  );
  ctx.fillStyle = "#444";
  ctx.fillText(
    attribution,
    drawX + drawWidth - attrWidth - 14,
    drawY + drawHeight - 18,
  );

  const statsY = PAGE_HEIGHT_PX - MARGIN_PX - STATS_BLOCK_HEIGHT_PX + 60;
  ctx.fillStyle = "#111";
  ctx.font = "bold 56px system-ui, sans-serif";
  ctx.fillText(title, MARGIN_PX, statsY);

  ctx.font = "36px system-ui, sans-serif";
  ctx.fillStyle = "#333";
  labelLines.slice(1).forEach((line, i) => {
    ctx.fillText(line, MARGIN_PX, statsY + 60 + i * 48);
  });

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Failed to encode PNG"));
    }, "image/png");
  });
}
