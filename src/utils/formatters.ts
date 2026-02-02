// Number formatting utilities for power system values

/**
 * Format power value (MW or MVAr)
 */
export function formatPower(value: number, unit: 'MW' | 'MVAr' = 'MW'): string {
  if (Math.abs(value) >= 1000) {
    return `${(value / 1000).toFixed(2)} G${unit.slice(1)}`;
  }
  return `${value.toFixed(1)} ${unit}`;
}

/**
 * Format voltage (either per-unit or kV)
 */
export function formatVoltage(
  valuePU: number,
  baseKV: number,
  showPerUnit: boolean
): string {
  if (showPerUnit) {
    return `${valuePU.toFixed(4)} p.u.`;
  }
  return `${(valuePU * baseKV).toFixed(2)} kV`;
}

/**
 * Format angle in degrees
 */
export function formatAngle(radians: number): string {
  const degrees = radians * (180 / Math.PI);
  return `${degrees.toFixed(2)}°`;
}

/**
 * Format percentage
 */
export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}

/**
 * Format impedance (per-unit)
 */
export function formatImpedance(r: number, x: number): string {
  return `${r.toFixed(4)} + j${x.toFixed(4)} p.u.`;
}

/**
 * Format line charging susceptance
 */
export function formatSusceptance(b: number): string {
  return `${b.toFixed(5)} p.u.`;
}

/**
 * Format thermal limit
 */
export function formatThermalLimit(mva: number): string {
  if (mva >= 9999) {
    return 'Unlimited';
  }
  return `${mva.toFixed(0)} MVA`;
}

/**
 * Format iteration count
 */
export function formatIterations(count: number): string {
  return count === 1 ? '1 iteration' : `${count} iterations`;
}

/**
 * Format solve time
 */
export function formatSolveTime(ms: number): string {
  if (ms < 1) {
    return `${(ms * 1000).toFixed(2)} µs`;
  }
  if (ms < 1000) {
    return `${ms.toFixed(2)} ms`;
  }
  return `${(ms / 1000).toFixed(2)} s`;
}

/**
 * Format mismatch value
 */
export function formatMismatch(value: number): string {
  if (Math.abs(value) < 1e-10) {
    return '0';
  }
  return value.toExponential(3);
}

/**
 * Get status color class based on solver status
 */
export function getStatusColorClass(status: string): string {
  switch (status) {
    case 'converged':
      return 'text-green-600 bg-green-100';
    case 'diverged':
    case 'error':
      return 'text-red-600 bg-red-100';
    case 'running':
      return 'text-blue-600 bg-blue-100';
    default:
      return 'text-gray-600 bg-gray-100';
  }
}
