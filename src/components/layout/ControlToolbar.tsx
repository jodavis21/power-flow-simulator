import { useGridStore } from '../../stores/gridStore';
import { useSimulationStore } from '../../stores/simulationStore';
import { formatIterations, formatSolveTime, getStatusColorClass } from '../../utils/formatters';

interface ControlToolbarProps {
  onRunPowerFlow: () => void;
  onLoadExample: (example: 'simple3bus' | 'ieee14bus') => void;
}

export function ControlToolbar({ onRunPowerFlow, onLoadExample }: ControlToolbarProps) {
  const { buses, branches, clearGrid } = useGridStore();
  const { status, result, options, setOptions, togglePerUnit, toggleFlowAnimation, showPerUnit, showFlowAnimation, reset } = useSimulationStore();

  const busCount = buses.size;
  const branchCount = branches.size;
  const isRunning = status === 'running';

  const handleClear = () => {
    clearGrid();
    reset();
  };

  return (
    <div className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-4 shadow-sm">
      {/* Left: Title and stats */}
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2">
          <span className="text-xl">⚡</span>
          <h1 className="font-bold text-lg text-gray-800">Power Flow Simulator</h1>
        </div>

        <div className="flex items-center gap-4 text-sm text-gray-600">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
            {busCount} buses
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 bg-green-500 rounded-full"></span>
            {branchCount} lines
          </span>
        </div>
      </div>

      {/* Center: Controls */}
      <div className="flex items-center gap-3">
        <button
          onClick={onRunPowerFlow}
          disabled={isRunning || busCount === 0}
          className={`
            px-4 py-2 rounded-lg font-semibold text-sm transition-all
            ${isRunning || busCount === 0
              ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
              : 'bg-blue-600 text-white hover:bg-blue-700 active:scale-95'}
          `}
        >
          {isRunning ? (
            <span className="flex items-center gap-2">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Solving...
            </span>
          ) : (
            '▶ Run Power Flow'
          )}
        </button>

        <select
          value={options.algorithm}
          onChange={(e) => setOptions({ algorithm: e.target.value as 'newton-raphson' | 'gauss-seidel' })}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
        >
          <option value="newton-raphson">Newton-Raphson</option>
          <option value="gauss-seidel">Gauss-Seidel</option>
        </select>

        <div className="h-6 w-px bg-gray-300" />

        <button
          onClick={() => onLoadExample('simple3bus')}
          className="px-3 py-2 text-sm text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
        >
          Load 3-Bus
        </button>

        <button
          onClick={() => onLoadExample('ieee14bus')}
          className="px-3 py-2 text-sm text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
        >
          Load IEEE-14
        </button>

        <div className="h-6 w-px bg-gray-300" />

        <button
          onClick={handleClear}
          className="px-3 py-2 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
        >
          Clear All
        </button>
      </div>

      {/* Right: Status and toggles */}
      <div className="flex items-center gap-4">
        {result && (
          <div className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColorClass(status)}`}>
            {status === 'converged' ? (
              `✓ ${formatIterations(result.iterations)} (${formatSolveTime(result.solveTimeMs)})`
            ) : status === 'diverged' ? (
              '✗ Did not converge'
            ) : null}
          </div>
        )}

        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={showPerUnit}
            onChange={togglePerUnit}
            className="w-4 h-4 rounded border-gray-300"
          />
          <span className="text-gray-600">Per-Unit</span>
        </label>

        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={showFlowAnimation}
            onChange={toggleFlowAnimation}
            className="w-4 h-4 rounded border-gray-300"
          />
          <span className="text-gray-600">Animate</span>
        </label>
      </div>
    </div>
  );
}
