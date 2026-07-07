import type { TrackPoint } from "./types";

export interface RideStats {
  totalDistanceM: number;
  totalTimeS: number | null;
  elevationGainM: number;
  elevationLossM: number;
  maxGradientPct: number;
  normalizedPowerW: number | null;
  avgPowerW: number | null;
}

const ELEVATION_NOISE_THRESHOLD_M = 0.5;
const ELEVATION_SMOOTHING_WINDOW_M = 30;

function smoothElevation(points: TrackPoint[], windowM: number): number[] {
  const smoothed = new Array<number>(points.length);
  let lo = 0;
  let hi = 0;
  let sum = points[0].ele;

  for (let i = 0; i < points.length; i++) {
    while (points[i].distance - points[lo].distance > windowM / 2) {
      sum -= points[lo].ele;
      lo++;
    }
    while (
      hi < points.length - 1 &&
      points[hi + 1].distance - points[i].distance <= windowM / 2
    ) {
      hi++;
      sum += points[hi].ele;
    }
    smoothed[i] = sum / (hi - lo + 1);
  }

  return smoothed;
}

function computeElevationSwings(
  smoothedEle: number[],
  thresholdM: number,
): { elevationGainM: number; elevationLossM: number } {
  let elevationGainM = 0;
  let elevationLossM = 0;

  if (smoothedEle.length === 0) return { elevationGainM, elevationLossM };

  let extremum = smoothedEle[0];
  let lastDir = 0;

  for (let i = 1; i < smoothedEle.length; i++) {
    const delta = smoothedEle[i] - smoothedEle[i - 1];
    const dir = delta > 0 ? 1 : delta < 0 ? -1 : lastDir;

    if (lastDir !== 0 && dir !== lastDir) {
      const swing = smoothedEle[i - 1] - extremum;
      if (Math.abs(swing) >= thresholdM) {
        if (swing > 0) elevationGainM += swing;
        else elevationLossM += -swing;
        extremum = smoothedEle[i - 1];
      }
    }
    if (dir !== 0) lastDir = dir;
  }

  const finalSwing = smoothedEle[smoothedEle.length - 1] - extremum;
  if (Math.abs(finalSwing) >= thresholdM) {
    if (finalSwing > 0) elevationGainM += finalSwing;
    else elevationLossM += -finalSwing;
  }

  return { elevationGainM, elevationLossM };
}

export function computeRideStats(points: TrackPoint[]): RideStats {
  if (points.length === 0) {
    return {
      totalDistanceM: 0,
      totalTimeS: null,
      elevationGainM: 0,
      elevationLossM: 0,
      maxGradientPct: 0,
      normalizedPowerW: null,
      avgPowerW: null,
    };
  }

  const totalDistanceM = points[points.length - 1].distance;

  const first = points[0];
  const last = points[points.length - 1];
  const totalTimeS =
    first.time !== null && last.time !== null
      ? (last.time - first.time) / 1000
      : null;

  const smoothedEle = smoothElevation(points, ELEVATION_SMOOTHING_WINDOW_M);
  const { elevationGainM, elevationLossM } = computeElevationSwings(
    smoothedEle,
    ELEVATION_NOISE_THRESHOLD_M,
  );

  let maxGradientPct = 0;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const distDelta = curr.distance - prev.distance;

    if (distDelta > 1) {
      const gradient = ((curr.ele - prev.ele) / distDelta) * 100;
      if (gradient > maxGradientPct) maxGradientPct = gradient;
    }
  }

  const { normalizedPowerW, avgPowerW } = computeNormalizedPower(points);

  return {
    totalDistanceM,
    totalTimeS,
    elevationGainM,
    elevationLossM,
    maxGradientPct,
    normalizedPowerW,
    avgPowerW,
  };
}

function computeNormalizedPower(points: TrackPoint[]): {
  normalizedPowerW: number | null;
  avgPowerW: number | null;
} {
  const withPower = points.filter(
    (p): p is TrackPoint & { power: number; time: number } =>
      p.power !== null && p.time !== null,
  );

  if (withPower.length < 2) {
    return { normalizedPowerW: null, avgPowerW: null };
  }

  const startTime = withPower[0].time;
  const endTime = withPower[withPower.length - 1].time;
  const durationS = Math.round((endTime - startTime) / 1000);
  if (durationS < 1) {
    return { normalizedPowerW: null, avgPowerW: null };
  }

  const series = new Array<number>(durationS + 1).fill(0);
  let pointIdx = 0;
  for (let t = 0; t <= durationS; t++) {
    const targetTime = startTime + t * 1000;
    while (
      pointIdx < withPower.length - 1 &&
      withPower[pointIdx + 1].time <= targetTime
    ) {
      pointIdx++;
    }
    series[t] = withPower[pointIdx].power;
  }

  const avgPowerW = series.reduce((a, b) => a + b, 0) / series.length;

  const windowSize = Math.min(30, series.length);
  const rollingFourthPowers: number[] = [];
  let windowSum = 0;
  for (let i = 0; i < series.length; i++) {
    windowSum += series[i];
    if (i >= windowSize) {
      windowSum -= series[i - windowSize];
    }
    if (i >= windowSize - 1) {
      const windowAvg = windowSum / windowSize;
      rollingFourthPowers.push(windowAvg ** 4);
    }
  }

  if (rollingFourthPowers.length === 0) {
    return { normalizedPowerW: avgPowerW, avgPowerW };
  }

  const meanFourthPower =
    rollingFourthPowers.reduce((a, b) => a + b, 0) / rollingFourthPowers.length;
  const normalizedPowerW = meanFourthPower ** 0.25;

  return { normalizedPowerW, avgPowerW };
}
