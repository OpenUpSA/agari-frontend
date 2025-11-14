import * as React from 'react'
import type { ProjectSearchFilter } from '@/utils/projectSearch'

/**
 * Shared date range shape (aligned with prototype semantics)
 */
export interface DateRange {
  from?: Date
  to?: Date
}

export type FilterType =
  | 'text'
  | 'dateRange'
  | 'numberRange'
  | 'multiSelect'
  | 'arrayAny'
  | 'geoRange'

type QueryPrimitive = string | number | boolean

export type FilterQueryConfig<V = any> =
  | {
      kind: 'term'
      field: string
      keyword?: boolean
      transform?: (value: V) => QueryPrimitive | null | undefined
    }
  | {
      kind: 'terms'
      field: string
      keyword?: boolean
      transform?: (value: V) => QueryPrimitive[]
    }
  | {
      kind: 'wildcard'
      field: string
      keyword?: boolean
      transform?: (value: V) => string | null | undefined
    }
  | {
      kind: 'dateRange'
      field: string
    }
  | {
    kind: 'numberRange'
    field: string
  }
  | {
    kind: 'geoRange'
    field: string
  }

export type FilterOptionSource =
  | {
      type: 'aggregation'
      field: string
      keyword?: boolean
      size?: number
    }

export type FilterBoundsSource =
  | {
      type: 'stats'
      field: string
    }

/**
 * Generic FilterSpec — minimal, format-agnostic
 * V = filter value type for this spec
 */
export interface FilterSpec<T, V> {
  id: string
  type: FilterType
  query?: FilterQueryConfig<V>
  optionSource?: FilterOptionSource
  boundsSource?: FilterBoundsSource

  /**
   * Accessor for the cell value being filtered.
   * If omitted, the toolbar/registry may locate a column accessor by id, otherwise value is undefined.
   */
  getValue?: (row: T) => unknown

  /**
   * Default value for this filter (used for reset and "isFiltered" checks).
   */
  defaultValue: V

  /**
   * Derive picklist options (multiSelect/arrayAny only) from the current rows.
   * If omitted, registry will auto-derive by scanning rows via getValue (stringify + unique + sort).
   */
  getOptions?: (rows: T[]) => readonly string[]

  /**
   * Derive numeric bounds (numberRange/geoRange only) from the current rows.
   * If omitted, registry will auto-derive min/max by scanning rows via getValue.
   */
  getBounds?: (rows: T[]) => { min: number; max: number }

  /**
   * Optional custom predicate. If omitted, a type-specific default predicate is used.
   */
  predicate?: (row: T, value: V, helpers: PredicateHelpers<T>) => boolean

  /**
   * Whether this filter should only apply when the matching column is visible.
   * Default true (prototype parity). Can be disabled for simple screens.
   */
  gateByColumnVisibility?: boolean
}

/**
 * Runtime binding of a spec + state (value + setter) + derived metadata (options/bounds).
 */
export interface FilterEntry<T, V> {
  spec: FilterSpec<T, V>
  value: V
  setValue: React.Dispatch<React.SetStateAction<V>>
  options?: readonly string[] // multiSelect/arrayAny
  bounds?: { min: number; max: number } // numberRange/geoRange
}

export interface FilterQueryPayload {
  filters: ProjectSearchFilter[]
  clauses: Array<Record<string, unknown>>
}

/**
 * The hook return, keeping the grid dumb and exposing a filtered slice + helpers.
 */
export interface FilterRegistry<T> {
  entries: FilterEntry<T, any>[]
  /**
   * Returns the filtered rows given the current entry values and (optionally) columnVisibility for gating.
   */
  getFilteredRows: (rows: T[], columnVisibility?: Record<string, boolean>) => T[]
  /**
   * Build query payload suitable for server-side filtering (ProjectSearch filters + additional must clauses).
   */
  getQueryPayload: () => FilterQueryPayload

  /**
   * Whether any filter value differs from defaults.
   */
  isFiltered: () => boolean

