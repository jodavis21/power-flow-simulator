import { create } from 'zustand';
import type { Node, Edge } from '@xyflow/react';
import type { Bus, Branch, BusType } from '../solver/types';
import { createBus, createBranch } from '../solver/types';

interface GridState {
  // React Flow nodes and edges
  nodes: Node[];
  edges: Edge[];

  // Power system data
  buses: Map<string, Bus>;
  branches: Map<string, Branch>;
  baseMVA: number;

  // Selection
  selectedNodeId: string | null;
  selectedEdgeId: string | null;

  // Actions
  addBus: (type: BusType, position: { x: number; y: number }) => string;
  updateBus: (id: string, updates: Partial<Bus>) => void;
  removeBus: (id: string) => void;

  addBranch: (fromBus: string, toBus: string) => string;
  updateBranch: (id: string, updates: Partial<Branch>) => void;
  removeBranch: (id: string) => void;
  tripBranch: (id: string) => void;
  restoreBranch: (id: string) => void;

  setNodes: (nodes: Node[]) => void;
  setEdges: (edges: Edge[]) => void;
  onNodesChange: (changes: any[]) => void;
  onEdgesChange: (changes: any[]) => void;
  onConnect: (connection: any) => void;

  setSelection: (nodeId: string | null, edgeId: string | null) => void;

  clearGrid: () => void;
  loadGrid: (buses: Bus[], branches: Branch[], nodes: Node[], edges: Edge[]) => void;
}

let busCounter = 0;
let branchCounter = 0;

