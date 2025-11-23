import * as React from 'react';

export type MapDisplayOption = 'all' | 'recent' | 'timeline';

interface MapDisplayOptionsProps {
  value: MapDisplayOption;
  onChange: (value: MapDisplayOption) => void;
  className?: string;
}

const OPTIONS: { value: MapDisplayOption; label: string; description?: string }[] = [
  {
    value: 'all',
    label: 'All Data',
    description: 'Show all available data points'
  },
  {
    value: 'recent',
    label: 'Recent Only',
    description: 'Show only recent data points'
  },
  {
    value: 'timeline',
    label: 'Timeline View',
    description: 'Show data over time'
  }
];

export function MapDisplayOptions({
  value,
  onChange,
  className = '',
}: MapDisplayOptionsProps) {
  return (
    <div className={`space-y-2 ${className}`}>
      {OPTIONS.map((option) => (
        <label
          key={option.value}
          className="flex items-start gap-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50 rounded-lg p-2 transition-colors"
        >
          <input
            type="radio"
            name="mapDisplay"
            value={option.value}
            checked={value === option.value}
            onChange={(e) => onChange(e.target.value as MapDisplayOption)}
            className="mt-0.5 h-4 w-4 accent-green-800 focus:outline-none focus:ring-0 border-gray-300 dark:border-gray-600 dark:bg-gray-700"
            style={{ accentColor: "#166534" }}
          />
          <div className="flex-1">
            <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
              {option.label}
            </div>
            {option.description && (
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {option.description}
              </div>
            )}
          </div>
        </label>
      ))}
    </div>
  );
}