  /**
   * Reset all entries to their default values.
   */
  reset: () => void

  /**
   * A stable signature string that changes when any filter value changes (useful for effects, e.g., resetting pagination).
   */
  signature: string
}

export interface UseFilterRegistryOptions<T> {
  /**
   * Optional function to resolve a column accessor when spec.getValue is not provided.
   * Given a filter id, return a function(row) => value or undefined if unknown.
   */
  resolveAccessorById?: (id: string) => ((row: T) => unknown) | undefined

  /**
   * Column visibility default behavior (can be overridden per spec). Default true.
   */
  defaultGateByVisibility?: boolean
  /**
   * When provided, overrides auto-derived picklist options per filter.
   */
  injectedOptions?: Record<string, readonly string[]>
  /**
   * Optional bounds overrides for number/geo range filters.
   */
  injectedBounds?: Record<string, { min: number; max: number }>
}

export interface PredicateHelpers<T> {
  getValue: (row: T, spec: FilterSpec<T, any>) => unknown
}

/**
 * Hook to construct a minimal, format-agnostic filter registry.
 * - Keeps entry state for each spec
 * - Derives options/bounds from current rows when needed
 * - Exposes helpers to filter and manage state
 */
export function useFilterRegistry<T>(
  rows: T[],
  specs: FilterSpec<T, any>[],
  options?: UseFilterRegistryOptions<T>
): FilterRegistry<T> {
  const {
    resolveAccessorById,
    defaultGateByVisibility = true,
    injectedOptions,
    injectedBounds,
  } = options ?? {}

  const initialState = React.useMemo(() => {
    const state: Record<string, any> = {}
    specs.forEach((spec) => {
      state[spec.id] = cloneDefault(spec.defaultValue)
    })
    return state
  }, [specs])

  const [filterValues, setFilterValues] = React.useState<Record<string, any>>(initialState)

  React.useEffect(() => {
    setFilterValues(initialState)
  }, [initialState])

  // Build stable entries (value state per spec)
  const stateEntries = React.useMemo(() => {
    return specs.map((spec) => {
      const setValue = (valueOrUpdater: any) => {
        setFilterValues(prev => ({
          ...prev,
          [spec.id]: typeof valueOrUpdater === 'function' 
            ? valueOrUpdater(prev[spec.id]) 
            : valueOrUpdater
        }))
      }
      return { 
        spec, 
        value: filterValues[spec.id] ?? cloneDefault(spec.defaultValue), 
        setValue 
      } as FilterEntry<T, any>
    })
  }, [specs, filterValues])

  // Derive options/bounds for entries that need them, based on current rows
  const entries = React.useMemo(() => {
    return stateEntries.map((entry) => {
      const { spec } = entry
      let options: readonly string[] | undefined
      let bounds: { min: number; max: number } | undefined

      if (spec.type === 'multiSelect' || spec.type === 'arrayAny') {
        if (injectedOptions && injectedOptions[spec.id]) {
          options = injectedOptions[spec.id]
        } else {
          options = spec.getOptions
            ? spec.getOptions(rows)
            : autoDeriveOptions(rows, (row) => getCellValue(row, spec, resolveAccessorById))
        }
      }

      if (spec.type === 'numberRange' || spec.type === 'geoRange') {
        if (injectedBounds && injectedBounds[spec.id]) {
          bounds = injectedBounds[spec.id]
        } else {
          bounds = spec.getBounds
            ? spec.getBounds(rows)
            : autoDeriveBounds(rows, (row) => getCellValue(row, spec, resolveAccessorById))
        }
      }

      return { ...entry, options, bounds }
    })
  }, [rows, stateEntries, resolveAccessorById])

  const helpers: PredicateHelpers<T> = React.useMemo(
    () => ({
      getValue: (row, spec) => getCellValue(row, spec, resolveAccessorById),
    }),
    [resolveAccessorById]
  )

  // Compute filtered slice
  const getFilteredRows = React.useCallback(
    (inputRows: T[], columnVisibility?: Record<string, boolean>) => {
      return inputRows.filter((row) => {
        for (const entry of entries) {
          const { spec, value } = entry
          const gate = spec.gateByColumnVisibility ?? defaultGateByVisibility
          if (gate && columnVisibility && columnVisibility[spec.id] === false) {
            // Filter gated off by hidden column
            continue
          }

          // Skip inactive/empty filters (defaults mean "no-op")
          if (isDefaultValue(value, spec.defaultValue)) continue

          const pred = spec.predicate ?? defaultPredicateForType(spec.type, spec)
          if (!pred(row, value, helpers)) {
            return false
          }
        }
        return true
      })
    },
    [entries, helpers, defaultGateByVisibility]
  )

  const isFiltered = React.useCallback(() => {
    return entries.some((e) => !isDefaultValue(e.value, e.spec.defaultValue))
  }, [entries])

  const reset = React.useCallback(() => {
    entries.forEach((e) => e.setValue(cloneDefault(e.spec.defaultValue)))
  }, [entries])

  const signature = React.useMemo(() => {
    return JSON.stringify(
      entries.map((e) => serializeValue(e.value))
    )
  }, [entries])

  const getQueryPayload = React.useCallback(() => buildQueryPayload(entries), [entries])

  return {
    entries,
    getFilteredRows,
    getQueryPayload,
    isFiltered,
    reset,
    signature,
  }
}

