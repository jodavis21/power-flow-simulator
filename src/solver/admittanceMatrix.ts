import { complex, add, multiply, divide, type Complex } from 'mathjs';
import type { Bus, Branch } from './types';

/**
 * Build the bus admittance matrix (Y-bus) for power flow analysis.
 *
 * For each branch with series admittance y and shunt susceptance b:
 * - Diagonal: Y[i,i] += y + jb/2
 * - Off-diagonal: Y[i,j] = Y[j,i] = -y
 *
 * For transformers with tap ratio a:
 * - Y[from,from] += y / a^2
 * - Y[to,to] += y
 * - Y[from,to] = -y / a
 * - Y[to,from] = -y / a
 */
export function buildAdmittanceMatrix(
  buses: Bus[],
  branches: Branch[]
): { Ybus: Complex[][]; busIndexMap: Map<string, number>; G: number[][]; B: number[][] } {
  const n = buses.length;

  // Create bus index mapping
  const busIndexMap = new Map<string, number>();
  buses.forEach((bus, index) => {
    busIndexMap.set(bus.id, index);
  });

  // Initialize Y-bus with zeros
  const Ybus: Complex[][] = Array(n)
    .fill(null)
    .map(() =>
      Array(n)
        .fill(null)
        .map(() => complex(0, 0))
    );

  // Build Y-bus from branches
  for (const branch of branches) {
    const i = busIndexMap.get(branch.fromBus);
    const j = busIndexMap.get(branch.toBus);

    if (i === undefined || j === undefined) {
      console.warn(`Branch ${branch.id} references unknown bus`);
      continue;
    }

    // Series impedance
    const z = complex(branch.r, branch.x);

    // Series admittance (y = 1/z)
    const y = divide(complex(1, 0), z) as Complex;

    // Shunt admittance (line charging)
    const yShunt = complex(0, branch.b / 2);

    // Tap ratio (1.0 for regular lines)
    const tap = branch.tapRatio || 1.0;

    if (Math.abs(tap - 1.0) < 1e-6) {
      // Simple transmission line (no transformer)
      // Diagonal elements
      Ybus[i][i] = add(Ybus[i][i], add(y, yShunt)) as Complex;
      Ybus[j][j] = add(Ybus[j][j], add(y, yShunt)) as Complex;

      // Off-diagonal elements
      Ybus[i][j] = add(Ybus[i][j], multiply(-1, y)) as Complex;
      Ybus[j][i] = add(Ybus[j][i], multiply(-1, y)) as Complex;
    } else {
      // Transformer model
      const tapSq = tap * tap;

      // Diagonal elements
      Ybus[i][i] = add(Ybus[i][i], divide(y, tapSq)) as Complex;
      Ybus[j][j] = add(Ybus[j][j], y) as Complex;

      // Off-diagonal elements
      const yOverTap = divide(y, tap) as Complex;
      Ybus[i][j] = add(Ybus[i][j], multiply(-1, yOverTap)) as Complex;
      Ybus[j][i] = add(Ybus[j][i], multiply(-1, yOverTap)) as Complex;
    }
  }

  // Extract G (conductance) and B (susceptance) matrices
  const G: number[][] = Array(n)
    .fill(null)
    .map(() => Array(n).fill(0));
  const B: number[][] = Array(n)
    .fill(null)
    .map(() => Array(n).fill(0));

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      G[i][j] = (Ybus[i][j] as any).re ?? 0;
      B[i][j] = (Ybus[i][j] as any).im ?? 0;
    }
  }

  return { Ybus, busIndexMap, G, B };
}

/**
 * Calculate power injections from voltage solution.
 * P_i = V_i * sum(V_j * (G_ij * cos(θ_i - θ_j) + B_ij * sin(θ_i - θ_j)))
 * Q_i = V_i * sum(V_j * (G_ij * sin(θ_i - θ_j) - B_ij * cos(θ_i - θ_j)))
 */
export function calculatePowerInjections(
  V: number[],
  theta: number[],
  G: number[][],
  B: number[][]
): { P: number[]; Q: number[] } {
  const n = V.length;
  const P = Array(n).fill(0);
  const Q = Array(n).fill(0);

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const thetaDiff = theta[i] - theta[j];
      const cosTheta = Math.cos(thetaDiff);
      const sinTheta = Math.sin(thetaDiff);

      P[i] += V[i] * V[j] * (G[i][j] * cosTheta + B[i][j] * sinTheta);
      Q[i] += V[i] * V[j] * (G[i][j] * sinTheta - B[i][j] * cosTheta);
    }
  }

  return { P, Q };
}

/**
 * Calculate power flow on a branch from voltage solution.
 */
export function calculateBranchFlow(
  branch: Branch,
  Vi: number,
  Vj: number,
  thetaI: number,
  thetaJ: number,
  baseMVA: number
): { pFrom: number; qFrom: number; pTo: number; qTo: number; loading: number } {
  // Series impedance
  const r = branch.r;
  const x = branch.x;
  const zSq = r * r + x * x;

  // Series admittance
  const g = r / zSq;
  const b_series = -x / zSq;

  // Shunt susceptance
  const b_shunt = branch.b / 2;

  // Tap ratio
  const tap = branch.tapRatio || 1.0;
  const tapSq = tap * tap;

  // Angle difference
  const thetaDiff = thetaI - thetaJ;
  const cosTheta = Math.cos(thetaDiff);
  const sinTheta = Math.sin(thetaDiff);

  // Power at from-end (in per-unit)
  const pFrom =
    (Vi * Vi * g) / tapSq -
    (Vi * Vj * (g * cosTheta + b_series * sinTheta)) / tap;

  const qFrom =
    -(Vi * Vi * (b_series + b_shunt)) / tapSq -
    (Vi * Vj * (g * sinTheta - b_series * cosTheta)) / tap;

  // Power at to-end (in per-unit)
  const pTo =
    Vj * Vj * g - (Vi * Vj * (g * cosTheta - b_series * sinTheta)) / tap;

  const qTo =
    -Vj * Vj * (b_series + b_shunt) +
    (Vi * Vj * (g * sinTheta + b_series * cosTheta)) / tap;

  // Convert to MW/MVAr
  const pFromMW = pFrom * baseMVA;
  const qFromMVAr = qFrom * baseMVA;
  const pToMW = pTo * baseMVA;
  const qToMVAr = qTo * baseMVA;

  // Calculate loading
  const sFrom = Math.sqrt(pFromMW * pFromMW + qFromMVAr * qFromMVAr);
  const loading = (sFrom / branch.rateA) * 100;

  return {
    pFrom: pFromMW,
    qFrom: qFromMVAr,
    pTo: pToMW,
    qTo: qToMVAr,
    loading,
  };
}
