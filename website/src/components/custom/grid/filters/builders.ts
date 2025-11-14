import type {
  DateRange,
  FilterSpec,
  FilterQueryConfig,
  FilterOptionSource,
  FilterBoundsSource,
} from './registry'

/**
 * Tiny DSL for building FilterSpec objects with minimal boilerplate.
 * All builders accept an id (typically the column id) and optional accessor getValue(row).
 * If getValue is omitted, the registry may resolve a column accessor by id.
 */

export type TextSpecOptions<T> = {
  getValue?: (row: T) => unknown
  gateByColumnVisibility?: boolean
  query?: FilterQueryConfig<string>
}
export function text<T>(id: string, opts: TextSpecOptions<T> = {}): FilterSpec<T, string> {
  return {
    id,
    type: 'text',
    getValue: opts.getValue,
    defaultValue: '',
    gateByColumnVisibility: opts.gateByColumnVisibility ?? true,
    query: opts.query ?? { kind: 'wildcard', field: id },
  }
}

export type DateRangeSpecOptions<T> = {
  getValue?: (row: T) => unknown
  gateByColumnVisibility?: boolean
  query?: FilterQueryConfig<DateRange | undefined>
}
export function dateRange<T>(id: string, opts: DateRangeSpecOptions<T> = {}): FilterSpec<T, DateRange | undefined> {
  return {
    id,
    type: 'dateRange',
    getValue: opts.getValue,
    defaultValue: undefined,
    gateByColumnVisibility: opts.gateByColumnVisibility ?? true,
    query: opts.query ?? { kind: 'dateRange', field: id },
  }
}

export type NumberRangeBounds = { min: number; max: number }
export type NumberRangeSpecOptions<T> = {
  getValue?: (row: T) => unknown
  /**
   * Optional bounds provider; if omitted, registry will auto-derive from rows.
   */
  getBounds?: (rows: T[]) => NumberRangeBounds
  gateByColumnVisibility?: boolean
  query?: FilterQueryConfig<[number, number]>
  boundsSource?: FilterBoundsSource
}
/**
 * Note: defaultValue here is only a placeholder; registry will provide `entry.bounds`
 * and UI/tooling should prefer using bounds for reset semantics (prototype parity).
 */
export function numberRange<T>(id: string, opts: NumberRangeSpecOptions<T> = {}): FilterSpec<T, [number, number]> {
  return {
    id,
    type: 'numberRange',
    getValue: opts.getValue,
    getBounds: opts.getBounds,
    defaultValue: [0, 0],
    gateByColumnVisibility: opts.gateByColumnVisibility ?? true,
    query: opts.query ?? { kind: 'numberRange', field: id, keyword: false },
    boundsSource: opts.boundsSource ?? { type: 'stats', field: id },
  }
}

export type MultiSelectSpecOptions<T> = {
  getValue?: (row: T) => unknown
  /**
   * Provide static options or a provider; when both provided, provider wins.
   */
  options?: readonly string[]
  getOptions?: (rows: T[]) => readonly string[]
  gateByColumnVisibility?: boolean
  query?: FilterQueryConfig<Set<string>>
  optionSource?: FilterOptionSource
}
/**
 * Multi-select against scalar cells (exact match).
 * Value type uses Set<string> for efficient checks.
 */
export function multiSelect<T>(id: string, opts: MultiSelectSpecOptions<T> = {}): FilterSpec<T, Set<string>> {
  const spec: FilterSpec<T, Set<string>> = {
    id,
    type: 'multiSelect',
    getValue: opts.getValue,
    defaultValue: new Set<string>(),
    gateByColumnVisibility: opts.gateByColumnVisibility ?? true,
    query: opts.query ?? { kind: 'terms', field: id },
    optionSource: opts.optionSource ?? { type: 'aggregation', field: id },
  }
  if (opts.getOptions) {
    spec.getOptions = opts.getOptions
  } else if (opts.options) {
    const stable = [...opts.options]
    spec.getOptions = () => stable
  }
  return spec
}

export type ArrayAnySpecOptions<T> = {
  getValue?: (row: T) => unknown
  options?: readonly string[]
  getOptions?: (rows: T[]) => readonly string[]
  gateByColumnVisibility?: boolean
  query?: FilterQueryConfig<Set<string>>
  optionSource?: FilterOptionSource
}
/**
 * Multi-select against array cells (ANY-of semantics).
 */
export function arrayAny<T>(id: string, opts: ArrayAnySpecOptions<T> = {}): FilterSpec<T, Set<string>> {
  const spec: FilterSpec<T, Set<string>> = {
    id,
    type: 'arrayAny',
    getValue: opts.getValue,
    defaultValue: new Set<string>(),
    gateByColumnVisibility: opts.gateByColumnVisibility ?? true,
    query: opts.query ?? { kind: 'terms', field: id },
    optionSource: opts.optionSource ?? { type: 'aggregation', field: id },
  }
  if (opts.getOptions) {
    spec.getOptions = opts.getOptions
  } else if (opts.options) {
    const stable = [...opts.options]
    spec.getOptions = () => stable
  }
  return spec
}

export type GeoRangeSpecOptions<T> = {
  getValue?: (row: T) => unknown
  /**
   * Provide bounds or a provider. For latitude/longitude,
   * defaults commonly are [-90, 90] and [-180, 180].
   */
  bounds?: NumberRangeBounds
  getBounds?: (rows: T[]) => NumberRangeBounds
  gateByColumnVisibility?: boolean
  query?: FilterQueryConfig<[number, number]>
  boundsSource?: FilterBoundsSource
}
export function geoRange<T>(id: string, opts: GeoRangeSpecOptions<T> = {}): FilterSpec<T, [number, number]> {
  const spec: FilterSpec<T, [number, number]> = {
    id,
    type: 'geoRange',
    getValue: opts.getValue,
    defaultValue: [0, 0],
    gateByColumnVisibility: opts.gateByColumnVisibility ?? true,
    query: opts.query ?? { kind: 'geoRange', field: id },
    boundsSource: opts.boundsSource ?? { type: 'stats', field: id },
  }
  if (opts.getBounds) {
    spec.getBounds = opts.getBounds
  } else if (opts.bounds) {
    const { min, max } = opts.bounds
    spec.getBounds = () => ({ min, max })
  }
  return spec
}

/**
 * Bundle for ergonomic imports:
 *   import { f } from '@/components/custom/grid/filters/builders'
 *   const specs = [
 *     f.text<Row>('name'),
 *     f.dateRange<Row>('collectionDate'),
 *     f.numberRange<Row>('n50'),
 *     f.multiSelect<Row>('status', { options: ['ready','failed','published','processing'] }),
 *     f.arrayAny<Row>('resistanceGenes'),
 *     f.geoRange<Row>('latitude', { bounds: { min: -90, max: 90 } }),
 *   ]
 */
export const f = {
  text,
  dateRange,
  numberRange,
  multiSelect,
  arrayAny,
  geoRange,
}