export const useGridStore = create<GridState>((set, get) => ({
  nodes: [],
  edges: [],
  buses: new Map(),
  branches: new Map(),
  baseMVA: 100,
  selectedNodeId: null,
  selectedEdgeId: null,

  addBus: (type, position) => {
    busCounter++;
    const id = `bus-${busCounter}`;
    const name = `Bus ${busCounter}`;

    const bus = createBus(id, name, type, {
      vSetpoint: type === 'slack' ? 1.05 : type === 'pv' ? 1.02 : 1.0,
      pGen: type === 'slack' ? 0 : type === 'pv' ? 50 : 0,
      pLoad: type === 'pq' ? 50 : 0,
      qLoad: type === 'pq' ? 20 : 0,
    });

    const node: Node = {
      id,
      type: `${type}Bus`,
      position,
      data: { bus },
    };

    set((state) => ({
      buses: new Map(state.buses).set(id, bus),
      nodes: [...state.nodes, node],
    }));

    return id;
  },

  updateBus: (id, updates) => {
    set((state) => {
      const bus = state.buses.get(id);
      if (!bus) return state;

      const updatedBus = { ...bus, ...updates };
      const newBuses = new Map(state.buses).set(id, updatedBus);

      const newNodes = state.nodes.map((node) =>
        node.id === id ? { ...node, data: { ...node.data, bus: updatedBus } } : node
      );

      return { buses: newBuses, nodes: newNodes };
    });
  },

  removeBus: (id) => {
    set((state) => {
      const newBuses = new Map(state.buses);
      newBuses.delete(id);

      // Remove connected branches
      const newBranches = new Map(state.branches);
      const edgesToRemove = new Set<string>();

      for (const [branchId, branch] of state.branches) {
        if (branch.fromBus === id || branch.toBus === id) {
          newBranches.delete(branchId);
          edgesToRemove.add(branchId);
        }
      }

      return {
        buses: newBuses,
        branches: newBranches,
        nodes: state.nodes.filter((n) => n.id !== id),
        edges: state.edges.filter((e) => !edgesToRemove.has(e.id)),
        selectedNodeId: state.selectedNodeId === id ? null : state.selectedNodeId,
      };
    });
  },

  addBranch: (fromBus, toBus) => {
    branchCounter++;
    const id = `branch-${branchCounter}`;
    const name = `Line ${fromBus}-${toBus}`;

    const branch = createBranch(id, name, fromBus, toBus);

    const edge: Edge = {
      id,
      source: fromBus,
      target: toBus,
      type: 'transmissionLine',
      data: { branch },
    };

    set((state) => ({
      branches: new Map(state.branches).set(id, branch),
      edges: [...state.edges, edge],
    }));

    return id;
  },

  updateBranch: (id, updates) => {
    set((state) => {
      const branch = state.branches.get(id);
      if (!branch) return state;

      const updatedBranch = { ...branch, ...updates };
      const newBranches = new Map(state.branches).set(id, updatedBranch);

      const newEdges = state.edges.map((edge) =>
        edge.id === id ? { ...edge, data: { ...edge.data, branch: updatedBranch } } : edge
      );

      return { branches: newBranches, edges: newEdges };
    });
  },

  removeBranch: (id) => {
    set((state) => {
      const newBranches = new Map(state.branches);
      newBranches.delete(id);

      return {
        branches: newBranches,
        edges: state.edges.filter((e) => e.id !== id),
        selectedEdgeId: state.selectedEdgeId === id ? null : state.selectedEdgeId,
      };
    });
  },

  tripBranch: (id) => {
    get().updateBranch(id, { inService: false });
  },

  restoreBranch: (id) => {
    get().updateBranch(id, { inService: true });
  },

  setNodes: (nodes) => set({ nodes }),
  setEdges: (edges) => set({ edges }),

  onNodesChange: (changes) => {
    set((state) => {
      const newNodes = [...state.nodes];

      for (const change of changes) {
        if (change.type === 'position' && change.position) {
          const index = newNodes.findIndex((n) => n.id === change.id);
          if (index !== -1) {
            newNodes[index] = {
              ...newNodes[index],
              position: change.position,
            };
          }
        } else if (change.type === 'select') {
          const index = newNodes.findIndex((n) => n.id === change.id);
          if (index !== -1) {
            newNodes[index] = {
              ...newNodes[index],
              selected: change.selected,
            };
          }
        } else if (change.type === 'remove') {
          const index = newNodes.findIndex((n) => n.id === change.id);
          if (index !== -1) {
            get().removeBus(change.id);
            return state; // removeBus already updates state
          }
        }
      }

      return { nodes: newNodes };
    });
  },

  onEdgesChange: (changes) => {
    set((state) => {
      const newEdges = [...state.edges];

      for (const change of changes) {
        if (change.type === 'select') {
          const index = newEdges.findIndex((e) => e.id === change.id);
          if (index !== -1) {
            newEdges[index] = {
              ...newEdges[index],
              selected: change.selected,
            };
          }
        } else if (change.type === 'remove') {
          get().removeBranch(change.id);
          return state;
        }
      }

      return { edges: newEdges };
    });
  },

  onConnect: (connection) => {
    if (connection.source && connection.target) {
      get().addBranch(connection.source, connection.target);
    }
  },

  setSelection: (nodeId, edgeId) => {
    set({ selectedNodeId: nodeId, selectedEdgeId: edgeId });
  },

  clearGrid: () => {
    busCounter = 0;
    branchCounter = 0;
    set({
      nodes: [],
      edges: [],
      buses: new Map(),
      branches: new Map(),
      selectedNodeId: null,
      selectedEdgeId: null,
    });
  },

  loadGrid: (buses, branches, nodes, edges) => {
    const busMap = new Map<string, Bus>();
    const branchMap = new Map<string, Branch>();

    for (const bus of buses) {
      busMap.set(bus.id, bus);
    }

    for (const branch of branches) {
      branchMap.set(branch.id, branch);
    }

    // Update counters
    const maxBusNum = Math.max(0, ...buses.map((b) => parseInt(b.id.replace('bus-', '')) || 0));
    const maxBranchNum = Math.max(0, ...branches.map((b) => parseInt(b.id.replace('branch-', '')) || 0));
    busCounter = maxBusNum;
    branchCounter = maxBranchNum;

    set({
      buses: busMap,
      branches: branchMap,
      nodes,
      edges,
      selectedNodeId: null,
      selectedEdgeId: null,
    });
  },
}));
