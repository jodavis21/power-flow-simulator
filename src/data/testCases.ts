import type { Node, Edge } from '@xyflow/react';
import type { Bus, Branch } from '../solver/types';
import { createBus, createBranch } from '../solver/types';
import { useGridStore } from '../stores/gridStore';

/**
 * Simple 3-Bus Test System
 *
 * Bus 1: Slack (Reference) - V = 1.05 p.u.
 * Bus 2: PV (Generator) - P = 50 MW, V = 1.02 p.u.
 * Bus 3: PQ (Load) - P = 100 MW, Q = 50 MVAr
 *
 * Lines:
 * 1-2: R=0.02, X=0.06, B=0.03
 * 1-3: R=0.08, X=0.24, B=0.025
 * 2-3: R=0.06, X=0.18, B=0.02
 */
export function loadSimple3Bus() {
  const buses: Bus[] = [
    createBus('bus-1', 'Bus 1', 'slack', {
      vSetpoint: 1.05,
      baseKV: 138,
    }),
    createBus('bus-2', 'Bus 2', 'pv', {
      pGen: 50,
      vSetpoint: 1.02,
      baseKV: 138,
      qMin: -50,
      qMax: 50,
    }),
    createBus('bus-3', 'Bus 3', 'pq', {
      pLoad: 100,
      qLoad: 50,
      baseKV: 138,
    }),
  ];

  const branches: Branch[] = [
    createBranch('branch-1', 'Line 1-2', 'bus-1', 'bus-2', {
      r: 0.02,
      x: 0.06,
      b: 0.03,
      rateA: 100,
    }),
    createBranch('branch-2', 'Line 1-3', 'bus-1', 'bus-3', {
      r: 0.08,
      x: 0.24,
      b: 0.025,
      rateA: 100,
    }),
    createBranch('branch-3', 'Line 2-3', 'bus-2', 'bus-3', {
      r: 0.06,
      x: 0.18,
      b: 0.02,
      rateA: 100,
    }),
  ];

  // Create nodes in a triangle layout
  const nodes: Node[] = [
    {
      id: 'bus-1',
      type: 'slackBus',
      position: { x: 300, y: 50 },
      data: { bus: buses[0] },
    },
    {
      id: 'bus-2',
      type: 'pvBus',
      position: { x: 100, y: 250 },
      data: { bus: buses[1] },
    },
    {
      id: 'bus-3',
      type: 'pqBus',
      position: { x: 500, y: 250 },
      data: { bus: buses[2] },
    },
  ];

  const edges: Edge[] = [
    {
      id: 'branch-1',
      source: 'bus-1',
      target: 'bus-2',
      type: 'transmissionLine',
      data: { branch: branches[0] },
    },
    {
      id: 'branch-2',
      source: 'bus-1',
      target: 'bus-3',
      type: 'transmissionLine',
      data: { branch: branches[1] },
    },
    {
      id: 'branch-3',
      source: 'bus-2',
      target: 'bus-3',
      type: 'transmissionLine',
      data: { branch: branches[2] },
    },
  ];

  useGridStore.getState().loadGrid(buses, branches, nodes, edges);
}

/**
 * IEEE 14-Bus Test System
 *
 * A portion of the American Electric Power System (Midwestern US) as of February 1962.
 * - 14 buses
 * - 5 generators
 * - 11 loads
 * - 20 branches
 *
 * Expected results:
 * - Total load: 259 MW, 75.5 MVAr
 * - Total generation: ~272 MW
 * - System losses: ~13 MW (5%)
 */
