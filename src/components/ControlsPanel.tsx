import type { MapLayer, MapQuality } from "../lib/mapTiles";
import type { ColorMode } from "../lib/buildRibbonGeometry";
import { PRINT_BED_PRESETS } from "../lib/printBeds";
import "./ControlsPanel.css";

const MAX_ELEVATION_COLORS = 4;
const DEFAULT_NEW_COLOR = "#4f83cc";

interface ControlsPanelProps {
  widthMm: number;
  onWidthChange: (v: number) => void;
  heightExaggeration: number;
  onHeightExaggerationChange: (v: number) => void;
  targetSizeMm: number;
  onTargetSizeChange: (v: number) => void;
  onExport: () => void;
  isExporting: boolean;
  footprint: { width: number; depth: number } | null;
  mapLayer: MapLayer | null;
  onMapLayerChange: (v: MapLayer | null) => void;
  mapQuality: MapQuality;
  onMapQualityChange: (v: MapQuality) => void;
  onExportMap: () => void;
  isExportingMap: boolean;
  bedPresetId: string;
  onBedPresetChange: (v: string) => void;
  customBedWidthMm: number;
  onCustomBedWidthChange: (v: number) => void;
  customBedDepthMm: number;
  onCustomBedDepthChange: (v: number) => void;
  fitsOnBed: boolean;
  showGrid: boolean;
  onShowGridChange: (v: boolean) => void;
  colorMode: ColorMode;
  onColorModeChange: (v: ColorMode) => void;
  elevationColors: string[];
  onElevationColorsChange: (v: string[]) => void;
}

const MAP_LAYER_OPTIONS: Array<{ value: MapLayer | null; label: string }> = [
  { value: null, label: "Off" },
  { value: "street", label: "Street" },
  { value: "satellite", label: "Satellite" },
  { value: "terrain", label: "Terrain" },
];

const MAP_QUALITY_OPTIONS: Array<{ value: MapQuality; label: string }> = [
  { value: "standard", label: "Standard" },
  { value: "high", label: "High" },
  { value: "ultra", label: "Ultra" },
];

