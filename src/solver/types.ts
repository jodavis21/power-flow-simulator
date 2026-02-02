// Power system types for the power flow simulator

export type BusType = 'slack' | 'pv' | 'pq';

export interface Bus {
  id: string;
  name: string;
  type: BusType;
  baseKV: number;

  // Specified values (input)
  pGen: number;      // MW - Active power generation
  qGen: number;      // MVAr - Reactive power generation
  pLoad: number;     // MW - Active power load
  qLoad: number;     // MVAr - Reactive power load
  vSetpoint: number; // p.u. - Voltage setpoint (for slack and PV buses)
  qMin: number;      // MVAr - Minimum reactive power (for PV buses)
  qMax: number;      // MVAr - Maximum reactive power (for PV buses)

  // Solved values (output)
  vMagnitude: number; // p.u. - Voltage magnitude
  vAngle: number;     // radians - Voltage angle
}

export interface Branch {
  id: string;
  name: string;
  fromBus: string;
  toBus: string;

  // Line parameters (per-unit on system base)
  r: number;         // p.u. - Resistance
  x: number;         // p.u. - Reactance
  b: number;         // p.u. - Total line charging susceptance
  tapRatio: number;  // Transformer tap ratio (1.0 for lines)

  // Limits
  rateA: number;     // MVA - Thermal limit (normal rating)

  // Status
  inService: boolean;

  // Solved values (output)
  pFrom: number;     // MW - Active power at from-end
  qFrom: number;     // MVAr - Reactive power at from-end
  pTo: number;       // MW - Active power at to-end
  qTo: number;       // MVAr - Reactive power at to-end
  loading: number;   // % - Loading as percentage of thermal limit
}

export interface PowerGrid {
  name: string;
  baseMVA: number;
  buses: Map<string, Bus>;
  branches: Map<string, Branch>;
}

export interface SolverResult {
  converged: boolean;
  iterations: number;
  maxMismatch: number;
  solveTimeMs: number;
  iterationHistory: IterationInfo[];

  // Updated bus voltages
  voltages: Map<string, { magnitude: number; angle: number }>;

  // Line flows
  lineFlows: Map<string, {
    pFrom: number;
    qFrom: number;
    pTo: number;
    qTo: number;
    loading: number;
  }>;

  // System totals
  totalGeneration: { p: number; q: number };
  totalLoad: { p: number; q: number };
  totalLosses: { p: number; q: number };
}

export interface IterationInfo {
  iteration: number;
  maxPMismatch: number;
  maxQMismatch: number;
  converged: boolean;
}

export interface SolverOptions {
  maxIterations: number;
  tolerance: number;
  algorithm: 'newton-raphson' | 'gauss-seidel';
  enforceQLimits: boolean;
}

export const DEFAULT_SOLVER_OPTIONS: SolverOptions = {
  maxIterations: 50,
  tolerance: 1e-6,
  algorithm: 'newton-raphson',
  enforceQLimits: true,
};

// Factory functions for creating default objects
export function createBus(
  id: string,
  name: string,
  type: BusType,
  options?: Partial<Omit<Bus, 'id' | 'name' | 'type'>>
): Bus {
  return {
    id,
    name,
    type,
    baseKV: options?.baseKV ?? 138,
    pGen: options?.pGen ?? 0,
    qGen: options?.qGen ?? 0,
    pLoad: options?.pLoad ?? 0,
    qLoad: options?.qLoad ?? 0,
    vSetpoint: options?.vSetpoint ?? 1.0,
    qMin: options?.qMin ?? -9999,
    qMax: options?.qMax ?? 9999,
    vMagnitude: options?.vMagnitude ?? 1.0,
    vAngle: options?.vAngle ?? 0,
  };
}

export function createBranch(
  id: string,
  name: string,
  fromBus: string,
  toBus: string,
  options?: Partial<Omit<Branch, 'id' | 'name' | 'fromBus' | 'toBus'>>
): Branch {
  return {
    id,
    name,
    fromBus,
    toBus,
    r: options?.r ?? 0.01,
    x: options?.x ?? 0.1,
    b: options?.b ?? 0.02,
    tapRatio: options?.tapRatio ?? 1.0,
    rateA: options?.rateA ?? 100,
    inService: options?.inService ?? true,
    pFrom: 0,
    qFrom: 0,
    pTo: 0,
    qTo: 0,
    loading: 0,
  };
}
