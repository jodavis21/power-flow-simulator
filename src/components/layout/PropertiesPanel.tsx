import { useGridStore } from '../../stores/gridStore';
import { useSimulationStore } from '../../stores/simulationStore';
import type { Bus, Branch } from '../../solver/types';
import { formatPower, formatVoltage, formatAngle, formatPercent } from '../../utils/formatters';
import { getVoltageColor, getLoadingColor } from '../../utils/colorScales';

interface PropertiesPanelProps {
  onRunPowerFlow?: () => void;
}

export function PropertiesPanel({ onRunPowerFlow }: PropertiesPanelProps) {
  const { buses, branches, selectedNodeId, selectedEdgeId, updateBus, updateBranch, tripBranch, restoreBranch } = useGridStore();
  const { result, showPerUnit } = useSimulationStore();

  const selectedBus = selectedNodeId ? buses.get(selectedNodeId) : null;
  const selectedBranch = selectedEdgeId ? branches.get(selectedEdgeId) : null;

  const handleTrip = (id: string) => {
    tripBranch(id);
    // Auto-solve after tripping
    if (onRunPowerFlow) {
      setTimeout(onRunPowerFlow, 50);
    }
  };

  const handleRestore = (id: string) => {
    restoreBranch(id);
    // Auto-solve after restoring
    if (onRunPowerFlow) {
      setTimeout(onRunPowerFlow, 50);
    }
  };

  return (
    <div className="w-72 bg-gray-50 border-l border-gray-200 flex flex-col h-full">
      <div className="p-4 border-b border-gray-200">
        <h2 className="font-bold text-gray-800 text-lg">Properties</h2>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {selectedBus ? (
          <BusProperties
            bus={selectedBus}
            showPerUnit={showPerUnit}
            onUpdate={(updates) => updateBus(selectedBus.id, updates)}
          />
        ) : selectedBranch ? (
          <BranchProperties
            branch={selectedBranch}
            onUpdate={(updates) => updateBranch(selectedBranch.id, updates)}
            onTrip={() => handleTrip(selectedBranch.id)}
            onRestore={() => handleRestore(selectedBranch.id)}
          />
        ) : (
          <NoSelection />
        )}

        {result && <SystemSummary result={result} showPerUnit={showPerUnit} />}
      </div>
    </div>
  );
}

function NoSelection() {
  return (
    <div className="p-4 text-center text-gray-500">
      <p className="text-sm">Select a bus or line to view properties</p>
    </div>
  );
}

interface BusPropertiesProps {
  bus: Bus;
  showPerUnit: boolean;
  onUpdate: (updates: Partial<Bus>) => void;
}