export function loadIEEE14Bus() {
  // Bus data from IEEE 14-bus standard
  const buses: Bus[] = [
    // Bus 1: Slack
    createBus('bus-1', 'Bus 1', 'slack', {
      vSetpoint: 1.06,
      baseKV: 138,
    }),
    // Bus 2: PV
    createBus('bus-2', 'Bus 2', 'pv', {
      pGen: 40,
      pLoad: 21.7,
      qLoad: 12.7,
      vSetpoint: 1.045,
      baseKV: 138,
      qMin: -40,
      qMax: 50,
    }),
    // Bus 3: PV
    createBus('bus-3', 'Bus 3', 'pv', {
      pGen: 0,
      pLoad: 94.2,
      qLoad: 19.0,
      vSetpoint: 1.01,
      baseKV: 138,
      qMin: 0,
      qMax: 40,
    }),
    // Bus 4: PQ
    createBus('bus-4', 'Bus 4', 'pq', {
      pLoad: 47.8,
      qLoad: -3.9,
      baseKV: 138,
    }),
    // Bus 5: PQ
    createBus('bus-5', 'Bus 5', 'pq', {
      pLoad: 7.6,
      qLoad: 1.6,
      baseKV: 138,
    }),
    // Bus 6: PV
    createBus('bus-6', 'Bus 6', 'pv', {
      pGen: 0,
      pLoad: 11.2,
      qLoad: 7.5,
      vSetpoint: 1.07,
      baseKV: 69,
      qMin: -6,
      qMax: 24,
    }),
    // Bus 7: PQ (no load)
    createBus('bus-7', 'Bus 7', 'pq', {
      pLoad: 0,
      qLoad: 0,
      baseKV: 69,
    }),
    // Bus 8: PV
    createBus('bus-8', 'Bus 8', 'pv', {
      pGen: 0,
      pLoad: 0,
      qLoad: 0,
      vSetpoint: 1.09,
      baseKV: 18,
      qMin: -6,
      qMax: 24,
    }),
    // Bus 9: PQ
    createBus('bus-9', 'Bus 9', 'pq', {
      pLoad: 29.5,
      qLoad: 16.6,
      baseKV: 69,
    }),
    // Bus 10: PQ
    createBus('bus-10', 'Bus 10', 'pq', {
      pLoad: 9.0,
      qLoad: 5.8,
      baseKV: 69,
    }),
    // Bus 11: PQ
    createBus('bus-11', 'Bus 11', 'pq', {
      pLoad: 3.5,
      qLoad: 1.8,
      baseKV: 69,
    }),
    // Bus 12: PQ
    createBus('bus-12', 'Bus 12', 'pq', {
      pLoad: 6.1,
      qLoad: 1.6,
      baseKV: 69,
    }),
    // Bus 13: PQ
    createBus('bus-13', 'Bus 13', 'pq', {
      pLoad: 13.5,
      qLoad: 5.8,
      baseKV: 69,
    }),
    // Bus 14: PQ
    createBus('bus-14', 'Bus 14', 'pq', {
      pLoad: 14.9,
      qLoad: 5.0,
      baseKV: 69,
    }),
  ];

  // Branch data from IEEE 14-bus standard
  const branches: Branch[] = [
    createBranch('branch-1', 'Line 1-2', 'bus-1', 'bus-2', { r: 0.01938, x: 0.05917, b: 0.0528, rateA: 150 }),
    createBranch('branch-2', 'Line 1-5', 'bus-1', 'bus-5', { r: 0.05403, x: 0.22304, b: 0.0492, rateA: 100 }),
    createBranch('branch-3', 'Line 2-3', 'bus-2', 'bus-3', { r: 0.04699, x: 0.19797, b: 0.0438, rateA: 100 }),
    createBranch('branch-4', 'Line 2-4', 'bus-2', 'bus-4', { r: 0.05811, x: 0.17632, b: 0.034, rateA: 100 }),
    createBranch('branch-5', 'Line 2-5', 'bus-2', 'bus-5', { r: 0.05695, x: 0.17388, b: 0.0346, rateA: 100 }),
    createBranch('branch-6', 'Line 3-4', 'bus-3', 'bus-4', { r: 0.06701, x: 0.17103, b: 0.0128, rateA: 100 }),
    createBranch('branch-7', 'Line 4-5', 'bus-4', 'bus-5', { r: 0.01335, x: 0.04211, b: 0, rateA: 100 }),
    // Transformers (tap ratios)
    createBranch('branch-8', 'Tr 4-7', 'bus-4', 'bus-7', { r: 0, x: 0.20912, b: 0, tapRatio: 0.978, rateA: 80 }),
    createBranch('branch-9', 'Tr 4-9', 'bus-4', 'bus-9', { r: 0, x: 0.55618, b: 0, tapRatio: 0.969, rateA: 80 }),
    createBranch('branch-10', 'Tr 5-6', 'bus-5', 'bus-6', { r: 0, x: 0.25202, b: 0, tapRatio: 0.932, rateA: 80 }),
    // Lines in lower voltage section
    createBranch('branch-11', 'Line 6-11', 'bus-6', 'bus-11', { r: 0.09498, x: 0.1989, b: 0, rateA: 50 }),
    createBranch('branch-12', 'Line 6-12', 'bus-6', 'bus-12', { r: 0.12291, x: 0.25581, b: 0, rateA: 50 }),
    createBranch('branch-13', 'Line 6-13', 'bus-6', 'bus-13', { r: 0.06615, x: 0.13027, b: 0, rateA: 50 }),
    createBranch('branch-14', 'Line 7-8', 'bus-7', 'bus-8', { r: 0, x: 0.17615, b: 0, rateA: 50 }),
    createBranch('branch-15', 'Line 7-9', 'bus-7', 'bus-9', { r: 0, x: 0.11001, b: 0, rateA: 50 }),
    createBranch('branch-16', 'Line 9-10', 'bus-9', 'bus-10', { r: 0.03181, x: 0.0845, b: 0, rateA: 50 }),
    createBranch('branch-17', 'Line 9-14', 'bus-9', 'bus-14', { r: 0.12711, x: 0.27038, b: 0, rateA: 50 }),
    createBranch('branch-18', 'Line 10-11', 'bus-10', 'bus-11', { r: 0.08205, x: 0.19207, b: 0, rateA: 50 }),
    createBranch('branch-19', 'Line 12-13', 'bus-12', 'bus-13', { r: 0.22092, x: 0.19988, b: 0, rateA: 50 }),
    createBranch('branch-20', 'Line 13-14', 'bus-13', 'bus-14', { r: 0.17093, x: 0.34802, b: 0, rateA: 50 }),
  ];

  // Create nodes with IEEE 14-bus layout
  const nodes: Node[] = [
    { id: 'bus-1', type: 'slackBus', position: { x: 50, y: 100 }, data: { bus: buses[0] } },
    { id: 'bus-2', type: 'pvBus', position: { x: 200, y: 50 }, data: { bus: buses[1] } },
    { id: 'bus-3', type: 'pvBus', position: { x: 400, y: 50 }, data: { bus: buses[2] } },
    { id: 'bus-4', type: 'pqBus', position: { x: 350, y: 180 }, data: { bus: buses[3] } },
    { id: 'bus-5', type: 'pqBus', position: { x: 150, y: 200 }, data: { bus: buses[4] } },
    { id: 'bus-6', type: 'pvBus', position: { x: 100, y: 350 }, data: { bus: buses[5] } },
    { id: 'bus-7', type: 'pqBus', position: { x: 350, y: 320 }, data: { bus: buses[6] } },
    { id: 'bus-8', type: 'pvBus', position: { x: 500, y: 320 }, data: { bus: buses[7] } },
    { id: 'bus-9', type: 'pqBus', position: { x: 400, y: 420 }, data: { bus: buses[8] } },
    { id: 'bus-10', type: 'pqBus', position: { x: 300, y: 500 }, data: { bus: buses[9] } },
    { id: 'bus-11', type: 'pqBus', position: { x: 150, y: 480 }, data: { bus: buses[10] } },
    { id: 'bus-12', type: 'pqBus', position: { x: 50, y: 500 }, data: { bus: buses[11] } },
    { id: 'bus-13', type: 'pqBus', position: { x: 100, y: 600 }, data: { bus: buses[12] } },
    { id: 'bus-14', type: 'pqBus', position: { x: 300, y: 600 }, data: { bus: buses[13] } },
  ];

  // Create edges
  const edges: Edge[] = branches.map((branch) => ({
    id: branch.id,
    source: branch.fromBus,
    target: branch.toBus,
    type: 'transmissionLine',
    data: { branch },
  }));

  useGridStore.getState().loadGrid(buses, branches, nodes, edges);
}
