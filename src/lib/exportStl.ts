import { BufferGeometry, Mesh, Scene, Group } from "three";
import { STLExporter } from "three/examples/jsm/exporters/STLExporter.js";
import { buildRibbonGeometry, type ColorMode } from "./buildRibbonGeometry";
import type { PlanarPoint } from "./project";

export interface PrintableModelOptions {
  widthMm: number;
  heightScale: number;
  baseThicknessMm: number;
  planeScale: number;
  colorMode: ColorMode;
  elevationColors: string[];
}

export function buildPrintableGeometry(
  planarPoints: PlanarPoint[],
  options: PrintableModelOptions,
): BufferGeometry {
  const { widthMm, heightScale, baseThicknessMm, planeScale, colorMode, elevationColors } =
    options;

  const ribbon = buildRibbonGeometry(planarPoints, {
    widthMm,
    heightScale,
    baseThicknessMm,
    planeScale,
    minEleForBase: true,
    colorMode,
    elevationColors,
  });

  return ribbon.geometry;
}

export function exportGeometryToStl(geometry: BufferGeometry): Blob {
  const mesh = new Mesh(geometry);
  const scene = new Scene();
  const group = new Group();
  group.add(mesh);
  scene.add(group);

  const exporter = new STLExporter();
  const result = exporter.parse(scene, { binary: true }) as unknown as ArrayBuffer;
  return new Blob([result], {
    type: "application/octet-stream",
  });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