/* -------------------------- Helpers & Predicates -------------------------- */

function getCellValue<T>(
  row: T,
  spec: FilterSpec<T, any>,
  resolver?: (id: string) => ((row: T) => unknown) | undefined
): unknown {
  if (spec.getValue) return spec.getValue(row)
  if (resolver) {
    const acc = resolver(spec.id)
    if (acc) return acc(row)
  }
  return undefined
}

function includesIgnoreCase(haystack: string, needle: string): boolean {
  // Ensure both values are strings and handle null/undefined cases
  const haystackStr = typeof haystack === 'string' ? haystack : String(haystack || '')
  const needleStr = typeof needle === 'string' ? needle : String(needle || '')
  
  return haystackStr.toLowerCase().includes(needleStr.toLowerCase())
}

function normalizeToEndOfDay(d?: Date): Date | undefined {
  if (!d) return undefined
  const out = new Date(d)
  out.setHours(23, 59, 59, 999)
  return out
}

function defaultPredicateForType<T>(type: FilterType, spec?: FilterSpec<T, any>) {
  switch (type) {
    case 'text':
      return (row: T, value: string, { getValue }: PredicateHelpers<T>) => {
        if (!value) return true
        const cell = spec ? getValue(row, spec) : undefined
        if (cell == null) return false
        return includesIgnoreCase(String(cell), value)
      }

    case 'dateRange':
      return (row: T, value: DateRange, { getValue }: PredicateHelpers<T>) => {
        if (!value?.from) return true
        const cell = spec ? getValue(row, spec) : undefined
        if (!cell) return false
        const t = Date.parse(String(cell))
        if (Number.isNaN(t)) return false
        const ts = new Date(t)
        if (ts < value.from) return false
        const to = normalizeToEndOfDay(value.to)
        if (to && ts > to) return false
        return true
      }

    case 'numberRange':
    case 'geoRange':
      return (row: T, value: [number, number], { getValue }: PredicateHelpers<T>) => {
        const [min, max] = value ?? []
        const cell = spec ? getValue(row, spec) : undefined
        if (cell == null) return false
        const num = Number(cell as any)
        if (Number.isNaN(num)) return false
        return num >= min && num <= max
      }

    case 'multiSelect':
      return (row: T, value: Set<string> | string[], { getValue }: PredicateHelpers<T>) => {
        const selected = value instanceof Set ? value : new Set(value ?? [])
        if (selected.size === 0) return true
        const cell = spec ? getValue(row, spec) : undefined
        if (cell == null) return false
        return selected.has(String(cell))
      }

    case 'arrayAny':
      return (row: T, value: Set<string> | string[], { getValue }: PredicateHelpers<T>) => {
        const selected = value instanceof Set ? value : new Set(value ?? [])
        if (selected.size === 0) return true
        const cell = spec ? getValue(row, spec) : undefined
        if (!Array.isArray(cell)) return false
        const cellSet = new Set((cell as any[]).map((x) => String(x)))
        for (const s of selected) {
          if (cellSet.has(s)) return true
        }
        return false
      }

    default:
      // should not happen; pass-through
      return () => true
  }
}

