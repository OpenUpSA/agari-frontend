import * as React from 'react'
import type { MapFilterField, MapFilterFieldId } from '@/constants/mapFilters'

export type MapDisplayOption = MapFilterFieldId

interface MapDisplayOptionsProps {
  value: MapDisplayOption
  options: MapFilterField[]
  onChange: (value: MapDisplayOption) => void
  className?: string
}

export function MapDisplayOptions({ value, options, onChange, className = '' }: MapDisplayOptionsProps) {
  return (
    <div className={`space-y-2 ${className}`}>
      {options.map((option) => (
        <label
          key={option.id}
          className="flex items-start gap-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50 rounded-lg p-2 transition-colors"
        >
          <input
            type="radio"
            name="mapDisplay"
            value={option.id}
            checked={value === option.id}
            onChange={(e) => onChange(e.target.value as MapDisplayOption)}
            className="mt-0.5 h-4 w-4 accent-green-800 focus:outline-none focus:ring-0 border-gray-300 dark:border-gray-600 dark:bg-gray-700"
            style={{ accentColor: '#166534' }}
          />
          <div className="flex-1">
            <div className="text-sm font-medium text-gray-900 dark:text-gray-100">{option.title}</div>
            {option.description && (
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">{option.description}</div>
            )}
          </div>
        </label>
      ))}
    </div>
  )
}
