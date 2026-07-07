import { useMemo, useState } from "react";
import { FileDropzone } from "./components/FileDropzone";
import { StatsPanel } from "./components/StatsPanel";
import { ControlsPanel } from "./components/ControlsPanel";
import { Viewer3D } from "./components/Viewer3D";
import { loadTrackFile } from "./lib/loadTrack";
import { computeRideStats } from "./lib/stats";
import { projectToPlanar } from "./lib/project";
import { resampleByDistance } from "./lib/resample";
import { buildPrintableGeometry, exportGeometryToStl, downloadBlob } from "./lib/exportStl";
import {
  computeHeightScale,
  computePlaneScale,
  computeFootprint,
} from "./lib/heightScale";
import {
  formatDistance,
  formatDuration,
  formatElevation,
  formatPower,
} from "./lib/format";
import { exportPrintableMapPng } from "./lib/exportMapPng";
import { getPrintBedPreset } from "./lib/printBeds";
import type { ParsedTrack } from "./lib/types";
import type { RideStats } from "./lib/stats";
import type { MapLayer, MapQuality } from "./lib/mapTiles";
import type { ColorMode } from "./lib/buildRibbonGeometry";
import "./App.css";

const DEFAULT_ELEVATION_COLORS = ["#2a9d3a", "#e9c46a", "#e76f51"];

const RESAMPLE_SPACING_M = 8;

function buildLabelLines(name: string, stats: RideStats): string[] {
  return [
    name,
    `${formatDistance(stats.totalDistanceM)}  •  ${formatDuration(stats.totalTimeS)}`,
    `${formatElevation(stats.elevationGainM)} climbing  •  NP ${formatPower(stats.normalizedPowerW)}`,
  ];
}

function App() {
  const [track, setTrack] = useState<ParsedTrack | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingMap, setIsExportingMap] = useState(false);

  const [widthMm, setWidthMm] = useState(2);
  const [heightExaggeration, setHeightExaggeration] = useState(1);
  const [targetSizeMm, setTargetSizeMm] = useState(200);
  const [mapLayer, setMapLayer] = useState<MapLayer | null>(null);
  const [mapQuality, setMapQuality] = useState<MapQuality>("standard");
  const [bedPresetId, setBedPresetId] = useState("bambu-x1c");
  const [customBedWidthMm, setCustomBedWidthMm] = useState(200);
  const [customBedDepthMm, setCustomBedDepthMm] = useState(200);
  const [showGrid, setShowGrid] = useState(true);
  const [colorMode, setColorMode] = useState<ColorMode>("gradient");
  const [elevationColors, setElevationColors] = useState<string[]>(
    DEFAULT_ELEVATION_COLORS,
  );
  const baseThicknessMm = 3;

  const bedPreset = getPrintBedPreset(bedPresetId);
  const bedWidthMm =
    bedPresetId === "custom" ? customBedWidthMm : bedPreset.widthMm;
  const bedDepthMm =
    bedPresetId === "custom" ? customBedDepthMm : bedPreset.depthMm;

  const stats = useMemo(
    () => (track ? computeRideStats(track.points) : null),
    [track],
  );

  const planarPoints = useMemo(() => {
    if (!track) return [];
    const projected = projectToPlanar(track.points);
    return resampleByDistance(projected, RESAMPLE_SPACING_M);
  }, [track]);

  const planeScale = useMemo(
    () => computePlaneScale(planarPoints, targetSizeMm),
    [planarPoints, targetSizeMm],
  );

  const footprint = useMemo(
    () => computeFootprint(planarPoints, widthMm, planeScale),
    [planarPoints, widthMm, planeScale],
  );

  const fitsOnBed =
    footprint.width <= bedWidthMm && footprint.depth <= bedDepthMm;

  const labelLines = useMemo(
    () => (track && stats ? buildLabelLines(track.name, stats) : []),
    [track, stats],
  );

  async function handleFile(file: File) {
    setError(null);
    setIsLoading(true);
    try {
      const parsed = await loadTrackFile(file);
      setTrack(parsed);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse file");
      setTrack(null);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleExport() {
    if (!track || !stats) return;
    setIsExporting(true);
    try {
      const geometry = await buildPrintableGeometry(planarPoints, {
        widthMm,
        heightScale: computeHeightScale(planarPoints, planeScale, heightExaggeration),
        baseThicknessMm,
        planeScale,
        colorMode,
        elevationColors,
      });

      const blob = exportGeometryToStl(geometry);
      downloadBlob(blob, `${track.name || "ride"}.stl`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to export STL");
    } finally {
      setIsExporting(false);
    }
  }

  async function handleExportMap() {
    if (!track || !stats) return;
    setIsExportingMap(true);
    try {
      const blob = await exportPrintableMapPng(track.points, {
        layer: mapLayer ?? "street",
        quality: mapQuality,
        title: track.name,
        labelLines,
      });
      downloadBlob(blob, `${track.name || "ride"}-map.png`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to export map image");
    } finally {
      setIsExportingMap(false);
    }
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>GPX / FIT → 3D Print</h1>
        <p>Turn a ride's elevation profile into a printable 3D model</p>
      </header>

      {!track && (
        <div className="upload-stage">
          <FileDropzone onFile={handleFile} error={error} />
          {isLoading && <p className="loading-text">Parsing file…</p>}
        </div>
      )}

      {track && stats && (
        <div className="main-layout">
          <div className="viewer-column">
            <Viewer3D
              points={track.points}
              stats={stats}
              widthMm={widthMm}
              heightExaggeration={heightExaggeration}
              targetSizeMm={targetSizeMm}
              baseThicknessMm={baseThicknessMm}
              mapLayer={mapLayer}
              mapQuality={mapQuality}
              bedWidthMm={bedWidthMm}
              bedDepthMm={bedDepthMm}
              showGrid={showGrid}
              colorMode={colorMode}
              elevationColors={elevationColors}
            />
          </div>
          <div className="side-column">
            <StatsPanel name={track.name} stats={stats} />
            <ControlsPanel
              widthMm={widthMm}
              onWidthChange={setWidthMm}
              heightExaggeration={heightExaggeration}
              onHeightExaggerationChange={setHeightExaggeration}
              targetSizeMm={targetSizeMm}
              onTargetSizeChange={setTargetSizeMm}
              onExport={handleExport}
              isExporting={isExporting}
              footprint={footprint}
              mapLayer={mapLayer}
              onMapLayerChange={setMapLayer}
              mapQuality={mapQuality}
              onMapQualityChange={setMapQuality}
              onExportMap={handleExportMap}
              isExportingMap={isExportingMap}
              bedPresetId={bedPresetId}
              onBedPresetChange={setBedPresetId}
              customBedWidthMm={customBedWidthMm}
              onCustomBedWidthChange={setCustomBedWidthMm}
              customBedDepthMm={customBedDepthMm}
              onCustomBedDepthChange={setCustomBedDepthMm}
              fitsOnBed={fitsOnBed}
              showGrid={showGrid}
              onShowGridChange={setShowGrid}
              colorMode={colorMode}
              onColorModeChange={setColorMode}
              elevationColors={elevationColors}
              onElevationColorsChange={setElevationColors}
            />
            <button className="reset-btn" onClick={() => setTrack(null)}>
              Load a different file
            </button>
            {error && <p className="dropzone-error">{error}</p>}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