function autoDeriveOptions<T>(rows: T[], accessor: (row: T) => unknown): readonly string[] {
  const set = new Set<string>()
  for (const r of rows) {
    const v = accessor(r)
    if (Array.isArray(v)) {
      for (const item of v) {
        if (item !== undefined && item !== null && String(item).length > 0) {
          set.add(String(item))
        }
      }
    } else if (v !== undefined && v !== null && String(v).length > 0) {
      set.add(String(v))
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b))
}

function autoDeriveBounds<T>(rows: T[], accessor: (row: T) => unknown): { min: number; max: number } {
  let min = Number.POSITIVE_INFINITY
  let max = Number.NEGATIVE_INFINITY
  for (const r of rows) {
    const v = accessor(r)
    if (typeof v === 'number' && !Number.isNaN(v)) {
      if (v < min) min = v
      if (v > max) max = v
    } else if (v != null) {
      const n = Number(v as any)
      if (!Number.isNaN(n)) {
        if (n < min) min = n
        if (n > max) max = n
      }
    }
  }
  if (min === Number.POSITIVE_INFINITY || max === Number.NEGATIVE_INFINITY) {
    min = 0
    max = 0
  }
  return { min, max }
}

function cloneDefault<V>(v: V): V {
  // Shallow clone for Set/Array/objects where needed
  if (v instanceof Set) return new Set(Array.from(v)) as any
  if (Array.isArray(v)) return [...v] as any
  if (typeof v === 'object' && v !== null) return { ...(v as any) }
  return v
}

function isDefaultValue<V>(value: V, def: V): boolean {
  if (value instanceof Set && def instanceof Set) {
    return value.size === def.size && [...value].every((x) => (def as Set<any>).has(x))
  }
  if (Array.isArray(value) && Array.isArray(def)) {
    if (value.length !== def.length) return false
    for (let i = 0; i < value.length; i++) {
      if (value[i] !== def[i]) return false
    }
    return true
  }
  if (typeof value === 'object' && value !== null && typeof def === 'object' && def !== null) {
    // special-case DateRange-like objects
    const v: any = value
    const d: any = def
    if ('from' in v || 'to' in v || 'from' in d || 'to' in d) {
      const vf = v.from ? new Date(v.from).getTime() : undefined
      const vt = v.to ? new Date(v.to).getTime() : undefined
      const df = d.from ? new Date(d.from).getTime() : undefined
      const dt = d.to ? new Date(d.to).getTime() : undefined
      return vf === df && vt === dt
    }
  }
  return value === def
}

function serializeValue<V>(value: V): unknown {
  if (value instanceof Set) return Array.from(value).sort()
  if (value instanceof Date) return value.toISOString()
  if (Array.isArray(value)) return value
  if (typeof value === 'object' && value !== null) {
    // DateRange or plain object
    const v: any = value
    if ('from' in v || 'to' in v) {
      return {
        from: v.from ? new Date(v.from).toISOString() : undefined,
        to: v.to ? new Date(v.to).toISOString() : undefined,
      }
    }
    return value
  }
  return value
}

interface QueryArtifact {
  filter?: ProjectSearchFilter
  clause?: Record<string, unknown>
}

