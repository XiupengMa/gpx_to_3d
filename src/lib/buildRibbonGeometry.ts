import { BufferGeometry, BufferAttribute, Vector3, type Color } from "three";
import type { PlanarPoint } from "./project";
import { gradientToColor } from "./gradientColor";
import { bandColorForHeight, bandBoundaryHeights } from "./elevationBands";
import { computeFootprint, computeCenterOffset } from "./heightScale";

export type ColorMode = "gradient" | "elevation";

export interface RibbonOptions {
  widthMm: number;
  heightScale: number;
  baseThicknessMm: number;
  minEleForBase: boolean;
  planeScale: number;
  colorMode: ColorMode;
  elevationColors: string[];
}

export interface RibbonResult {
  geometry: BufferGeometry;
  footprint: { width: number; depth: number };
  centerOffset: { x: number; z: number };
}

interface CrossSection {
  x: number;
  z: number;
  y: number;
  nx: number;
  nz: number;
  gradientPct: number;
}

const DECK_COLOR: [number, number, number] = [0.75, 0.72, 0.68];

function computeNormals2D(points: PlanarPoint[]): Array<[number, number]> {
  const normals: Array<[number, number]> = [];
  for (let i = 0; i < points.length; i++) {
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];
    const dx = next.x - prev.x;
    const dz = next.z - prev.z;
    const len = Math.hypot(dx, dz) || 1;
    normals.push([-dz / len, dx / len]);
  }
  return normals;
}

function lerpSection(a: CrossSection, b: CrossSection, t: number): CrossSection {
  return {
    x: a.x + (b.x - a.x) * t,
    z: a.z + (b.z - a.z) * t,
    y: a.y + (b.y - a.y) * t,
    nx: a.nx + (b.nx - a.nx) * t,
    nz: a.nz + (b.nz - a.nz) * t,
    gradientPct: a.gradientPct + (b.gradientPct - a.gradientPct) * t,
  };
}

/**
 * Subdivide a polyline of cross-sections so that no consecutive pair
 * straddles a band boundary height. This lets each resulting sub-segment
 * be colored with a single flat band color (no vertex-interpolated blend).
 */
function subdivideAtBandBoundaries(
  sections: CrossSection[],
  boundaries: number[],
): CrossSection[] {
  if (boundaries.length === 0) return sections;

  const result: CrossSection[] = [sections[0]];
  for (let i = 0; i < sections.length - 1; i++) {
    const a = sections[i];
    const b = sections[i + 1];
    const lo = Math.min(a.y, b.y);
    const hi = Math.max(a.y, b.y);

    const crossings = boundaries
      .filter((h) => h > lo && h < hi)
      .map((h) => (h - a.y) / (b.y - a.y))
      .sort((t1, t2) => t1 - t2);

    for (const t of crossings) {
      result.push(lerpSection(a, b, t));
    }
    result.push(b);
  }
  return result;
}

function buildSections(
  planarPoints: PlanarPoint[],
  centerX: number,
  centerZ: number,
  minEle: number,
  planeScale: number,
  heightScale: number,
): CrossSection[] {
  const normals2D = computeNormals2D(planarPoints);
  return planarPoints.map((p, i) => ({
    x: (p.x - centerX) * planeScale,
    z: (p.z - centerZ) * planeScale,
    y: (p.ele - minEle) * heightScale,
    nx: normals2D[i][0],
    nz: normals2D[i][1],
    gradientPct: p.gradientPct,
  }));
}

interface RailPoints {
  leftTop: Vector3[];
  rightTop: Vector3[];
  leftBottom: Vector3[];
  rightBottom: Vector3[];
}

