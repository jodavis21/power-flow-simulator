import { useCallback, type DragEvent } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  useReactFlow,
} from '@xyflow/react';

import { AppShell } from './components/layout/AppShell';
import { nodeTypes } from './components/nodes/BusNode';
import { edgeTypes } from './components/edges/TransmissionLine';
import { useGridStore } from './stores/gridStore';
import { useSimulationStore } from './stores/simulationStore';
import { solvePowerFlow } from './solver/newtonRaphson';
import { loadSimple3Bus, loadIEEE14Bus } from './data/testCases';
import type { BusType } from './solver/types';

function FlowCanvas() {
  const reactFlowInstance = useReactFlow();
  const {
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    addBus,
    setSelection,
  } = useGridStore();

  // Handle drag-and-drop from palette
  const onDragOver = useCallback((event: DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: DragEvent) => {
      event.preventDefault();

      const type = event.dataTransfer.getData('application/reactflow') as BusType;
      if (!type) return;

      // Get the position in the flow canvas
      const position = reactFlowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      addBus(type, position);
    },
    [addBus, reactFlowInstance]
  );

  // Handle node/edge selection
  const onSelectionChange = useCallback(
    ({ nodes, edges }: { nodes: any[]; edges: any[] }) => {
      const selectedNode = nodes.find((n) => n.selected);
      const selectedEdge = edges.find((e) => e.selected);
      setSelection(selectedNode?.id ?? null, selectedEdge?.id ?? null);
    },
    [setSelection]
  );

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      onSelectionChange={onSelectionChange}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      onDragOver={onDragOver}
      onDrop={onDrop}
      fitView
      deleteKeyCode={['Backspace', 'Delete']}
      multiSelectionKeyCode={['Shift']}
      className="bg-gray-50"
    >
      <Background color="#94a3b8" gap={20} size={1} />
      <Controls className="bg-white shadow-lg rounded-lg" />
      <MiniMap
        className="bg-white shadow-lg rounded-lg"
        nodeColor={(node) => {
          switch (node.type) {
            case 'slackBus':
              return '#f59e0b';
            case 'pvBus':
              return '#22c55e';
            case 'pqBus':
              return '#3b82f6';
            default:
              return '#9ca3af';
          }
        }}
      />
    </ReactFlow>
  );
}

function FlowCanvasWrapper() {
  return (
    <ReactFlowProvider>
      <FlowCanvas />
    </ReactFlowProvider>
  );
}

function App() {
  const { buses, branches, updateBus, updateBranch } = useGridStore();
  const { setStatus, setResult, setError, clearIterationHistory, options } = useSimulationStore();

  const handleRunPowerFlow = useCallback(() => {
    if (buses.size === 0) return;

    setStatus('running');
    clearIterationHistory();
    setError(null);

    // Run solver in next frame to allow UI update
    requestAnimationFrame(() => {
      try {
        const result = solvePowerFlow(
          Array.from(buses.values()),
          Array.from(branches.values()).filter((b) => b.inService),
          options
        );

        // Update bus voltages
        for (const [busId, voltage] of result.voltages) {
          updateBus(busId, {
            vMagnitude: voltage.magnitude,
            vAngle: voltage.angle,
          });
        }

        // Update branch flows
        for (const [branchId, flow] of result.lineFlows) {
          updateBranch(branchId, {
            pFrom: flow.pFrom,
            qFrom: flow.qFrom,
            pTo: flow.pTo,
            qTo: flow.qTo,
            loading: flow.loading,
          });
        }

        setResult(result);
      } catch (err) {
        console.error('Solver error:', err);
        setError(err instanceof Error ? err.message : 'Unknown error');
        setStatus('error');
      }
    });
  }, [buses, branches, options, setStatus, setResult, setError, clearIterationHistory, updateBus, updateBranch]);

  const handleLoadExample = useCallback((example: 'simple3bus' | 'ieee14bus') => {
    if (example === 'simple3bus') {
      loadSimple3Bus();
    } else {
      loadIEEE14Bus();
    }
    // Reset simulation state
    useSimulationStore.getState().reset();
  }, []);

  return (
    <AppShell onRunPowerFlow={handleRunPowerFlow} onLoadExample={handleLoadExample}>
      <FlowCanvasWrapper />
    </AppShell>
  );
}

export default App;
