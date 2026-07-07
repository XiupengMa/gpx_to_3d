import { useMemo, useState, useRef, useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Grid } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { RibbonMesh } from "./RibbonMesh";
import { StatOverlay } from "./StatOverlay";
import { MapGroundPlane } from "./MapGroundPlane";
import { PrintBedOutline } from "./PrintBedOutline";
import { projectToPlanar } from "../lib/project";
import { resampleByDistance } from "../lib/resample";
import {
  computeHeightScale,
  computePlaneScale,
  computeCenterOffset,
} from "../lib/heightScale";
import type { TrackPoint } from "../lib/types";
import type { RideStats } from "../lib/stats";
import type { MapLayer, MapQuality } from "../lib/mapTiles";
import { mapAttribution } from "../lib/mapAttribution";
import type { ColorMode } from "../lib/buildRibbonGeometry";

interface Viewer3DProps {
  points: TrackPoint[];
  stats: RideStats;
  widthMm: number;
  heightExaggeration: number;
  targetSizeMm: number;
  baseThicknessMm: number;
  mapLayer: MapLayer | null;
  mapQuality: MapQuality;
  bedWidthMm: number;
  bedDepthMm: number;
  showGrid: boolean;
  colorMode: ColorMode;
  elevationColors: string[];
}

const RESAMPLE_SPACING_M = 8;

function CameraRig({
  mode,
  modelSizeMm,
}: {
  mode: "3d" | "2d";
  modelSizeMm: number;
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const modelSizeRef = useRef(modelSizeMm);
  modelSizeRef.current = modelSizeMm;

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const cameraDistance = Math.max(modelSizeRef.current * 1.6, 50);
    if (mode === "2d") {
      controls.object.position.set(0, cameraDistance * 1.4, 0.01);
    } else {
      const d = cameraDistance / Math.sqrt(3);
      controls.object.position.set(d, d, d);
    }
    controls.target.set(0, 0, 0);
    controls.update();
  }, [mode]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.1}
    />
  );
}

export function Viewer3D({
  points,
  stats,
  widthMm,
  heightExaggeration,
  targetSizeMm,
  baseThicknessMm,
  mapLayer,
  mapQuality,
  bedWidthMm,
  bedDepthMm,
  showGrid,
  colorMode,
  elevationColors,
}: Viewer3DProps) {
  const [viewMode, setViewMode] = useState<"3d" | "2d">("3d");

  const planarPoints = useMemo(() => {
    const projected = projectToPlanar(points);
    return resampleByDistance(projected, RESAMPLE_SPACING_M);
  }, [points]);

  const planeScale = useMemo(
    () => computePlaneScale(planarPoints, targetSizeMm),
    [planarPoints, targetSizeMm],
  );

  const heightScale = useMemo(
    () => computeHeightScale(planarPoints, planeScale, heightExaggeration),
    [planarPoints, planeScale, heightExaggeration],
  );

  const centerOffset = useMemo(
    () => computeCenterOffset(planarPoints),
    [planarPoints],
  );

  const gridSize = Math.max(bedWidthMm, bedDepthMm, targetSizeMm) * 1.6;

  return (
    <div className="viewer3d-container">
      <StatOverlay stats={stats} viewMode={viewMode} onViewModeChange={setViewMode} />
      <Canvas
        shadows
        camera={{ position: [200, 180, 200], fov: 40, near: 0.1, far: 100000 }}
      >
        <color attach="background" args={["#f5f5f3"]} />
        <ambientLight intensity={0.7} />
        <directionalLight
          position={[100, 200, 100]}
          intensity={1.1}
          castShadow
          shadow-mapSize={[2048, 2048]}
        />
        {showGrid && (
          <Grid
            args={[gridSize, gridSize]}
            cellSize={gridSize / 30}
            cellColor="#ccc"
            sectionColor="#bbb"
            fadeDistance={gridSize * 4}
            position={[0, -0.01, 0]}
          />
        )}
        <PrintBedOutline
          widthMm={bedWidthMm}
          depthMm={bedDepthMm}
          yPosition={-baseThicknessMm - 0.03}
        />
        <MapGroundPlane
          points={points}
          layer={mapLayer}
          quality={mapQuality}
          planeScale={planeScale}
          centerOffset={centerOffset}
          yPosition={-baseThicknessMm - 0.05}
        />
        <RibbonMesh
          planarPoints={planarPoints}
          widthMm={widthMm}
          heightScale={heightScale}
          baseThicknessMm={baseThicknessMm}
          planeScale={planeScale}
          colorMode={colorMode}
          elevationColors={elevationColors}
        />
        <CameraRig mode={viewMode} modelSizeMm={targetSizeMm} />
      </Canvas>
      {mapLayer && (
        <div className="map-attribution">{mapAttribution(mapLayer)}</div>
      )}
    </div>
  );
}