function buildRails(
  sections: CrossSection[],
  halfWidth: number,
  baseThicknessMm: number,
): RailPoints {
  const leftTop: Vector3[] = [];
  const rightTop: Vector3[] = [];
  const leftBottom: Vector3[] = [];
  const rightBottom: Vector3[] = [];

  for (const s of sections) {
    leftTop.push(new Vector3(s.x + s.nx * halfWidth, s.y, s.z + s.nz * halfWidth));
    rightTop.push(new Vector3(s.x - s.nx * halfWidth, s.y, s.z - s.nz * halfWidth));
    leftBottom.push(
      new Vector3(s.x + s.nx * halfWidth, -baseThicknessMm, s.z + s.nz * halfWidth),
    );
    rightBottom.push(
      new Vector3(s.x - s.nx * halfWidth, -baseThicknessMm, s.z - s.nz * halfWidth),
    );
  }
  return { leftTop, rightTop, leftBottom, rightBottom };
}

interface MeshBuilder {
  positions: number[];
  colors: number[];
  indices: number[];
}

function makeMeshBuilder(): MeshBuilder {
  return { positions: [], colors: [], indices: [] };
}

function pushVertex(
  m: MeshBuilder,
  v: Vector3,
  color: [number, number, number],
): number {
  m.positions.push(v.x, v.y, v.z);
  m.colors.push(color[0], color[1], color[2]);
  return m.positions.length / 3 - 1;
}

function quad(
  m: MeshBuilder,
  aIdx: number,
  bIdx: number,
  cIdx: number,
  dIdx: number,
) {
  m.indices.push(aIdx, bIdx, cIdx);
  m.indices.push(aIdx, cIdx, dIdx);
}

/** Smooth per-vertex coloring (shared vertices, blended across triangles). */
function buildSmoothMesh(
  sections: CrossSection[],
  rails: RailPoints,
  colorForSection: (s: CrossSection) => Color,
): MeshBuilder {
  const m = makeMeshBuilder();
  const n = sections.length;
  const { leftTop, rightTop, leftBottom, rightBottom } = rails;

  const topLeftIdx: number[] = [];
  const topRightIdx: number[] = [];
  const botLeftIdx: number[] = [];
  const botRightIdx: number[] = [];

  for (let i = 0; i < n; i++) {
    const color = colorForSection(sections[i]);
    const colorArr: [number, number, number] = [color.r, color.g, color.b];
    topLeftIdx.push(pushVertex(m, leftTop[i], colorArr));
    topRightIdx.push(pushVertex(m, rightTop[i], colorArr));
    botLeftIdx.push(pushVertex(m, leftBottom[i], DECK_COLOR));
    botRightIdx.push(pushVertex(m, rightBottom[i], DECK_COLOR));
  }

  for (let i = 0; i < n - 1; i++) {
    quad(m, topLeftIdx[i], topRightIdx[i], topRightIdx[i + 1], topLeftIdx[i + 1]);
    quad(m, botLeftIdx[i + 1], botRightIdx[i + 1], botRightIdx[i], botLeftIdx[i]);
    quad(m, topLeftIdx[i + 1], topLeftIdx[i], botLeftIdx[i], botLeftIdx[i + 1]);
    quad(m, topRightIdx[i], topRightIdx[i + 1], botRightIdx[i + 1], botRightIdx[i]);
  }

  quad(m, topRightIdx[0], topLeftIdx[0], botLeftIdx[0], botRightIdx[0]);
  quad(
    m,
    topLeftIdx[n - 1],
    topRightIdx[n - 1],
    botRightIdx[n - 1],
    botLeftIdx[n - 1],
  );

  return m;
}

/**
 * Flat per-segment coloring with duplicated vertices at every segment
 * boundary — guarantees a sharp, non-interpolated color cut at each
 * elevation band boundary (band boundaries are pre-subdivided into the
 * section list before this is called).
 */