function buildQueryPayload<T>(entries: FilterEntry<T, any>[]): FilterQueryPayload {
  const filters: ProjectSearchFilter[] = []
  const clauses: Array<Record<string, unknown>> = []
  entries.forEach((entry) => {
    const artifact = buildQueryArtifact(entry)
    if (!artifact) return
    if (artifact.filter) filters.push(artifact.filter)
    if (artifact.clause) clauses.push(artifact.clause)
  })
  return { filters, clauses }
}

function buildQueryArtifact<T>(entry: FilterEntry<T, any>): QueryArtifact | null {
  const { spec, value } = entry
  const query = spec.query
  if (!query) return null
  if (isDefaultValue(value, spec.defaultValue)) return null

  switch (query.kind) {
    case 'term': {
      const formatted = (query.transform ? query.transform(value) : (value as QueryPrimitive | null)) ?? null
      if (formatted === null || formatted === undefined) return null
      if (typeof formatted === 'string' && formatted.trim() === '') return null
      return {
        filter: {
          field: query.field,
          values: formatted,
          keyword: query.keyword !== false,
        },
      }
    }
    case 'terms': {
      let formatted: QueryPrimitive[] | undefined
      if (query.transform) {
        formatted = query.transform(value)
      } else if (value instanceof Set) {
        formatted = Array.from(value as Set<QueryPrimitive>)
      } else if (Array.isArray(value)) {
        formatted = value as QueryPrimitive[]
      }
      formatted = formatted?.filter((item) => {
        if (item === null || item === undefined) return false
        if (typeof item === 'string' && item.trim() === '') return false
        return true
      })
      if (!formatted || formatted.length === 0) return null
      return {
        filter: {
          field: query.field,
          values: formatted,
          mode: 'or',
          keyword: query.keyword !== false,
        },
      }
    }
    case 'wildcard': {
      const raw = (query.transform ? query.transform(value) : String(value ?? '')) ?? ''
      const term = typeof raw === 'string' ? raw.trim() : String(raw)
      if (!term) return null
      const field = resolveQueryFieldName(query)
      return {
        clause: {
          wildcard: {
            [field]: {
              value: `*${escapeWildcard(term)}*`,
              case_insensitive: true,
            },
          },
        },
      }
    }
    case 'dateRange': {
      const clause = buildDateRangeClause(value as DateRange | undefined)
      if (!clause) return null
      return {
        clause: {
          range: {
            [query.field]: clause,
          },
        },
      }
    }
    case 'numberRange': {
      const clause = buildNumericRangeClause(value as [number, number] | undefined)
      if (!clause) return null
      return {
        clause: {
          range: {
            [query.field]: clause,
          },
        },
      }
    }
    case 'geoRange': {
      const clause = buildNumericRangeClause(value as [number, number] | undefined)
      if (!clause) return null
      return {
        clause: {
          range: {
            [query.field]: clause,
          },
        },
      }
    }
    default:
      return null
  }
}

function escapeWildcard(value: string): string {
  return value.replace(/([\\+\-!(){}\[\]^"~?:\/]|&&|\|\|)/g, '\\$1')
}

function resolveQueryFieldName(config: FilterQueryConfig<any>): string {
  if (config.keyword === false) return config.field
  if (config.field.includes('.')) return config.field
  return `${config.field}.keyword`
}

function buildDateRangeClause(range?: DateRange): Record<string, string> | null {
  if (!range?.from && !range?.to) return null
  const clause: Record<string, string> = {}
  if (range.from) clause.gte = new Date(range.from).toISOString()
  if (range.to) {
    const end = normalizeToEndOfDay(range.to)
    clause.lte = end ? end.toISOString() : new Date(range.to).toISOString()
  }
  return clause
}

function buildNumericRangeClause(range?: [number, number]): Record<string, number> | null {
  if (!range || range.length < 2) return null
  const [min, max] = range
  const clause: Record<string, number> = {}
  if (typeof min === 'number' && !Number.isNaN(min)) {
    clause.gte = min
  }
  if (typeof max === 'number' && !Number.isNaN(max)) {
    clause.lte = max
  }
  if (Object.keys(clause).length === 0) return null
  return clause
}