export function ControlsPanel({
  widthMm,
  onWidthChange,
  heightExaggeration,
  onHeightExaggerationChange,
  targetSizeMm,
  onTargetSizeChange,
  onExport,
  isExporting,
  footprint,
  mapLayer,
  onMapLayerChange,
  mapQuality,
  onMapQualityChange,
  onExportMap,
  isExportingMap,
  bedPresetId,
  onBedPresetChange,
  customBedWidthMm,
  onCustomBedWidthChange,
  customBedDepthMm,
  onCustomBedDepthChange,
  fitsOnBed,
  showGrid,
  onShowGridChange,
  colorMode,
  onColorModeChange,
  elevationColors,
  onElevationColorsChange,
}: ControlsPanelProps) {
  function updateColorAt(index: number, hex: string) {
    const next = [...elevationColors];
    next[index] = hex;
    onElevationColorsChange(next);
  }

  function addColor() {
    if (elevationColors.length >= MAX_ELEVATION_COLORS) return;
    onElevationColorsChange([...elevationColors, DEFAULT_NEW_COLOR]);
  }

  function removeColor(index: number) {
    if (elevationColors.length <= 1) return;
    onElevationColorsChange(elevationColors.filter((_, i) => i !== index));
  }
  return (
    <div className="controls-panel">
      <h2>Print settings</h2>

      <label className="control-row">
        <span>Printer bed</span>
        <select
          value={bedPresetId}
          onChange={(e) => onBedPresetChange(e.target.value)}
        >
          {PRINT_BED_PRESETS.map((preset) => (
            <option key={preset.id} value={preset.id}>
              {preset.label}
            </option>
          ))}
        </select>
      </label>

      {bedPresetId === "custom" && (
        <div className="control-row custom-bed-row">
          <label>
            <span>Width (mm)</span>
            <input
              type="number"
              min={50}
              max={1000}
              value={customBedWidthMm}
              onChange={(e) => onCustomBedWidthChange(Number(e.target.value))}
            />
          </label>
          <label>
            <span>Depth (mm)</span>
            <input
              type="number"
              min={50}
              max={1000}
              value={customBedDepthMm}
              onChange={(e) => onCustomBedDepthChange(Number(e.target.value))}
            />
          </label>
        </div>
      )}

      {!fitsOnBed && (
        <p className="bed-warning">
          Model footprint exceeds the print bed — reduce model size or ribbon
          width.
        </p>
      )}

      <label className="control-row">
        <span>Ribbon width</span>
        <input
          type="range"
          min={0.1}
          max={5}
          step={0.1}
          value={widthMm}
          onChange={(e) => onWidthChange(Number(e.target.value))}
        />
        <span className="value">{widthMm.toFixed(1)} mm</span>
      </label>

      <label className="control-row">
        <span>Height exaggeration</span>
        <input
          type="range"
          min={0.1}
          max={2}
          step={0.1}
          value={heightExaggeration}
          onChange={(e) => onHeightExaggerationChange(Number(e.target.value))}
        />
        <span className="value">{heightExaggeration.toFixed(1)}x</span>
      </label>

      <label className="control-row">
        <span>Model size (longest side)</span>
        <input
          type="range"
          min={100}
          max={350}
          step={10}
          value={targetSizeMm}
          onChange={(e) => onTargetSizeChange(Number(e.target.value))}
        />
        <span className="value">
          {targetSizeMm} mm
          {footprint
            ? ` (footprint ${(footprint.width / 10).toFixed(1)}×${(
                footprint.depth / 10
              ).toFixed(1)} cm)`
            : ""}
        </span>
      </label>

      <h2 className="section-heading">Coloring</h2>

      <div className="control-row layer-picker">
        <button
          className={colorMode === "gradient" ? "layer-btn active" : "layer-btn"}
          onClick={() => onColorModeChange("gradient")}
        >
          By gradient
        </button>
        <button
          className={colorMode === "elevation" ? "layer-btn active" : "layer-btn"}
          onClick={() => onColorModeChange("elevation")}
        >
          By elevation
        </button>
      </div>

      {colorMode === "elevation" && (
        <div className="control-row color-picker-row">
          {elevationColors.map((hex, i) => (
            <div key={i} className="color-swatch-wrap">
              <input
                type="color"
                value={hex}
                onChange={(e) => updateColorAt(i, e.target.value)}
              />
              {elevationColors.length > 1 && (
                <button
                  className="color-remove-btn"
                  onClick={() => removeColor(i)}
                  aria-label="Remove color"
                >
                  ×
                </button>
              )}
            </div>
          ))}
          {elevationColors.length < MAX_ELEVATION_COLORS && (
            <button className="color-add-btn" onClick={addColor}>
              +
            </button>
          )}
        </div>
      )}

      <label className="control-row checkbox-row">
        <input
          type="checkbox"
          checked={showGrid}
          onChange={(e) => onShowGridChange(e.target.checked)}
        />
        <span>Show grid guidelines</span>
      </label>

      <button
        className="export-btn"
        onClick={onExport}
        disabled={isExporting}
      >
        {isExporting ? "Preparing STL…" : "Export STL for printing"}
      </button>

      <h2 className="section-heading">Map base layer</h2>

      <div className="control-row layer-picker">
        {MAP_LAYER_OPTIONS.map((opt) => (
          <button
            key={opt.label}
            className={mapLayer === opt.value ? "layer-btn active" : "layer-btn"}
            onClick={() => onMapLayerChange(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {mapLayer && (
        <label className="control-row">
          <span>Map resolution</span>
          <div className="layer-picker">
            {MAP_QUALITY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                className={mapQuality === opt.value ? "layer-btn active" : "layer-btn"}
                onClick={() => onMapQualityChange(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </label>
      )}

      <button
        className="export-btn secondary"
        onClick={onExportMap}
        disabled={isExportingMap}
      >
        {isExportingMap ? "Preparing map…" : "Export printable map (PNG)"}
      </button>
    </div>
  );
}
