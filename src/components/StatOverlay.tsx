import type { RideStats } from "../lib/stats";
import { formatElevation, formatGradient } from "../lib/format";
import "./StatOverlay.css";

interface StatOverlayProps {
  stats: RideStats;
  viewMode: "3d" | "2d";
  onViewModeChange: (mode: "3d" | "2d") => void;
}

export function StatOverlay({
  stats,
  viewMode,
  onViewModeChange,
}: StatOverlayProps) {
  return (
    <div className="stat-overlay">
      <button
        className={viewMode === "2d" ? "active" : ""}
        onClick={() => onViewModeChange("2d")}
      >
        2D
      </button>
      <span className="divider">|</span>
      <button
        className={viewMode === "3d" ? "active" : ""}
        onClick={() => onViewModeChange("3d")}
      >
        3D
      </button>
      <span className="divider">|</span>
      <span className="stat">
        <span className="arrow up">↗</span>
        {formatElevation(stats.elevationGainM)}
      </span>
      <span className="stat">
        <span className="arrow down">↘</span>
        {formatElevation(stats.elevationLossM)}
      </span>
      <span className="divider">|</span>
      <span className="stat">Max {formatGradient(stats.maxGradientPct)}</span>
    </div>
  );
}
