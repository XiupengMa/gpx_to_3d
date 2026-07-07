import type { RideStats } from "../lib/stats";
import {
  formatDistance,
  formatDuration,
  formatElevation,
  formatPower,
} from "../lib/format";
import "./StatsPanel.css";

interface StatsPanelProps {
  name: string;
  stats: RideStats;
}

export function StatsPanel({ name, stats }: StatsPanelProps) {
  return (
    <div className="stats-panel">
      <h2 title={name}>{name}</h2>
      <dl>
        <div className="row">
          <dt>Time</dt>
          <dd>{formatDuration(stats.totalTimeS)}</dd>
        </div>
        <div className="row">
          <dt>Distance</dt>
          <dd>{formatDistance(stats.totalDistanceM)}</dd>
        </div>
        <div className="row">
          <dt>Climbing</dt>
          <dd>{formatElevation(stats.elevationGainM)}</dd>
        </div>
        <div className="row">
          <dt>Normalized Power</dt>
          <dd>{formatPower(stats.normalizedPowerW)}</dd>
        </div>
        {stats.avgPowerW !== null && (
          <div className="row muted">
            <dt>Avg Power</dt>
            <dd>{formatPower(stats.avgPowerW)}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}
