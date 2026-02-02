import { create } from 'zustand';
import type { SolverResult, SolverOptions, IterationInfo } from '../solver/types';
import { DEFAULT_SOLVER_OPTIONS } from '../solver/types';

type SolverStatus = 'idle' | 'running' | 'converged' | 'diverged' | 'error';

interface SimulationState {
  // Solver state
  status: SolverStatus;
  result: SolverResult | null;
  error: string | null;

  // Options
  options: SolverOptions;

  // Real-time iteration tracking
  currentIteration: number;
  iterationHistory: IterationInfo[];

  // Display options
  showPerUnit: boolean;
  showFlowAnimation: boolean;

  // Actions
  setStatus: (status: SolverStatus) => void;
  setResult: (result: SolverResult | null) => void;
  setError: (error: string | null) => void;
  setOptions: (options: Partial<SolverOptions>) => void;
  addIterationInfo: (info: IterationInfo) => void;
  clearIterationHistory: () => void;
  togglePerUnit: () => void;
  toggleFlowAnimation: () => void;
  reset: () => void;
}

export const useSimulationStore = create<SimulationState>((set) => ({
  status: 'idle',
  result: null,
  error: null,
  options: DEFAULT_SOLVER_OPTIONS,
  currentIteration: 0,
  iterationHistory: [],
  showPerUnit: true,
  showFlowAnimation: true,

  setStatus: (status) => set({ status }),

  setResult: (result) => set({
    result,
    status: result?.converged ? 'converged' : 'diverged',
    currentIteration: result?.iterations ?? 0,
  }),

  setError: (error) => set({ error, status: 'error' }),

  setOptions: (options) => set((state) => ({
    options: { ...state.options, ...options },
  })),

  addIterationInfo: (info) => set((state) => ({
    iterationHistory: [...state.iterationHistory, info],
    currentIteration: info.iteration,
  })),

  clearIterationHistory: () => set({ iterationHistory: [], currentIteration: 0 }),

  togglePerUnit: () => set((state) => ({ showPerUnit: !state.showPerUnit })),

  toggleFlowAnimation: () => set((state) => ({ showFlowAnimation: !state.showFlowAnimation })),

  reset: () => set({
    status: 'idle',
    result: null,
    error: null,
    currentIteration: 0,
    iterationHistory: [],
  }),
}));
