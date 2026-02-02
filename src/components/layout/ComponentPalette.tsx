import type { DragEvent } from 'react';
import type { BusType } from '../../solver/types';

interface ComponentItem {
  type: BusType;
  label: string;
  icon: string;
  bgColor: string;
  borderColor: string;
  description: string;
}

const COMPONENTS: ComponentItem[] = [
  {
    type: 'slack',
    label: 'Slack Bus',
    icon: '⚡',
    bgColor: 'bg-yellow-100',
    borderColor: 'border-yellow-400',
    description: 'Reference bus (V & θ fixed)',
  },
  {
    type: 'pv',
    label: 'PV Bus',
    icon: '🔋',
    bgColor: 'bg-green-100',
    borderColor: 'border-green-400',
    description: 'Generator (P & |V| specified)',
  },
  {
    type: 'pq',
    label: 'PQ Bus',
    icon: '💡',
    bgColor: 'bg-blue-100',
    borderColor: 'border-blue-400',
    description: 'Load (P & Q specified)',
  },
];

export function ComponentPalette() {
  const onDragStart = (event: DragEvent<HTMLDivElement>, nodeType: BusType) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div className="w-56 bg-gray-50 border-r border-gray-200 flex flex-col h-full">
      <div className="p-4 border-b border-gray-200">
        <h2 className="font-bold text-gray-800 text-lg">Components</h2>
        <p className="text-xs text-gray-500 mt-1">Drag onto canvas</p>
      </div>

      <div className="flex-1 p-4 space-y-3 overflow-y-auto custom-scrollbar">
        {COMPONENTS.map((comp) => (
          <div
            key={comp.type}
            className={`
              ${comp.bgColor} ${comp.borderColor}
              p-3 rounded-lg border-2 cursor-grab
              hover:shadow-md transition-all duration-200
              active:cursor-grabbing active:scale-95
            `}
            draggable
            onDragStart={(e) => onDragStart(e, comp.type)}
          >
            <div className="flex items-center gap-2">
              <span className="text-2xl">{comp.icon}</span>
              <div>
                <div className="font-semibold text-sm text-gray-800">
                  {comp.label}
                </div>
                <div className="text-xs text-gray-600">{comp.description}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 border-t border-gray-200 bg-gray-100">
        <h3 className="font-semibold text-gray-700 text-sm mb-2">
          Quick Start
        </h3>
        <ol className="text-xs text-gray-600 space-y-1 list-decimal list-inside">
          <li>Drag a Slack bus (reference)</li>
          <li>Add PV buses (generators)</li>
          <li>Add PQ buses (loads)</li>
          <li>Connect with lines</li>
          <li>Click "Run Power Flow"</li>
        </ol>
      </div>
    </div>
  );
}
