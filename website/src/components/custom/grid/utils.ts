import type { ColumnDef } from './useDataGrid'

type Align = 'left' | 'right' | 'center'

export type ColumnOptions<T> = Partial<
  Pick<ColumnDef<T>, 'sortable' | 'sortType' | 'headerClassName' | 'cellClassName' | 'renderCell' | 'hiddenByDefault' | 'showByDefault' | 'group'>
> & {
  align?: Align
}

/**
 * Title-case a key like "createdAt" -> "Created At"
 */
function toTitleCase(s: string) {
  const withSpaces = s.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ')
  return withSpaces.charAt(0).toUpperCase() + withSpaces.slice(1)
}

function applyAlign<T>(opts?: ColumnOptions<T>): ColumnOptions<T> {
  if (!opts?.align) return opts ?? {}
  const map: Record<Align, string> = {
    left: 'text-left',
    right: 'text-right',
    center: 'text-center',
  }
  const cls = map[opts.align]
  return {
    ...opts,
    headerClassName: [opts.headerClassName, cls].filter(Boolean).join(' ').trim(),
    cellClassName: [opts.cellClassName, cls].filter(Boolean).join(' ').trim(),
  }
}

function baseCol<T>(id: string, header?: string, opts?: ColumnOptions<T>): Omit<ColumnDef<T>, 'key' | 'accessor'> {
  const o = applyAlign(opts)
  return {
    id,
    header: header ?? toTitleCase(id),
    sortable: o?.sortable ?? true,
    sortType: o?.sortType,
    headerClassName: o?.headerClassName,
    cellClassName: o?.cellClassName,
    renderCell: o?.renderCell,
    hiddenByDefault: o?.hiddenByDefault,
    showByDefault: o?.showByDefault,
    group: o?.group,
  }
}

/**
 * Column for a direct key on the row.
 */
export function keyCol<T>(key: keyof T, header?: string, opts?: ColumnOptions<T>): ColumnDef<T> {
  const id = String(key)
  return {
    ...baseCol<T>(id, header, opts),
    key,
  }
}

/**
 * Column with an accessor function.
 */
export function accCol<T>(
  id: string,
  header: string | undefined,
  accessor: (row: T) => unknown,
  opts?: ColumnOptions<T>
): ColumnDef<T> {
  return {
    ...baseCol<T>(id, header, opts),
    accessor,
  }
}

/**
 * Convenience typed creators setting sortType defaults.
 */
export function textCol<T>(key: keyof T, header?: string, opts?: ColumnOptions<T>): ColumnDef<T> {
  return keyCol<T>(key, header, { sortType: 'text', ...opts })
}
export function numberCol<T>(key: keyof T, header?: string, opts?: ColumnOptions<T>): ColumnDef<T> {
  return keyCol<T>(key, header, { sortType: 'number', ...opts })
}
export function dateCol<T>(key: keyof T, header?: string, opts?: ColumnOptions<T>): ColumnDef<T> {
  return keyCol<T>(key, header, { sortType: 'date', ...opts })
}

/**
 * Tiny DSL export for even shorter call-sites.
 * Example:
 *   c.text<Row>('name')
 *   c.date<Row>('createdAt', 'Uploaded')
 *   c.acc<Row>('actions', 'Actions', r => r.id, { align: 'right', renderCell: ... })
 */
export const c = {
  key: keyCol,
  text: textCol,
  number: numberCol,
  date: dateCol,
  acc: accCol,
}