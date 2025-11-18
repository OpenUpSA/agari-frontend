import { useMemo, useState } from 'react'

export type SortDirection = 'asc' | 'desc'

export interface ColumnDef<T> {
  id: string
  header: string
  /**
   * Provide either `key` or `accessor` to read the cell value.
   * If both provided, `accessor` takes precedence.
   */
  key?: keyof T
  accessor?: (row: T) => unknown
  sortable?: boolean
  /**
   * Sorting hint; if omitted a best-effort inference is used.
   */
  sortType?: 'text' | 'number' | 'date'
  /**
   * Optional backend field id for server-driven sorting.
   */
  sortField?: string
  headerClassName?: string
  cellClassName?: string
  /**
   * Optional custom cell renderer. Receives the resolved cell value.
   */
  renderCell?: (row: T, value: unknown) => React.ReactNode
  /**
   * Optional column group label for column manager grouping.
   */
  group?: string
  /**
   * Whether the column should be hidden by default in the column manager.
   * DataGrid/parent may use this to initialize columnVisibility.
   */
  hiddenByDefault?: boolean
  showByDefault?: boolean
}

export interface UseDataGridOptions<T> {
  initialSort?: { columnId: string; direction: SortDirection }
  initialPageSize?: number
}

export interface UseDataGridResult<T> {
  sorting: { columnId: string; direction: SortDirection } | null
  setSorting: React.Dispatch<React.SetStateAction<{ columnId: string; direction: SortDirection } | null>>
  handleSort: (columnId: string, enabled?: boolean) => void

  pagination: { pageIndex: number; pageSize: number }
  setPagination: React.Dispatch<React.SetStateAction<{ pageIndex: number; pageSize: number }>>
  pageCount: number

  sortedRows: T[]
  paginatedRows: T[]
}

/**
 * Minimal, format-agnostic grid state: sorting + pagination and derived slices.
 * Consumers can pre-filter rows upstream, or extend this hook later with filter bindings.
 */
export function useDataGrid<T>(
  rows: T[],
  columns: ColumnDef<T>[],
  options: UseDataGridOptions<T> = {}
): UseDataGridResult<T> {
  const [sorting, setSorting] = useState<{ columnId: string; direction: SortDirection } | null>(
    options.initialSort ?? null
  )
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: options.initialPageSize ?? 10 })

  const columnMap = useMemo(() => {
    const map = new Map<string, ColumnDef<T>>()
    columns.forEach((c) => map.set(c.id, c))
    return map
  }, [columns])

  const sortedRows = useMemo(() => {
    if (!sorting) return rows

    const col = columnMap.get(sorting.columnId)
    if (!col) return rows

    const getVal = (r: T) => resolveCellValue(r, col)

    const cmp = (a: unknown, b: unknown) => compareValues(a, b, col.sortType)
    const next = [...rows].sort((ra, rb) => {
      const va = getVal(ra)
      const vb = getVal(rb)
      const base = cmp(va, vb)
      return sorting.direction === 'asc' ? base : -base
    })
    return next
  }, [rows, sorting, columnMap])

  const pageCount = Math.max(1, Math.ceil(sortedRows.length / pagination.pageSize))

  const paginatedRows = useMemo(() => {
    const start = pagination.pageIndex * pagination.pageSize
    const end = start + pagination.pageSize
    return sortedRows.slice(start, end)
  }, [sortedRows, pagination])

  const handleSort = (columnId: string, enabled = true) => {
    if (!enabled) return
    setSorting((prev) => {
      if (!prev || prev.columnId !== columnId) {
        return { columnId, direction: 'asc' }
      }
      return {
        columnId,
        direction: prev.direction === 'asc' ? 'desc' : 'asc',
      }
    })
    // Reset to first page after sort change to avoid empty pages
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }

  return {
    sorting,
    setSorting,
    handleSort,
    pagination,
    setPagination,
    pageCount,
    sortedRows,
    paginatedRows,
  }
}

function resolveCellValue<T>(row: T, col: ColumnDef<T>): unknown {
  if (col.accessor) return col.accessor(row)
  if (col.key) return (row as any)[col.key]
  return undefined
}

function compareValues(a: unknown, b: unknown, hint?: 'text' | 'number' | 'date'): number {
  // Nulls last
  const aNil = a === null || a === undefined
  const bNil = b === null || b === undefined
  if (aNil && bNil) return 0
  if (aNil) return 1
  if (bNil) return -1

  const type = hint ?? inferType(a, b)

  if (type === 'number') {
    const na = Number(a as any)
    const nb = Number(b as any)
    if (Number.isNaN(na) || Number.isNaN(nb)) return String(a).localeCompare(String(b))
    return na - nb
  }

  if (type === 'date') {
    const ta = Date.parse(String(a))
    const tb = Date.parse(String(b))
    if (Number.isNaN(ta) || Number.isNaN(tb)) return String(a).localeCompare(String(b))
    return ta - tb
  }

  // default text
  return String(a).localeCompare(String(b))
}

function inferType(a: unknown, b: unknown): 'text' | 'number' | 'date' {
  if (typeof a === 'number' && typeof b === 'number') return 'number'
  const ta = Date.parse(String(a))
  const tb = Date.parse(String(b))
  if (!Number.isNaN(ta) && !Number.isNaN(tb)) return 'date'
  return 'text'
}
