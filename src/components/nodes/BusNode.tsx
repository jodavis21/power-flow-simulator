import { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { Bus } from '../../solver/types';
import { useSimulationStore } from '../../stores/simulationStore';
import { getVoltageBgColor, getVoltageColor, getBusTypeColor } from '../../utils/colorScales';
import { formatVoltage, formatAngle } from '../../utils/formatters';

interface BusNodeData {
  bus: Bus;
}

function BaseBusNode({ data, selected }: NodeProps & { data: BusNodeData }) {
  const { bus } = data;
  const { showPerUnit, result } = useSimulationStore();

  // Get solved values if available
  const solvedV = result?.voltages.get(bus.id);
  const vMag = solvedV?.magnitude ?? bus.vMagnitude;
  const vAng = solvedV?.angle ?? bus.vAngle;

  const typeColors = getBusTypeColor(bus.type);
  const voltageBg = getVoltageBgColor(vMag);
  const voltageColor = getVoltageColor(vMag);

  const netP = bus.pGen - bus.pLoad;
  const netQ = bus.qGen - bus.qLoad;

  return (
    <div
      className={`
        relative rounded-lg border-2 min-w-[140px] shadow-sm
        transition-all duration-200
        ${selected ? 'ring-2 ring-blue-500 ring-offset-2' : ''}
      `}
      style={{
        backgroundColor: result ? voltageBg : typeColors.bg,
        borderColor: selected ? '#3b82f6' : typeColors.border,
      }}
    >
      {/* Connection handles */}
      <Handle
        type="source"
        position={Position.Top}
        id="top"
        className="!w-3 !h-3 !bg-gray-400 !border-2 !border-white"
      />
      <Handle
        type="source"
        position={Position.Right}
        id="right"
        className="!w-3 !h-3 !bg-gray-400 !border-2 !border-white"
      />
      <Handle
        type="target"
        position={Position.Bottom}
        id="bottom"
        className="!w-3 !h-3 !bg-gray-400 !border-2 !border-white"
      />
      <Handle
        type="target"
        position={Position.Left}
        id="left"
        className="!w-3 !h-3 !bg-gray-400 !border-2 !border-white"
      />

      {/* Header */}
      <div
        className="px-3 py-1.5 border-b flex items-center justify-between"
        style={{ borderColor: typeColors.border }}
      >
        <span className="font-semibold text-sm" style={{ color: typeColors.text }}>
          {bus.name}
        </span>
        <span
          className="text-xs font-medium px-1.5 py-0.5 rounded"
          style={{ backgroundColor: typeColors.border, color: 'white' }}
        >
          {typeColors.label}
        </span>
      </div>

      {/* Voltage display */}
      <div className="px-3 py-2">
        <div className="flex items-baseline justify-between">
          <span className="text-xs text-gray-500">|V|</span>
          <span
            className="font-mono text-sm font-semibold"
            style={{ color: voltageColor }}
          >
            {formatVoltage(vMag, bus.baseKV, showPerUnit)}
          </span>
        </div>
        <div className="flex items-baseline justify-between mt-1">
          <span className="text-xs text-gray-500">θ</span>
          <span className="font-mono text-sm text-gray-700">
            {formatAngle(vAng)}
          </span>
        </div>
      </div>

      {/* Power injection */}
      <div className="px-3 py-2 border-t text-xs" style={{ borderColor: typeColors.border }}>
        <div className="flex justify-between text-gray-600">
          <span>P:</span>
          <span className={`font-mono ${netP >= 0 ? 'text-green-600' : 'text-blue-600'}`}>
            {netP >= 0 ? '+' : ''}{netP.toFixed(1)} MW
          </span>
        </div>
        <div className="flex justify-between text-gray-600">
          <span>Q:</span>
          <span className={`font-mono ${netQ >= 0 ? 'text-green-600' : 'text-blue-600'}`}>
            {netQ >= 0 ? '+' : ''}{netQ.toFixed(1)} MVAr
          </span>
        </div>
      </div>

      {/* Bus type icon */}
      <div className="absolute -top-2 -left-2 w-6 h-6 rounded-full bg-white border-2 flex items-center justify-center text-sm"
        style={{ borderColor: typeColors.border }}>
        {bus.type === 'slack' ? '⚡' : bus.type === 'pv' ? '🔋' : '💡'}
      </div>
    </div>
  );
}

// Memoized versions for each bus type
export const SlackBusNode = memo(BaseBusNode);
export const PVBusNode = memo(BaseBusNode);
export const PQBusNode = memo(BaseBusNode);

// Node types registry
export const nodeTypes = {
  slackBus: SlackBusNode,
  pvBus: PVBusNode,
  pqBus: PQBusNode,
};
