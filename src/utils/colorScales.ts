// Color scales for power system visualization

/**
 * Get color for voltage magnitude
 * Normal range: 0.95 - 1.05 p.u. (green)
 * Warning range: 0.94 - 0.95 or 1.05 - 1.06 (yellow)
 * Violation: < 0.94 or > 1.06 (red)
 */
export function getVoltageColor(voltagePU: number): string {
  if (voltagePU < 0.94 || voltagePU > 1.06) {
    return '#ef4444'; // Red - violation
  }
  if (voltagePU < 0.95 || voltagePU > 1.05) {
    return '#f59e0b'; // Amber - warning
  }
  return '#22c55e'; // Green - normal
}

/**
 * Get background color for voltage (lighter version for bus nodes)
 */
export function getVoltageBgColor(voltagePU: number): string {
  if (voltagePU < 0.94 || voltagePU > 1.06) {
    return '#fecaca'; // Light red
  }
  if (voltagePU < 0.95 || voltagePU > 1.05) {
    return '#fef3c7'; // Light amber
  }
  return '#dcfce7'; // Light green
}

/**
 * Get color for line loading percentage
 * Light: 0-50% (green)
 * Moderate: 50-75% (yellow)
 * Heavy: 75-100% (orange)
 * Overloaded: >100% (red)
 */
export function getLoadingColor(loadingPercent: number): string {
  if (loadingPercent > 100) {
    return '#ef4444'; // Red - overloaded
  }
  if (loadingPercent > 75) {
    return '#f97316'; // Orange - heavy
  }
  if (loadingPercent > 50) {
    return '#eab308'; // Yellow - moderate
  }
  return '#22c55e'; // Green - light
}

/**
 * Get line stroke width based on power flow magnitude
 */
export function getFlowStrokeWidth(powerMW: number, maxPowerMW: number = 100): number {
  const normalized = Math.min(Math.abs(powerMW) / maxPowerMW, 1);
  return 2 + normalized * 4; // 2-6 pixels
}

/**
 * Get bus type color for display
 */
export function getBusTypeColor(busType: 'slack' | 'pv' | 'pq'): {
  bg: string;
  border: string;
  text: string;
  label: string;
} {
  switch (busType) {
    case 'slack':
      return {
        bg: '#fef3c7',     // Light yellow
        border: '#f59e0b', // Amber
        text: '#92400e',   // Dark amber
        label: 'Slack',
      };
    case 'pv':
      return {
        bg: '#dcfce7',     // Light green
        border: '#22c55e', // Green
        text: '#166534',   // Dark green
        label: 'PV',
      };
    case 'pq':
      return {
        bg: '#dbeafe',     // Light blue
        border: '#3b82f6', // Blue
        text: '#1e40af',   // Dark blue
        label: 'PQ',
      };
    default:
      return {
        bg: '#f3f4f6',
        border: '#9ca3af',
        text: '#374151',
        label: 'Unknown',
      };
  }
}

/**
 * Format color gradient for SVG
 */
export function createLoadingGradient(loading: number): string {
  const color = getLoadingColor(loading);
  return color;
}
