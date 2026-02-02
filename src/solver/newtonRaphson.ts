import { lusolve, matrix, type Matrix } from 'mathjs';
import type { Bus, Branch, SolverResult, SolverOptions, IterationInfo } from './types';
import { DEFAULT_SOLVER_OPTIONS } from './types';
import { buildAdmittanceMatrix, calculatePowerInjections, calculateBranchFlow } from './admittanceMatrix';

/**
 * Newton-Raphson Power Flow Solver
 *
 * Algorithm:
 * 1. Initialize voltages (flat start: V=1.0, θ=0)
 * 2. Build Y-bus matrix
 * 3. Loop until convergence:
 *    a. Calculate power mismatches ΔP, ΔQ
 *    b. Check convergence: max(|ΔP|, |ΔQ|) < tolerance
 *    c. Build Jacobian matrix J
 *    d. Solve: [Δθ, Δ|V|]^T = J^(-1) * [ΔP, ΔQ]^T
 *    e. Update: θ += Δθ, |V| += Δ|V|
 */
export function solvePowerFlow(
  buses: Bus[],
  branches: Branch[],
  options: Partial<SolverOptions> = {}
): SolverResult {
  const opts = { ...DEFAULT_SOLVER_OPTIONS, ...options };
  const startTime = performance.now();
  const iterationHistory: IterationInfo[] = [];

  const baseMVA = 100; // System base MVA

  // Create index mappings
  const busIndexMap = new Map<string, number>();
  const indexBusMap = new Map<number, string>();
  buses.forEach((bus, index) => {
    busIndexMap.set(bus.id, index);
    indexBusMap.set(index, bus.id);
  });

  // Classify buses
  const slackIndices: number[] = [];
  const pvIndices: number[] = [];
  const pqIndices: number[] = [];

  buses.forEach((bus, index) => {
    switch (bus.type) {
      case 'slack':
        slackIndices.push(index);
        break;
      case 'pv':
        pvIndices.push(index);
        break;
      case 'pq':
        pqIndices.push(index);
        break;
    }
  });

  // Build Y-bus matrix
  const { G, B } = buildAdmittanceMatrix(buses, branches);

  // Initialize voltage magnitudes and angles
  const V = buses.map((bus) => bus.type === 'pq' ? 1.0 : bus.vSetpoint);
  const theta = buses.map(() => 0);

  // Set slack bus values
  for (const slackIdx of slackIndices) {
    V[slackIdx] = buses[slackIdx].vSetpoint;
    theta[slackIdx] = 0;
  }

  // Get specified power injections (in per-unit)
  const Pspec = buses.map((bus) => (bus.pGen - bus.pLoad) / baseMVA);
  const Qspec = buses.map((bus) => (bus.qGen - bus.qLoad) / baseMVA);

  // Non-slack bus indices for iteration
  const pvpqIndices = [...pvIndices, ...pqIndices];

  // Main iteration loop
  let converged = false;
  let iteration = 0;
  let maxMismatch = 0;

  while (iteration < opts.maxIterations) {
    iteration++;

    // Calculate power injections
    const { P, Q } = calculatePowerInjections(V, theta, G, B);

    // Calculate mismatches
    const deltaP = pvpqIndices.map((i) => Pspec[i] - P[i]);
    const deltaQ = pqIndices.map((i) => Qspec[i] - Q[i]);

    // Check convergence
    const maxDeltaP = Math.max(...deltaP.map(Math.abs), 0);
    const maxDeltaQ = Math.max(...deltaQ.map(Math.abs), 0);
    maxMismatch = Math.max(maxDeltaP, maxDeltaQ);

    const info: IterationInfo = {
      iteration,
      maxPMismatch: maxDeltaP * baseMVA,
      maxQMismatch: maxDeltaQ * baseMVA,
      converged: maxMismatch < opts.tolerance,
    };
    iterationHistory.push(info);

    if (maxMismatch < opts.tolerance) {
      converged = true;
      break;
    }

    // Build Jacobian matrix
    const J = buildJacobian(V, theta, G, B, pvpqIndices, pqIndices, pvIndices);

    // Form mismatch vector [ΔP; ΔQ]
    const mismatch = [...deltaP, ...deltaQ];

    // Solve J * dx = mismatch
    try {
      const dx = solveLinearSystem(J, mismatch);

      // Update voltage angles (for PV and PQ buses)
      pvpqIndices.forEach((i, idx) => {
        theta[i] += dx[idx];
      });

      // Update voltage magnitudes (for PQ buses only)
      const nPvPq = pvpqIndices.length;
      pqIndices.forEach((i, idx) => {
        V[i] += dx[nPvPq + idx];
      });

      // Keep PV bus voltage magnitudes at setpoint
      for (const pvIdx of pvIndices) {
        V[pvIdx] = buses[pvIdx].vSetpoint;
      }
    } catch (err) {
      console.error('Linear solve failed:', err);
      break;
    }
  }

  const endTime = performance.now();

  // Calculate final power injections
  const { P: Pfinal, Q: Qfinal } = calculatePowerInjections(V, theta, G, B);

  // Build voltage results
  const voltages = new Map<string, { magnitude: number; angle: number }>();
  buses.forEach((bus, i) => {
    voltages.set(bus.id, { magnitude: V[i], angle: theta[i] });
  });

  // Calculate line flows
  const lineFlows = new Map<
    string,
    { pFrom: number; qFrom: number; pTo: number; qTo: number; loading: number }
  >();

  for (const branch of branches) {
    const iIdx = busIndexMap.get(branch.fromBus);
    const jIdx = busIndexMap.get(branch.toBus);

    if (iIdx === undefined || jIdx === undefined) continue;

    const flow = calculateBranchFlow(
      branch,
      V[iIdx],
      V[jIdx],
      theta[iIdx],
      theta[jIdx],
      baseMVA
    );

    lineFlows.set(branch.id, flow);
  }

  // Calculate system totals
  let totalGenP = 0;
  let totalGenQ = 0;
  let totalLoadP = 0;
  let totalLoadQ = 0;

  buses.forEach((bus, i) => {
    // For slack bus, calculate generation from power balance
    if (bus.type === 'slack') {
      totalGenP += Pfinal[i] * baseMVA + bus.pLoad;
      totalGenQ += Qfinal[i] * baseMVA + bus.qLoad;
    } else {
      totalGenP += bus.pGen;
      totalGenQ += bus.qGen;
    }
    totalLoadP += bus.pLoad;
    totalLoadQ += bus.qLoad;
  });

  // Calculate losses
  let totalLossP = 0;
  let totalLossQ = 0;

  for (const flow of lineFlows.values()) {
    totalLossP += flow.pFrom + flow.pTo;
    totalLossQ += flow.qFrom + flow.qTo;
  }

  return {
    converged,
    iterations: iteration,
    maxMismatch: maxMismatch * baseMVA,
    solveTimeMs: endTime - startTime,
    iterationHistory,
    voltages,
    lineFlows,
    totalGeneration: { p: totalGenP, q: totalGenQ },
    totalLoad: { p: totalLoadP, q: totalLoadQ },
    totalLosses: { p: totalLossP, q: totalLossQ },
  };
}

