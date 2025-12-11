import { Button } from '@/components/ui/button'
import { X } from 'lucide-react'
import * as React from 'react'
import type { ColumnDef } from '../grid/useDataGrid'
import { ArrayAnyFilter } from './filters/ArrayAnyFilter'
import { CountryFilter } from './filters/CountryFilter'
import { DateRangeFilter, type DateRange as FilterDateRange } from './filters/DateRangeFilter'
import { GeoRangeFilter } from './filters/GeoRangeFilter'
import { getFilterIcon } from './filters/icons'
import { LineageFilter } from './filters/LineageFilter'
import { MultiSelectFilter } from './filters/MultiSelectFilter'
import { NumberRangeFilter } from './filters/NumberRangeFilter'
import type { FilterEntry, FilterRegistry, FilterType } from './filters/registry'
import { TextFilter } from './filters/TextFilter'
import provincesTree from '@/constants/provinces'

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
  const provinceMap = React.useMemo(() => buildProvinceMap(provincesTree as any), [])

  React.useEffect(() => {
    onChange?.()
  }, [registry.signature])

  const visibleEntries = React.useMemo(() => {
    if (!registry || !registry.entries || !Array.isArray(registry.entries)) {
      return []
    }

    const filtered = registry.entries.filter((e) => {
      if (!e || !e.spec) return false
      
      const { spec } = e
      const gateByColumnVisibility = spec.gateByColumnVisibility ?? true

      if (!gateByColumnVisibility) return true
      
      const column = columns?.find(col => col.id === spec.id)
      const isMandatory = column?.showByDefault === true
      const isCurrentlyVisible = Boolean(columnVisibility?.[spec.id])
      
      return isMandatory || isCurrentlyVisible || (!column && isCurrentlyVisible)
    })

    return filtered.sort((a, b) => {
      if (!a || !a.spec || !b || !b.spec) return 0
      
      const isAlwaysVisibleA = a.spec.gateByColumnVisibility === false
      const isAlwaysVisibleB = b.spec.gateByColumnVisibility === false
      
      if (isAlwaysVisibleA && !isAlwaysVisibleB) return -1
      if (!isAlwaysVisibleA && isAlwaysVisibleB) return 1
      const indexA = columns?.findIndex(col => col.id === a.spec.id) ?? -1
      const indexB = columns?.findIndex(col => col.id === b.spec.id) ?? -1
      
      if (indexA !== -1 && indexB !== -1) {
        return indexA - indexB
      }
      
      if (indexA !== -1 && indexB === -1) return -1
      if (indexA === -1 && indexB !== -1) return 1
      
      return a.spec.id.localeCompare(b.spec.id)
    })
  }, [registry.entries, columnVisibility, columns])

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
          <FilterControl
            key={entry.spec.id}
            entry={entry}
            columns={columns}
            registry={registry}
            provinceMap={provinceMap}
          />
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

function FilterControl<T>({
  entry,
  columns,
  registry,
  provinceMap,
}: {
  entry: FilterEntry<T, any>
  columns?: ColumnDef<T>[]
  registry: FilterRegistry<T>
  provinceMap: Map<string, string[]>
}) {
  const { spec, value, setValue, options, bounds } = entry
  
  const label = React.useMemo(() => {
    const column = columns?.find(col => col.id === spec.id)
    return column?.header || toTitleCase(spec.id)
  }, [spec.id, columns])

  const icon = getFilterIcon(spec.id)

  console.log(spec)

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
          prefixIcon={icon}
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
      const baseOptions = options ?? []
      const opts =
        spec.id === 'geo_loc_name_state_province_territory'
          ? restrictProvinces(baseOptions, registry, provinceMap)
          : baseOptions
      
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
      
      console.log(spec.id + ' falltgrough', opts)
      return (
        <MultiSelectFilter
          label={label}
          options={opts}
          value={value as Set<string>}
          onChange={(v) => setValue(v)}
          prefixIcon={icon}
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
          prefixIcon={icon}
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

function getFilterTypeForColumn<T>(column: ColumnDef<T>): FilterType {
  // Determine filter type based on column type or ID patterns
  if (column.id.includes('date')) return 'dateRange'
  if (column.id.includes('altitude') || column.id.includes('depth') || column.id.includes('coverage')) return 'numberRange'
  return 'text' // default fallback
}

function getDefaultValueForColumnType(filterType: FilterType): any {
  switch (filterType) {
    case 'text':
      return ''
    case 'dateRange':
      return { from: undefined, to: undefined }
    case 'numberRange':
      return [0, 0] as [number, number]
    case 'multiSelect':
      return new Set<string>()
    case 'arrayAny':
      return new Set<string>()
    case 'geoRange':
      return [0, 0] as [number, number]
    default:
      return ''
  }
}

type ProvinceNode = { name: string; type: string; children?: ProvinceNode[] }

function buildProvinceMap(root: ProvinceNode): Map<string, string[]> {
  const map = new Map<string, string[]>()

  const visit = (node: ProvinceNode, currentCountry?: string) => {
    let country = currentCountry
    if (node.type === 'country') {
      country = node.name
    }
    if (node.type === 'province' && country) {
      const list = map.get(country) ?? []
      list.push(node.name)
      map.set(country, list)
    }
    node.children?.forEach((child) => visit(child, country))
  }

  visit(root, undefined)
  map.forEach((list, key) => {
    const deduped = Array.from(new Set(list))
    deduped.sort((a, b) => a.localeCompare(b))
    map.set(key, deduped)
  })
  return map
}

function restrictProvinces<T>(
  baseOptions: readonly string[],
  registry: FilterRegistry<T>,
  provinceMap: Map<string, string[]>
): readonly string[] {
  const countryEntry = registry.entries.find((e) => e.spec.id === 'geo_loc_name_country')
  const selected = countryEntry?.value instanceof Set ? Array.from(countryEntry.value) : []
  if (!selected.length) return baseOptions

  const scoped: string[] = []
  selected.forEach((country) => {
    const provinces = provinceMap.get(country)
    if (provinces) scoped.push(...provinces)
  })
  if (scoped.length === 0) return baseOptions
  const unique = Array.from(new Set(scoped))
  unique.sort((a, b) => a.localeCompare(b))
  return unique
}