function buildBandedMesh(
  sections: CrossSection[],
  rails: RailPoints,
  colorForSection: (s: CrossSection) => Color,
): MeshBuilder {
  const m = makeMeshBuilder();
  const n = sections.length;
  const { leftTop, rightTop, leftBottom, rightBottom } = rails;

  for (let i = 0; i < n - 1; i++) {
    const segColor = colorForSection(lerpSection(sections[i], sections[i + 1], 0.5));
    const colorArr: [number, number, number] = [segColor.r, segColor.g, segColor.b];

    const tl0 = pushVertex(m, leftTop[i], colorArr);
    const tr0 = pushVertex(m, rightTop[i], colorArr);
    const tl1 = pushVertex(m, leftTop[i + 1], colorArr);
    const tr1 = pushVertex(m, rightTop[i + 1], colorArr);
    quad(m, tl0, tr0, tr1, tl1);

    const bl0 = pushVertex(m, leftBottom[i], DECK_COLOR);
    const br0 = pushVertex(m, rightBottom[i], DECK_COLOR);
    const bl1 = pushVertex(m, leftBottom[i + 1], DECK_COLOR);
    const br1 = pushVertex(m, rightBottom[i + 1], DECK_COLOR);
    quad(m, bl1, br1, br0, bl0);

    const ltl0 = pushVertex(m, leftTop[i], colorArr);
    const lbl0 = pushVertex(m, leftBottom[i], colorArr);
    const ltl1 = pushVertex(m, leftTop[i + 1], colorArr);
    const lbl1 = pushVertex(m, leftBottom[i + 1], colorArr);
    quad(m, ltl1, ltl0, lbl0, lbl1);

    const rtr0 = pushVertex(m, rightTop[i], colorArr);
    const rbr0 = pushVertex(m, rightBottom[i], colorArr);
    const rtr1 = pushVertex(m, rightTop[i + 1], colorArr);
    const rbr1 = pushVertex(m, rightBottom[i + 1], colorArr);
    quad(m, rtr0, rtr1, rbr1, rbr0);
  }

  const startColor = colorForSection(sections[0]);
  const startColorArr: [number, number, number] = [
    startColor.r,
    startColor.g,
    startColor.b,
  ];
  quad(
    m,
    pushVertex(m, rightTop[0], startColorArr),
    pushVertex(m, leftTop[0], startColorArr),
    pushVertex(m, leftBottom[0], startColorArr),
    pushVertex(m, rightBottom[0], startColorArr),
  );

  const endColor = colorForSection(sections[n - 1]);
  const endColorArr: [number, number, number] = [endColor.r, endColor.g, endColor.b];
  quad(
    m,
    pushVertex(m, leftTop[n - 1], endColorArr),
    pushVertex(m, rightTop[n - 1], endColorArr),
    pushVertex(m, rightBottom[n - 1], endColorArr),
    pushVertex(m, leftBottom[n - 1], endColorArr),
  );

  return m;
}

export function buildRibbonGeometry(
  planarPoints: PlanarPoint[],
  options: RibbonOptions,
): RibbonResult {
  const { widthMm, heightScale, baseThicknessMm, planeScale, colorMode, elevationColors } =
    options;
  const halfWidth = widthMm / 2;

  const { x: centerX, z: centerZ } = computeCenterOffset(planarPoints);

  const minEle = Math.min(...planarPoints.map((p) => p.ele));
  const maxEle = Math.max(...planarPoints.map((p) => p.ele));
  const minY = 0;
  const maxY = (maxEle - minEle) * heightScale;

  let sections = buildSections(
    planarPoints,
    centerX,
    centerZ,
    minEle,
    planeScale,
    heightScale,
  );

  let meshBuilder: MeshBuilder;

  if (colorMode === "elevation") {
    const boundaries = bandBoundaryHeights(minY, maxY, elevationColors.length);
    sections = subdivideAtBandBoundaries(sections, boundaries);
    const rails = buildRails(sections, halfWidth, baseThicknessMm);
    meshBuilder = buildBandedMesh(sections, rails, (s) =>
      bandColorForHeight(s.y, minY, maxY, elevationColors),
    );
  } else {
    const rails = buildRails(sections, halfWidth, baseThicknessMm);
    meshBuilder = buildSmoothMesh(sections, rails, (s) =>
      gradientToColor(s.gradientPct),
    );
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(meshBuilder.positions), 3),
  );
  geometry.setAttribute(
    "color",
    new BufferAttribute(new Float32Array(meshBuilder.colors), 3),
  );
  geometry.setIndex(meshBuilder.indices);
  geometry.computeVertexNormals();

  return {
    geometry,
    footprint: computeFootprint(planarPoints, widthMm, planeScale),
    centerOffset: { x: centerX, z: centerZ },
  };
}
