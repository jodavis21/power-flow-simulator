import type { ReactNode } from 'react';
import { ComponentPalette } from './ComponentPalette';
import { PropertiesPanel } from './PropertiesPanel';
import { ControlToolbar } from './ControlToolbar';

interface AppShellProps {
  children: ReactNode;
  onRunPowerFlow: () => void;
  onLoadExample: (example: 'simple3bus' | 'ieee14bus') => void;
}

export function AppShell({ children, onRunPowerFlow, onLoadExample }: AppShellProps) {
  return (
    <div className="h-screen flex flex-col bg-gray-100">
      {/* Top toolbar */}
      <ControlToolbar
        onRunPowerFlow={onRunPowerFlow}
        onLoadExample={onLoadExample}
      />

      {/* Main content area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left sidebar - Component palette */}
        <ComponentPalette />

        {/* Center - Canvas */}
        <div className="flex-1 relative">
          {children}
        </div>

        {/* Right sidebar - Properties panel */}
        <PropertiesPanel onRunPowerFlow={onRunPowerFlow} />
      </div>
    </div>
  );
}
