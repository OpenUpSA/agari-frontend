import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Download } from 'lucide-react'
import { GridColumnManager } from './GridColumnManager'
import { GridTable, type DataGridSorting } from './GridTable'
import { useDataGrid, type ColumnDef, type UseDataGridOptions, type SortDirection } from './useDataGrid'

export type { DataGridSorting } from './GridTable'

export type DataGridMode = 'client' | 'server'

export interface GridPaginationState {
  pageIndex: number
  pageSize: number
}

export interface DataGridProps<T> {
  rows: T[]
  columns: ColumnDef<T>[]
  getRowId: (row: T) => string

  /**
   * Client mode (default) performs sorting + pagination locally (legacy behavior).
   * Server mode expects parent-provided pagination and sorting state.
   */
  mode?: DataGridMode

  /** Legacy client-mode options (initial sort/page size). */
  options?: UseDataGridOptions<T>

  /** Server-mode sorting */
  sorting?: DataGridSorting | null
  onSortingChange?: (next: DataGridSorting | null) => void

  /** Server-mode pagination */
  pagination?: GridPaginationState
  onPaginationChange?: (next: GridPaginationState) => void
  totalRows?: number
  pageCount?: number

  showRowSelection?: boolean
  showDownload?: boolean
  loading?: boolean
  emptyState?: React.ReactNode

  /**
   * Optional signal that, when changed, resets pagination to the first page.
   * Intended for filter toolbars to reset pages on filter changes without lifting pagination state.
   */
  resetSignal?: string

  /**
   * Column visibility (controlled). When provided, the grid will render only columns with value=true.
   */
  columnVisibility?: Record<string, boolean>

  /**
   * Setter for controlled columnVisibility. Also enables the built-in Column Manager UI.
   */
  setColumnVisibility?: React.Dispatch<React.SetStateAction<Record<string, boolean>>>

  /**
   * Default visibility used by the built-in Column Manager to reset columns.
   * When not provided, defaults to showing all columns whose hiddenByDefault !== true.
   */
  defaultColumnVisibility?: Record<string, boolean>

  onDownloadSelected?: (rows: T[]) => void
  onRowsRendered?: (rowsOnPage: T[]) => void
}

