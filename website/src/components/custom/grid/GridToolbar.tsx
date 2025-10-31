import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Hash, X, SlidersHorizontal } from 'lucide-react'
import type { ColumnDef } from '../grid/useDataGrid'
import type { FilterRegistry, FilterEntry, FilterSpec, DateRange as RegistryDateRange } from './filters/registry'
import { TextFilter } from './filters/TextFilter'
import { DateRangeFilter, type DateRange as FilterDateRange } from './filters/DateRangeFilter'
import { NumberRangeFilter } from './filters/NumberRangeFilter'
import { MultiSelectFilter } from './filters/MultiSelectFilter'
import { ArrayAnyFilter } from './filters/ArrayAnyFilter'
import { GeoRangeFilter } from './filters/GeoRangeFilter'
import { CountryFilter } from './filters/CountryFilter'
import { LineageFilter } from './filters/LineageFilter'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Checkbox } from '@/components/ui/checkbox'
import { getFilterIcon } from './filters/icons'

type ColumnVisibility = Record<string, boolean>

export interface GridToolbarProps<T> {
  registry: FilterRegistry<T>
  columns?: ColumnDef<T>[]
  columnVisibility?: ColumnVisibility
  setColumnVisibility?: (visibility: ColumnVisibility) => void
  onChange?: () => void
  className?: string
}

export function GridToolbar<T>({
  registry,
  columns,
  columnVisibility,
  setColumnVisibility,
  onChange,
  className = '',
}: GridToolbarProps<T>) {
  React.useEffect(() => {
    onChange?.()
  }, [registry.signature])

  const visibleEntries = React.useMemo(() => {
    return registry.entries.filter((e) => {
      const { spec } = e
      const gateByColumnVisibility = spec.gateByColumnVisibility ?? true

      if (!gateByColumnVisibility) return true
      
      if (!columnVisibility) return false
      const isColumnVisible = columnVisibility[spec.id] === true
      return isColumnVisible
    })
  }, [registry.entries, columnVisibility])

  const anyActive = registry.isFiltered()

  const defaultVisibility = React.useMemo(() => {
    if (!columns) return {}
    const defaults: Record<string, boolean> = {}
    columns.forEach((col) => {
      defaults[col.id] = col.showByDefault ?? false
    })
    return defaults
  }, [columns])

  const isNonDefaultVisibility = React.useMemo(() => {
    if (!columnVisibility) return false
    return Object.keys(defaultVisibility).some(
      (key) => columnVisibility[key] !== defaultVisibility[key]
    )
  }, [columnVisibility, defaultVisibility])

  const resetToDefault = () => {
    if (setColumnVisibility) {
      setColumnVisibility(defaultVisibility)
    }
  }

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        {visibleEntries.map((entry) => (
          <FilterControl key={entry.spec.id} entry={entry} columns={columns} />
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {anyActive && (
          <Button
            variant="ghost"
            onClick={() => registry.reset()}
            size="sm"
            className="h-9"
            title="Reset all filters"
          >
            Reset
            <X className="ml-2 h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  )
}

function FilterControl<T>({ entry, columns }: { entry: FilterEntry<T, any>; columns?: ColumnDef<T>[] }) {
  const { spec, value, setValue, options, bounds } = entry
  
  const label = React.useMemo(() => {
    const column = columns?.find(col => col.id === spec.id)
    return column?.header || toTitleCase(spec.id)
  }, [spec.id, columns])

  const icon = getFilterIcon(spec.id)

  switch (spec.type) {
    case 'text':
      return (
        <TextFilter
          label={label}
          value={value as string}
          onChange={(v) => setValue(v)}
          prefixIcon={icon}
        />
      )

    case 'dateRange':
      return (
        <DateRangeFilter
          label={label}
          value={value as FilterDateRange | undefined}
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
          prefixIcon={icon}
        />
      )
    }

    case 'geoRange': {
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
      
      if (spec.id === 'geo_loc_name_country') {
        return (
          <CountryFilter
            countries={[...opts]}
            selectedCountries={value as Set<string>}
            onSelectedCountriesChange={(v) => setValue(v)}
          />
        )
      }
      
      if (spec.id === 'lineage_clade_name') {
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