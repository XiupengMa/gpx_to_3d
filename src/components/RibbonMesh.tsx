import { useMemo } from "react";
import { DoubleSide } from "three";
import { buildRibbonGeometry, type ColorMode } from "../lib/buildRibbonGeometry";
import type { PlanarPoint } from "../lib/project";

interface RibbonMeshProps {
  planarPoints: PlanarPoint[];
  widthMm: number;
  heightScale: number;
  baseThicknessMm: number;
  planeScale: number;
  colorMode: ColorMode;
  elevationColors: string[];
}

export function RibbonMesh({
  planarPoints,
  widthMm,
  heightScale,
  baseThicknessMm,
  planeScale,
  colorMode,
  elevationColors,
}: RibbonMeshProps) {
  const { geometry } = useMemo(
    () =>
      buildRibbonGeometry(planarPoints, {
        widthMm,
        heightScale,
        baseThicknessMm,
        planeScale,
        minEleForBase: true,
        colorMode,
        elevationColors,
      }),
    [
      planarPoints,
      widthMm,
      heightScale,
      baseThicknessMm,
      planeScale,
      colorMode,
      elevationColors,
    ],
  );

  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial
        vertexColors
        side={DoubleSide}
        roughness={0.6}
        metalness={0.05}
      />
    </mesh>
  );
}

export type { PlanarPoint };