/**
 * Build the Jacobian matrix for Newton-Raphson.
 *
 * J = | J11  J12 |   =   | dP/dθ   dP/d|V| |
 *     | J21  J22 |       | dQ/dθ   dQ/d|V| |
 */
function buildJacobian(
  V: number[],
  theta: number[],
  G: number[][],
  B: number[][],
  pvpqIndices: number[],
  pqIndices: number[],
  _pvIndices: number[]
): number[][] {
  const n = V.length;
  const nPvPq = pvpqIndices.length;
  const nPq = pqIndices.length;

  // Total Jacobian size
  const size = nPvPq + nPq;
  const J: number[][] = Array(size)
    .fill(null)
    .map(() => Array(size).fill(0));

  // Build index lookup for faster access
  const pvpqIdxMap = new Map<number, number>();
  pvpqIndices.forEach((busIdx, jIdx) => {
    pvpqIdxMap.set(busIdx, jIdx);
  });

  const pqIdxMap = new Map<number, number>();
  pqIndices.forEach((busIdx, jIdx) => {
    pqIdxMap.set(busIdx, jIdx);
  });

  // J11 = dP/dθ
  for (let ii = 0; ii < nPvPq; ii++) {
    const i = pvpqIndices[ii];

    for (let jj = 0; jj < nPvPq; jj++) {
      const j = pvpqIndices[jj];

      if (i === j) {
        // Diagonal element
        let sum = 0;
        for (let k = 0; k < n; k++) {
          if (k !== i) {
            const thetaDiff = theta[i] - theta[k];
            sum += V[k] * (G[i][k] * Math.sin(thetaDiff) - B[i][k] * Math.cos(thetaDiff));
          }
        }
        J[ii][jj] = -V[i] * sum;
      } else {
        // Off-diagonal element
        const thetaDiff = theta[i] - theta[j];
        J[ii][jj] =
          V[i] * V[j] * (G[i][j] * Math.sin(thetaDiff) - B[i][j] * Math.cos(thetaDiff));
      }
    }
  }

  // J12 = dP/d|V| (only for PQ buses)
  for (let ii = 0; ii < nPvPq; ii++) {
    const i = pvpqIndices[ii];

    for (let jj = 0; jj < nPq; jj++) {
      const j = pqIndices[jj];

      if (i === j) {
        // Diagonal element
        let sum = 0;
        for (let k = 0; k < n; k++) {
          const thetaDiff = theta[i] - theta[k];
          sum += V[k] * (G[i][k] * Math.cos(thetaDiff) + B[i][k] * Math.sin(thetaDiff));
        }
        J[ii][nPvPq + jj] = V[i] * G[i][i] + sum;
      } else {
        // Off-diagonal element
        const thetaDiff = theta[i] - theta[j];
        J[ii][nPvPq + jj] =
          V[i] * (G[i][j] * Math.cos(thetaDiff) + B[i][j] * Math.sin(thetaDiff));
      }
    }
  }

  // J21 = dQ/dθ (only for PQ buses)
  for (let ii = 0; ii < nPq; ii++) {
    const i = pqIndices[ii];

    for (let jj = 0; jj < nPvPq; jj++) {
      const j = pvpqIndices[jj];

      if (i === j) {
        // Diagonal element
        let sum = 0;
        for (let k = 0; k < n; k++) {
          if (k !== i) {
            const thetaDiff = theta[i] - theta[k];
            sum += V[k] * (G[i][k] * Math.cos(thetaDiff) + B[i][k] * Math.sin(thetaDiff));
          }
        }
        J[nPvPq + ii][jj] = V[i] * sum;
      } else {
        // Off-diagonal element
        const thetaDiff = theta[i] - theta[j];
        J[nPvPq + ii][jj] =
          -V[i] * V[j] * (G[i][j] * Math.cos(thetaDiff) + B[i][j] * Math.sin(thetaDiff));
      }
    }
  }

  // J22 = dQ/d|V| (only for PQ buses)
  for (let ii = 0; ii < nPq; ii++) {
    const i = pqIndices[ii];

    for (let jj = 0; jj < nPq; jj++) {
      const j = pqIndices[jj];

      if (i === j) {
        // Diagonal element
        let sum = 0;
        for (let k = 0; k < n; k++) {
          const thetaDiff = theta[i] - theta[k];
          sum += V[k] * (G[i][k] * Math.sin(thetaDiff) - B[i][k] * Math.cos(thetaDiff));
        }
        J[nPvPq + ii][nPvPq + jj] = -V[i] * B[i][i] + sum;
      } else {
        // Off-diagonal element
        const thetaDiff = theta[i] - theta[j];
        J[nPvPq + ii][nPvPq + jj] =
          V[i] * (G[i][j] * Math.sin(thetaDiff) - B[i][j] * Math.cos(thetaDiff));
      }
    }
  }

  return J;
}

/**
 * Solve linear system Ax = b using LU decomposition.
 */
function solveLinearSystem(A: number[][], b: number[]): number[] {
  try {
    // Use mathjs lusolve
    const matA = matrix(A);
    const matB = matrix(b.map((v) => [v]));
    const solution = lusolve(matA, matB) as Matrix;

    // Extract solution vector
    const result: number[] = [];
    const arr = solution.toArray() as number[][];
    for (let i = 0; i < arr.length; i++) {
      result.push(arr[i][0]);
    }
    return result;
  } catch (err) {
    throw new Error(`Failed to solve linear system: ${err}`);
  }
}