function BusProperties({ bus, showPerUnit, onUpdate }: BusPropertiesProps) {
  const voltageColor = getVoltageColor(bus.vMagnitude);

  return (
    <div className="p-4 space-y-4">
      <div>
        <h3 className="font-semibold text-gray-800 flex items-center gap-2">
          <span
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: voltageColor }}
          />
          {bus.name}
        </h3>
        <p className="text-xs text-gray-500 uppercase">{bus.type} Bus</p>
      </div>

      {/* Name */}
      <div>
        <label className="text-xs text-gray-500 block mb-1">Name</label>
        <input
          type="text"
          value={bus.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
        />
      </div>

      {/* Voltage Results */}
      <div className="bg-white p-3 rounded border border-gray-200">
        <h4 className="text-xs font-semibold text-gray-500 mb-2">VOLTAGE</h4>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <span className="text-gray-500">|V|:</span>
            <span className="ml-1 font-mono" style={{ color: voltageColor }}>
              {formatVoltage(bus.vMagnitude, bus.baseKV, showPerUnit)}
            </span>
          </div>
          <div>
            <span className="text-gray-500">θ:</span>
            <span className="ml-1 font-mono">{formatAngle(bus.vAngle)}</span>
          </div>
        </div>
      </div>

      {/* Setpoint (for Slack/PV) */}
      {(bus.type === 'slack' || bus.type === 'pv') && (
        <div>
          <label className="text-xs text-gray-500 block mb-1">
            Voltage Setpoint (p.u.)
          </label>
          <input
            type="number"
            step="0.01"
            min="0.8"
            max="1.2"
            value={bus.vSetpoint}
            onChange={(e) => onUpdate({ vSetpoint: parseFloat(e.target.value) || 1.0 })}
            className="w-full px-2 py-1 border border-gray-300 rounded text-sm font-mono"
          />
        </div>
      )}

      {/* Generation */}
      {(bus.type === 'slack' || bus.type === 'pv') && (
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-gray-500">GENERATION</h4>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-gray-500">P (MW)</label>
              <input
                type="number"
                step="10"
                value={bus.pGen}
                onChange={(e) => onUpdate({ pGen: parseFloat(e.target.value) || 0 })}
                className="w-full px-2 py-1 border border-gray-300 rounded text-sm font-mono"
                disabled={bus.type === 'slack'}
              />
            </div>
            <div>
              <label className="text-xs text-gray-500">Q (MVAr)</label>
              <input
                type="number"
                step="10"
                value={bus.qGen}
                className="w-full px-2 py-1 border border-gray-200 rounded text-sm font-mono bg-gray-50"
                disabled
              />
            </div>
          </div>
        </div>
      )}

      {/* Load */}
      <div className="space-y-2">
        <h4 className="text-xs font-semibold text-gray-500">LOAD</h4>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-xs text-gray-500">P (MW)</label>
            <input
              type="number"
              step="10"
              value={bus.pLoad}
              onChange={(e) => onUpdate({ pLoad: parseFloat(e.target.value) || 0 })}
              className="w-full px-2 py-1 border border-gray-300 rounded text-sm font-mono"
            />
          </div>
          <div>
            <label className="text-xs text-gray-500">Q (MVAr)</label>
            <input
              type="number"
              step="5"
              value={bus.qLoad}
              onChange={(e) => onUpdate({ qLoad: parseFloat(e.target.value) || 0 })}
              className="w-full px-2 py-1 border border-gray-300 rounded text-sm font-mono"
            />
          </div>
        </div>
      </div>

      {/* Q Limits (for PV) */}
      {bus.type === 'pv' && (
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-gray-500">Q LIMITS</h4>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-gray-500">Qmin (MVAr)</label>
              <input
                type="number"
                step="10"
                value={bus.qMin}
                onChange={(e) => onUpdate({ qMin: parseFloat(e.target.value) || -9999 })}
                className="w-full px-2 py-1 border border-gray-300 rounded text-sm font-mono"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500">Qmax (MVAr)</label>
              <input
                type="number"
                step="10"
                value={bus.qMax}
                onChange={(e) => onUpdate({ qMax: parseFloat(e.target.value) || 9999 })}
                className="w-full px-2 py-1 border border-gray-300 rounded text-sm font-mono"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface BranchPropertiesProps {
  branch: Branch;
  onUpdate: (updates: Partial<Branch>) => void;
  onTrip: () => void;
  onRestore: () => void;
}

function BranchProperties({ branch, onUpdate, onTrip, onRestore }: BranchPropertiesProps) {
  const loadingColor = getLoadingColor(branch.loading);

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-gray-800">{branch.name}</h3>
          <p className="text-xs text-gray-500">
            {branch.fromBus} → {branch.toBus}
          </p>
        </div>
        {branch.inService ? (
          <button
            onClick={onTrip}
            className="px-2 py-1 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200"
          >
            Trip Line
          </button>
        ) : (
          <button
            onClick={onRestore}
            className="px-2 py-1 text-xs bg-green-100 text-green-700 rounded hover:bg-green-200"
          >
            Restore
          </button>
        )}
      </div>

      {!branch.inService && (
        <div className="bg-red-50 border border-red-200 rounded p-2 text-sm text-red-700">
          ⚠️ Line is out of service
        </div>
      )}

      {/* Power Flow Results */}
      <div className="bg-white p-3 rounded border border-gray-200">
        <h4 className="text-xs font-semibold text-gray-500 mb-2">POWER FLOW</h4>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-500">From:</span>
            <span className="font-mono">
              {formatPower(branch.pFrom, 'MW')} + j{formatPower(branch.qFrom, 'MVAr')}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">To:</span>
            <span className="font-mono">
              {formatPower(branch.pTo, 'MW')} + j{formatPower(branch.qTo, 'MVAr')}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-500">Loading:</span>
            <span
              className="font-mono font-semibold"
              style={{ color: loadingColor }}
            >
              {formatPercent(branch.loading)}
            </span>
          </div>
        </div>
      </div>

      {/* Line Parameters */}
      <div className="space-y-2">
        <h4 className="text-xs font-semibold text-gray-500">IMPEDANCE (p.u.)</h4>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="text-xs text-gray-500">R</label>
            <input
              type="number"
              step="0.001"
              value={branch.r}
              onChange={(e) => onUpdate({ r: parseFloat(e.target.value) || 0 })}
              className="w-full px-2 py-1 border border-gray-300 rounded text-sm font-mono"
            />
          </div>
          <div>
            <label className="text-xs text-gray-500">X</label>
            <input
              type="number"
              step="0.01"
              value={branch.x}
              onChange={(e) => onUpdate({ x: parseFloat(e.target.value) || 0 })}
              className="w-full px-2 py-1 border border-gray-300 rounded text-sm font-mono"
            />
          </div>
          <div>
            <label className="text-xs text-gray-500">B</label>
            <input
              type="number"
              step="0.001"
              value={branch.b}
              onChange={(e) => onUpdate({ b: parseFloat(e.target.value) || 0 })}
              className="w-full px-2 py-1 border border-gray-300 rounded text-sm font-mono"
            />
          </div>
        </div>
      </div>

      {/* Thermal Limit */}
      <div>
        <label className="text-xs text-gray-500 block mb-1">Rating (MVA)</label>
        <input
          type="number"
          step="10"
          value={branch.rateA}
          onChange={(e) => onUpdate({ rateA: parseFloat(e.target.value) || 100 })}
          className="w-full px-2 py-1 border border-gray-300 rounded text-sm font-mono"
        />
      </div>
    </div>
  );
}

interface SystemSummaryProps {
  result: {
    totalGeneration: { p: number; q: number };
    totalLoad: { p: number; q: number };
    totalLosses: { p: number; q: number };
  };
  showPerUnit: boolean;
}

function SystemSummary({ result }: SystemSummaryProps) {
  return (
    <div className="p-4 border-t border-gray-200 bg-gray-100">
      <h3 className="font-semibold text-gray-700 text-sm mb-3">System Summary</h3>
      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-500">Generation:</span>
          <span className="font-mono text-green-600">
            {formatPower(result.totalGeneration.p, 'MW')}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Load:</span>
          <span className="font-mono text-blue-600">
            {formatPower(result.totalLoad.p, 'MW')}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Losses:</span>
          <span className="font-mono text-red-600">
            {formatPower(result.totalLosses.p, 'MW')}
            {' '}
            ({((result.totalLosses.p / result.totalGeneration.p) * 100).toFixed(1)}%)
          </span>
        </div>
      </div>
    </div>
  );
}