export function DataGrid<T>({
  rows,
  columns,
  getRowId,
  mode = 'client',
  options,
  sorting,
  onSortingChange,
  pagination,
  onPaginationChange,
  totalRows,
  pageCount,
  showRowSelection = false,
  showDownload = false,
  loading = false,
  emptyState,
  resetSignal,
  columnVisibility,
  setColumnVisibility,
  defaultColumnVisibility,
  onDownloadSelected,
  onRowsRendered,
}: DataGridProps<T>) {
  const clientGrid = useDataGrid(rows, columns, options)
  const isServerMode = mode === 'server'
  const [columnWidths, setColumnWidths] = React.useState<Record<string, number>>({})

  const [internalSorting, setInternalSorting] = React.useState<DataGridSorting | null>(
    options?.initialSort ?? null
  )

  // Column visibility (controlled or internal)
  const computedDefaultVisibility = React.useMemo(() => {
    if (defaultColumnVisibility) return defaultColumnVisibility
    const record: Record<string, boolean> = {}
    columns.forEach((c) => {
      record[c.id] = c.showByDefault === true
    })
    return record
  }, [columns, defaultColumnVisibility])

  const [internalVisibility, setInternalVisibility] = React.useState<Record<string, boolean>>(
    computedDefaultVisibility
  )
  const effectiveVisibility = columnVisibility ?? internalVisibility
  const setEffectiveVisibility = setColumnVisibility ?? setInternalVisibility

  const defaultServerPagination = React.useMemo(
    () => ({
      pageIndex: 0,
      pageSize: options?.initialPageSize ?? 10,
    }),
    [options?.initialPageSize]
  )

  const pageRows = isServerMode ? rows : clientGrid.paginatedRows
  const rowSetKey = React.useMemo(() => {
    if (!isServerMode) return undefined
    try {
      return rows.map((row) => getRowId(row)).join('|')
    } catch {
      return String(rows.length)
    }
  }, [isServerMode, rows, getRowId])
  const pageCountValue = React.useMemo(() => {
    if (isServerMode) {
      if (typeof pageCount === 'number') return pageCount
      const pag = pagination ?? defaultServerPagination
      const total = totalRows ?? rows.length
      return Math.max(1, Math.ceil(total / Math.max(pag.pageSize, 1)))
    }
    return clientGrid.pageCount
  }, [isServerMode, pageCount, pagination, defaultServerPagination, totalRows, rows.length, clientGrid.pageCount])

  const paginationState = isServerMode ? pagination ?? defaultServerPagination : clientGrid.pagination
  const [stablePageCount, setStablePageCount] = React.useState(pageCountValue)
  React.useEffect(() => {
    if (!loading) {
      setStablePageCount(pageCountValue)
    }
  }, [pageCountValue, loading])
  const effectivePageCount = loading ? stablePageCount : pageCountValue
  const setPaginationState = (updater: React.SetStateAction<GridPaginationState>) => {
    if (isServerMode) {
      if (!onPaginationChange) {
        console.warn('DataGrid: onPaginationChange is required in server mode')
        return
      }
      const next =
        typeof updater === 'function'
          ? (updater as (prev: GridPaginationState) => GridPaginationState)(paginationState)
          : updater
      onPaginationChange(next)
    } else {
      clientGrid.setPagination(
        updater as React.SetStateAction<{ pageIndex: number; pageSize: number }>
      )
    }
  }

  const sortingState = isServerMode ? sorting ?? internalSorting : clientGrid.sorting

  const setSortingState = (next: DataGridSorting | null) => {
    if (isServerMode) {
      if (onSortingChange) onSortingChange(next)
      else setInternalSorting(next)
    } else {
      clientGrid.setSorting(
        next as React.SetStateAction<{ columnId: string; direction: SortDirection } | null>
      )
    }
  }

  const handleSortRequest = (columnId: string) => {
    const current = sortingState
    if (!current || current.columnId !== columnId) {
      setSortingState({ columnId, direction: 'asc' })
    } else {
      const nextDirection: SortDirection = current.direction === 'asc' ? 'desc' : 'asc'
      setSortingState({ columnId, direction: nextDirection })
    }
    if (!isServerMode) {
      clientGrid.setPagination((prev) => ({ ...prev, pageIndex: 0 }))
    } else if (onPaginationChange) {
      onPaginationChange({ ...paginationState, pageIndex: 0 })
    }
  }

  const [selection, setSelection] = React.useState<Record<string, boolean>>({})
  React.useEffect(() => {
    if (mode === 'client') return
    // Keep selection state stable across mode switches
    setSelection((prev) => ({ ...prev }))
  }, [mode])

  const currentSelection = selection

  const selectedIds = React.useMemo(
    () => Object.keys(currentSelection).filter((key) => currentSelection[key]),
    [currentSelection]
  )

  const selectedOnPageCount = React.useMemo(() => {
    if (!Array.isArray(pageRows)) return 0
    return pageRows.reduce((acc, row) => (currentSelection[getRowId(row)] ? acc + 1 : acc), 0)
  }, [pageRows, currentSelection, getRowId])

  const headerCheckboxState: boolean | 'indeterminate' =
    selectedOnPageCount === 0 ? false : selectedOnPageCount === pageRows.length ? true : 'indeterminate'

  React.useEffect(() => {
    onRowsRendered?.(pageRows)
  }, [pageRows, onRowsRendered])

  const handleColumnWidthMeasured = React.useCallback((columnId: string, width: number) => {
    setColumnWidths((prev) => {
      const current = prev[columnId]
      if (typeof current === 'number' && current >= width) return prev
      return { ...prev, [columnId]: width }
    })
  }, [])

  // Reset handling intentionally omitted (parent should control in server mode).

  const handleHeaderCheckboxChange = (checked: boolean) => {
    const next = { ...currentSelection }
    if (headerCheckboxState === true) {
      pageRows.forEach((row) => {
        const id = getRowId(row)
        delete next[id]
      })
    } else {
      pageRows.forEach((row) => {
        const id = getRowId(row)
        next[id] = true
      })
    }
    setSelection(next)
  }

  const handleRowCheckboxChange = (row: T, checked: boolean) => {
    const id = getRowId(row)
    setSelection((prev) => {
      const next = { ...prev }
      if (checked) next[id] = true
      else delete next[id]
      return next
    })
  }

  React.useEffect(() => {
    if (showRowSelection) {
      const selectedRows = rows.filter((row) => currentSelection[getRowId(row)])
      const event = new CustomEvent('datagrid-selection-change', { detail: { selectedRows } })
      window.dispatchEvent(event)
    }
  }, [currentSelection, rows, getRowId, showRowSelection])

  const handleDownload = () => {
    if (!onDownloadSelected || selectedIds.length === 0) return
    const selectedRows = rows.filter((row) => currentSelection[getRowId(row)])
    onDownloadSelected(selectedRows)
    setSelection({})
  }

  const visibleColumns = React.useMemo(() => {
    const vis = effectiveVisibility
    if (!vis) return columns

    const filtered = columns.filter((col) => vis[col.id] === true)
    return filtered.sort((a, b) => {
      const aMandatory = a.showByDefault === true
      const bMandatory = b.showByDefault === true
      if (aMandatory && !bMandatory) return -1
      if (!aMandatory && bMandatory) return 1
      return 0
    })
  }, [columns, effectiveVisibility])

  const totalCountDisplay = isServerMode ? totalRows ?? rows.length : rows.length

  const handlePageSizeChange = (value: string) => {
    const size = Number(value)
    setPaginationState((prev) => ({ pageSize: size, pageIndex: 0 }))
  }

  const handlePageChange = (delta: number) => {
    setPaginationState((prev) => {
      const candidate = Math.max(prev.pageIndex + delta, 0)
      const upperBound = loading ? candidate : effectivePageCount - 1
      const nextIndex = Math.min(candidate, Math.max(upperBound, 0))
      return { ...prev, pageIndex: nextIndex }
    })
  }

  // console.log('pagerows', pageRows)

  return (
    <div className="space-y-4">
      <div className="rounded-md border border-gray-200 dark:border-gray-800">
        <div className="bg-white dark:bg-slate-900 px-4 py-3 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between gap-4">
          <div className="flex-shrink-0">
            <GridColumnManager
              columns={columns}
              visibility={effectiveVisibility}
              setVisibility={setEffectiveVisibility}
              defaultVisibility={computedDefaultVisibility}
            />
          </div>
          {showDownload && (
            <div className="flex-shrink-0">
              <Button
                size="sm"
                className="bg-green-800 text-gray-50 hover:bg-green-800/90 dark:bg-green-700 dark:text-gray-50 dark:hover:bg-green-700/90"
                onClick={handleDownload}
                disabled={selectedIds.length === 0}
              >
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
            </div>
          )}
        </div>

        <div>
          <GridTable
            key={rowSetKey}
            rows={pageRows}
            columns={visibleColumns}
            getRowId={getRowId}
            showRowSelection={showRowSelection}
            selection={currentSelection}
            headerCheckboxState={headerCheckboxState}
            onToggleAll={handleHeaderCheckboxChange}
            onToggleRow={handleRowCheckboxChange}
            sorting={sortingState}
            onSortRequest={handleSortRequest}
            emptyState={emptyState}
            loading={loading}
            columnWidths={columnWidths}
            onColumnWidthMeasured={handleColumnWidthMeasured}
          />
        </div>
      </div>

      <div className="flex items-center justify-between">
        {showRowSelection ? (
          <div className="flex-1 text-sm text-gray-500 dark:text-gray-400">
            {selectedIds.length} of {totalCountDisplay} row(s) selected.
          </div>
        ) : (
          <div className="flex items-center space-x-2">
            <p className="text-sm font-medium">Rows per page</p>
            <Select value={`${paginationState.pageSize}`} onValueChange={handlePageSizeChange}>
              <SelectTrigger className="h-8 w-[70px]">
                <SelectValue placeholder={`${paginationState.pageSize}`} />
              </SelectTrigger>
              <SelectContent side="top">
                {[10, 25, 50].map((size) => (
                  <SelectItem key={size} value={`${size}`}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        <div className="flex items-center space-x-6 lg:space-x-8">
          {showRowSelection && (
            <div className="flex items-center space-x-2">
              <p className="text-sm font-medium">Rows per page</p>
              <Select value={`${paginationState.pageSize}`} onValueChange={handlePageSizeChange}>
                <SelectTrigger className="h-8 w-[70px]">
                  <SelectValue placeholder={`${paginationState.pageSize}`} />
                </SelectTrigger>
                <SelectContent side="top">
                  {[10, 25, 50].map((size) => (
                    <SelectItem key={size} value={`${size}`}>
                      {size}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="flex w-[160px] items-center justify-center text-sm font-medium">
            Page {paginationState.pageIndex + 1} of {effectivePageCount}
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(-1)}
              disabled={paginationState.pageIndex === 0 || loading}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(1)}
              disabled={paginationState.pageIndex >= effectivePageCount - 1 || loading}
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
