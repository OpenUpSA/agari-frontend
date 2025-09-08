import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Hash, X } from 'lucide-react'
import type { ColumnDef } from '../grid/useDataGrid'
import type { FilterRegistry, FilterEntry, FilterSpec, DateRange } from './filters/registry'
// Filter UI controls (to be implemented in subsequent steps)
import { TextFilter } from './filters/TextFilter'
import { DateRangeFilter } from './filters/DateRangeFilter'
import { NumberRangeFilter } from './filters/NumberRangeFilter'
import { MultiSelectFilter } from './filters/MultiSelectFilter'
import { ArrayAnyFilter } from './filters/ArrayAnyFilter'
import { GeoRangeFilter } from './filters/GeoRangeFilter'
import { CountryFilter } from './filters/CountryFilter'
import { LineageFilter } from './filters/LineageFilter'

type ColumnVisibility = Record<string, boolean>

export interface GridToolbarProps<T> {
  registry: FilterRegistry<T>
  columns?: ColumnDef<T>[]
  /**
   * When provided, filters with gateByColumnVisibility=true render only if the column is visible.
   */
  columnVisibility?: ColumnVisibility
  /**
   * Called when any filter value changes (e.g., consumer can reset pagination to page 1).
   */
  onChange?: () => void
  className?: string
}

export function GridToolbar<T>({
  registry,
  columns,
  columnVisibility,
  onChange,
  className = '',
}: GridToolbarProps<T>) {
  // Notify consumer on any change via signature
  React.useEffect(() => {
    onChange?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [registry.signature])

  const visibleEntries = React.useMemo(() => {
    return registry.entries.filter((e) => {
      const { spec } = e
      const gate = spec.gateByColumnVisibility ?? true
      if (!gate || !columnVisibility) return true
      // If column visibility not provided for id, default to true (show)
      const vis = columnVisibility[spec.id]
      return vis !== false
    })
  }, [registry.entries, columnVisibility])

  const anyActive = registry.isFiltered()

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex flex-wrap items-center gap-2">
        {visibleEntries.map((entry) => (
          <FilterControl key={entry.spec.id} entry={entry} />
        ))}
      </div>

      {anyActive && (
        <div className="flex items-center">
          <Button
            variant="ghost"
            onClick={() => registry.reset()}
            className="h-9 px-2 lg:px-3"
            title="Reset all filters"
          >
            Reset
            <X className="ml-2 h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  )
}

function FilterControl<T>({ entry }: { entry: FilterEntry<T, any> }) {
  const { spec, value, setValue, options, bounds } = entry
  const label = toTitleCase(spec.id)

  switch (spec.type) {
    case 'text':
      return (
        <TextFilter
          label={label}
          value={value as string}
          onChange={(v) => setValue(v)}
          prefixIcon={<Hash className="h-4 w-4 text-gray-400" />}
        />
      )

    case 'dateRange':
      return (
        <DateRangeFilter
          label={label}
          value={value as DateRange | undefined}
          onChange={(v) => setValue(v)}
        />
      )

    case 'numberRange': {
      const min = bounds?.min ?? 0
      const max = bounds?.max ?? 0
      return (
        <NumberRangeFilter
          label={label}
          value={value as [number, number]}
          min={min}
          max={max}
          step={1}
          onChange={(v) => setValue(v)}
        />
      )
    }

    case 'geoRange': {
      // Defaults can be provided by spec.getBounds; else fall back to [-90, 90] / [-180, 180] on the spec side.
      const min = bounds?.min ?? 0
      const max = bounds?.max ?? 0
      return (
        <GeoRangeFilter
          label={label}
          value={value as [number, number]}
          min={min}
          max={max}
          step={0.1}
          onChange={(v) => setValue(v)}
        />
      )
    }

    case 'multiSelect': {
      const opts = options ?? []
      
      if (spec.id === 'country') {
        return (
          <CountryFilter
            countries={[...opts]}
            selectedCountries={value as Set<string>}
            onSelectedCountriesChange={(v) => setValue(v)}
          />
        )
      }
      
      if (spec.id === 'lineageName') {
        return (
          <LineageFilter
            lineages={[...opts]}
            selectedLineages={value as Set<string>}
            onSelectedLineagesChange={(v) => setValue(v)}
          />
        )
      }
      
      return (
        <MultiSelectFilter
          label={label}
          options={opts}
          value={value as Set<string>}
          onChange={(v) => setValue(v)}
        />
      )
    }

    case 'arrayAny': {
      const opts = options ?? []
      return (
        <ArrayAnyFilter
          label={label}
          options={opts}
          value={value as Set<string>}
          onChange={(v) => setValue(v)}
        />
      )
    }

    case 'country': {
      const opts = options ?? []
      return (
        <CountryFilter
          countries={[...opts]}
          selectedCountries={value as Set<string>}
          onSelectedCountriesChange={(v) => setValue(v)}
        />
      )
    }

    default:
      // Unknown filter type — render nothing
      return null
  }
}

/* --------------------------------- Utils --------------------------------- */

function toTitleCase(s: string) {
  const withSpaces = s.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ')
  return withSpaces.charAt(0).toUpperCase() + withSpaces.slice(1)
}