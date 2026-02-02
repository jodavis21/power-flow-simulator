import { memo, useMemo } from 'react';
import { getBezierPath, EdgeLabelRenderer, type EdgeProps } from '@xyflow/react';
import type { Branch } from '../../solver/types';
import { useSimulationStore } from '../../stores/simulationStore';
import { getLoadingColor, getFlowStrokeWidth } from '../../utils/colorScales';

interface TransmissionLineData {
  branch: Branch;
}

function TransmissionLineComponent({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  selected,
}: EdgeProps & { data: TransmissionLineData }) {
  const { branch } = data;
  const { result, showFlowAnimation } = useSimulationStore();

  // Get solved values if available
  const solvedFlow = result?.lineFlows.get(id);
  const pFrom = solvedFlow?.pFrom ?? branch.pFrom;
  const loading = solvedFlow?.loading ?? branch.loading;

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const strokeColor = useMemo(() => {
    if (!branch.inService) return '#9ca3af'; // Gray for out of service
    if (!result) return '#64748b'; // Default gray-blue
    return getLoadingColor(loading);
  }, [branch.inService, result, loading]);

  const strokeWidth = useMemo(() => {
    if (!result) return 2;
    return getFlowStrokeWidth(Math.abs(pFrom), 100);
  }, [result, pFrom]);

  // Animation speed based on power magnitude (faster for higher flow)
  const animationDuration = useMemo(() => {
    const magnitude = Math.abs(pFrom);
    return Math.max(0.5, 3 - magnitude / 50); // 0.5s to 3s
  }, [pFrom]);

  // Determine flow direction for animation
  const flowDirection = pFrom >= 0 ? '0;1' : '1;0';

  return (
    <>
      {/* Main line path */}
      <path
        id={id}
        className="react-flow__edge-path"
        d={edgePath}
        strokeWidth={strokeWidth}
        stroke={strokeColor}
        fill="none"
        strokeDasharray={branch.inService ? undefined : '8,4'}
        style={{
          filter: selected ? 'drop-shadow(0 0 4px rgba(59, 130, 246, 0.5))' : undefined,
        }}
      />

      {/* Animated flow particles */}
      {branch.inService && showFlowAnimation && result && Math.abs(pFrom) > 0.1 && (
        <>
          <circle r="4" fill="white" stroke={strokeColor} strokeWidth="2">
            <animateMotion
              dur={`${animationDuration}s`}
              repeatCount="indefinite"
              path={edgePath}
              keyPoints={flowDirection}
              keyTimes="0;1"
              calcMode="linear"
            />
          </circle>
          <circle r="4" fill="white" stroke={strokeColor} strokeWidth="2">
            <animateMotion
              dur={`${animationDuration}s`}
              repeatCount="indefinite"
              path={edgePath}
              keyPoints={flowDirection}
              keyTimes="0;1"
              calcMode="linear"
              begin={`${animationDuration / 2}s`}
            />
          </circle>
        </>
      )}

      {/* Edge label with flow values */}
      <EdgeLabelRenderer>
        <div
          className={`
            absolute bg-white px-2 py-1 rounded-md shadow-sm text-xs
            border pointer-events-auto cursor-pointer
            transition-all duration-200
            ${selected ? 'border-blue-500 ring-2 ring-blue-200' : 'border-gray-200'}
            ${!branch.inService ? 'opacity-50' : ''}
          `}
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
          }}
        >
          {result ? (
            <>
              <div className="font-mono font-semibold" style={{ color: strokeColor }}>
                {Math.abs(pFrom).toFixed(1)} MW
                <span className="text-gray-400 ml-1">
                  {pFrom >= 0 ? '→' : '←'}
                </span>
              </div>
              <div className="text-gray-500">
                {loading.toFixed(0)}% loaded
              </div>
            </>
          ) : (
            <div className="text-gray-500">
              R={branch.r.toFixed(3)}, X={branch.x.toFixed(3)}
            </div>
          )}
          {!branch.inService && (
            <div className="text-red-500 font-semibold">OPEN</div>
          )}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}

export const TransmissionLine = memo(TransmissionLineComponent);

// Edge types registry
export const edgeTypes = {
  transmissionLine: TransmissionLine,
};
