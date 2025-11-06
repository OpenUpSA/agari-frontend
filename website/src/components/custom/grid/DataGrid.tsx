import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { ArrowUpDown, ChevronDown, Download, Search, X, Check } from 'lucide-react'
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { useDataGrid, type ColumnDef, type UseDataGridOptions } from './useDataGrid'

type Primitive = string | number | boolean | null | undefined

export interface DataGridProps<T> {
  rows: T[]
  columns: ColumnDef<T>[]
  getRowId: (row: T) => string

  options?: UseDataGridOptions<T>

  showRowSelection?: boolean
  showDownload?: boolean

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

/**
 * Minimal, format-agnostic data grid (no data fetching).
 * - Sorting (header click), pagination, optional row selection, optional download action.
 * - Visuals align to existing tables in production (plain table markup, shadcn buttons/selects).
 */
export function DataGrid<T>({
  rows,
  columns,
  getRowId,
  options,
  showRowSelection = false,
  showDownload = false,
  resetSignal,
  columnVisibility,
  setColumnVisibility,
  defaultColumnVisibility,
  onDownloadSelected,
  onRowsRendered,
}: DataGridProps<T>) {
  const grid = useDataGrid(rows, columns, options)

  // Selection keyed by row id
  const [selection, setSelection] = React.useState<Record<string, boolean>>({})

  // Column visibility (controlled or internal)
  const computedDefaultVisibility = React.useMemo(() => {
    if (defaultColumnVisibility) return defaultColumnVisibility
    const record: Record<string, boolean> = {}
    columns.forEach((c) => {
      record[c.id] = c.showByDefault === true
    })
    return record
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [columns])

  const [internalVisibility, setInternalVisibility] = React.useState<Record<string, boolean>>(computedDefaultVisibility)
  const effectiveVisibility = columnVisibility ?? internalVisibility
  const setEffectiveVisibility = setColumnVisibility ?? setInternalVisibility

  // Derived
  const pageRows = grid.paginatedRows
  const selectedIds = React.useMemo(() => Object.keys(selection).filter((k) => selection[k]), [selection])
  const selectedOnPageCount = React.useMemo(
    () => {
      if (!pageRows || !Array.isArray(pageRows)) return 0
      return pageRows.reduce((acc, r) => (selection[getRowId(r)] ? acc + 1 : acc), 0)
    },
    [pageRows, selection, getRowId]
  )
  const headerCheckboxState: boolean | 'indeterminate' =
    selectedOnPageCount === 0 ? false : selectedOnPageCount === pageRows.length ? true : 'indeterminate'

  React.useEffect(() => {
    onRowsRendered?.(pageRows)
  }, [pageRows, onRowsRendered])

  // Reset pagination to first page when resetSignal changes (e.g., filter changes)
  React.useEffect(() => {
    if (resetSignal !== undefined) {
      grid.setPagination((p) => ({ ...p, pageIndex: 0 }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetSignal])

  const handleHeaderCheckboxChange = (checked: boolean) => {
    const next = { ...selection }
    if (headerCheckboxState === true) {
      // unselect all on page
      pageRows.forEach((r) => {
        const id = getRowId(r)
        delete next[id]
      })
    } else {
      // select all on page
      pageRows.forEach((r) => {
        const id = getRowId(r)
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
      const selectedRows = rows.filter((r) => selection[getRowId(r)])
      const event = new CustomEvent('datagrid-selection-change', {
        detail: { selectedRows }
      })
      window.dispatchEvent(event)
    }
  }, [selection, rows, getRowId, showRowSelection])

  const handleDownload = () => {
    if (!onDownloadSelected) return
    if (selectedIds.length === 0) return
    const selectedRows = rows.filter((r) => selection[getRowId(r)])
    onDownloadSelected(selectedRows)
    // clear selection after export (parity with prototype)
    setSelection({})
  }

  const visibleColumns = React.useMemo(() => {
    const vis = effectiveVisibility
    if (!vis) return columns
    
    const filtered = columns.filter((c) => vis[c.id] === true)
    
    return filtered.sort((a, b) => {
      const isMandatoryA = a.showByDefault === true
      const isMandatoryB = b.showByDefault === true
      
      if (isMandatoryA && !isMandatoryB) return -1
      if (!isMandatoryA && isMandatoryB) return 1
      
      return 0
    })
  }, [columns, effectiveVisibility])

  return (
    <div className="space-y-4">
      <div className="rounded-md border border-gray-200 dark:border-gray-800">
        <div className="bg-white dark:bg-slate-900 px-4 py-3 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between gap-4">
          <div className="flex-shrink-0">
            <ColumnManager
              columns={columns}
              visibility={effectiveVisibility}
              setVisibility={setEffectiveVisibility}
              defaultVisibility={computedDefaultVisibility}
            />
          </div>
          {showDownload && (
            <div className="flex-shrink-0">
              <Button size="sm" className="bg-green-800 text-gray-50 hover:bg-green-800/90 dark:bg-green-700 dark:text-gray-50 dark:hover:bg-green-700/90" onClick={handleDownload} disabled={selectedIds.length === 0}>
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
            </div>
          )}
        </div>
        
        <div className="overflow-x-auto" style={{
          scrollbarWidth: 'thin',
          scrollbarColor: '#e5e7eb #f9fafb'
        }}>
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
          <thead>
            <tr className="bg-white dark:bg-slate-900">
              {showRowSelection && (
                <Th className="w-12">
                  <Checkbox
                    checked={headerCheckboxState}
                    onCheckedChange={(v) => handleHeaderCheckboxChange(Boolean(v))}
                    aria-label="Select all rows on this page"
                    className="data-[state=checked]:bg-green-800 data-[state=checked]:border-green-800 data-[state=checked]:text-white"
                  />
                </Th>
              )}
              {visibleColumns.map((col, index) => {
                const isSortable = !!col.sortable
                const isActive = grid.sorting?.columnId === col.id
                return (
                  <Th
                    key={`header-${col.id}-${index}`}
                    className={`${isSortable ? 'cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800/50' : ''} ${col.headerClassName ?? ''}`}
                    onClick={() => grid.handleSort(col.id, isSortable)}
                  >
                    <div className="flex items-start gap-2">
                      <span className="whitespace-normal break-words leading-tight">{col.header}</span>
                      {isSortable && (
                        <ArrowUpDown className={`h-4 w-4 flex-shrink-0 ${isActive ? 'text-gray-900 dark:text-gray-100' : 'text-gray-400'}`} />
                      )}
                    </div>
                  </Th>
                )
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800 bg-white dark:bg-slate-900">
            {pageRows.length === 0 ? (
              <tr>
                <Td colSpan={(showRowSelection ? 1 : 0) + visibleColumns.length} className="h-24 text-center">
                  No results.
                </Td>
              </tr>
            ) : (
              pageRows.map((row) => {
                const id = getRowId(row)
                return (
                  <tr key={id}>
                    {showRowSelection && (
                      <Td>
                        <Checkbox
                          checked={!!selection[id]}
                          onCheckedChange={(v) => handleRowCheckboxChange(row, Boolean(v))}
                          aria-label={`Select row ${id}`}
                          className="data-[state=checked]:bg-green-800 data-[state=checked]:border-green-800 data-[state=checked]:text-white"
                        />
                      </Td>
                    )}
                    {visibleColumns.map((col, colIndex) => {
                      const value = resolveCellValue(row, col)
                      return (
                        <Td key={`${id}-${col.id}-${colIndex}`} className={col.cellClassName}>
                          {renderCell(row, value, col)}
                        </Td>
                      )
                    })}
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
      </div>

      <div className="flex items-center justify-between">
        {showRowSelection ? (
          <div className="flex-1 text-sm text-gray-500 dark:text-gray-400">
            {selectedIds.length} of {rows.length} row(s) selected.
          </div>
        ) : (
          <div className="flex items-center space-x-2">
            <p className="text-sm font-medium">Rows per page</p>
            <Select
              value={`${grid.pagination.pageSize}`}
              onValueChange={(v) => grid.setPagination((p) => ({ ...p, pageSize: Number(v), pageIndex: 0 }))}
            >
              <SelectTrigger className="h-8 w-[70px]">
                <SelectValue placeholder={`${grid.pagination.pageSize}`} />
              </SelectTrigger>
              <SelectContent side="top">
                {[10, 25, 50].map((sz) => (
                  <SelectItem key={sz} value={`${sz}`}>
                    {sz}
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
              <Select
                value={`${grid.pagination.pageSize}`}
                onValueChange={(v) => grid.setPagination((p) => ({ ...p, pageSize: Number(v), pageIndex: 0 }))}
              >
                <SelectTrigger className="h-8 w-[70px]">
                  <SelectValue placeholder={`${grid.pagination.pageSize}`} />
                </SelectTrigger>
                <SelectContent side="top">
                  {[10, 25, 50].map((sz) => (
                    <SelectItem key={sz} value={`${sz}`}>
                      {sz}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="flex w-[120px] items-center justify-center text-sm font-medium">
            Page {grid.pagination.pageIndex + 1} of {grid.pageCount}
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => grid.setPagination((p) => ({ ...p, pageIndex: Math.max(0, p.pageIndex - 1) }))}
              disabled={grid.pagination.pageIndex === 0}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => grid.setPagination((p) => ({ ...p, pageIndex: Math.min(grid.pageCount - 1, p.pageIndex + 1) }))}
              disabled={grid.pagination.pageIndex >= grid.pageCount - 1}
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

function Th({ children, className = '', onClick }: { children: React.ReactNode; className?: string; onClick?: () => void }) {
  return (
    <th
      scope="col"
      onClick={onClick}
      className={`px-4 py-3 text-left text-xs font-semibold tracking-wide text-gray-600 dark:text-gray-300 ${className}`}
    >
      {children}
    </th>
  )
}

function Td({
  children,
  className = '',
  colSpan,
}: {
  children: React.ReactNode
  className?: string
  colSpan?: number
}) {
  return (
    <td className={`px-4 py-3 align-middle text-sm ${className}`} colSpan={colSpan}>
      {children}
    </td>
  )
}

function ColumnManager<T>({
  columns,
  visibility,
  setVisibility,
  defaultVisibility,
}: {
  columns: ColumnDef<T>[]
  visibility: Record<string, boolean>
  setVisibility: React.Dispatch<React.SetStateAction<Record<string, boolean>>>
  defaultVisibility: Record<string, boolean>
}) {
  const [query, setQuery] = React.useState('')

  const grouped = React.useMemo(() => {
    const m = new Map<string, ColumnDef<T>[]>()
    for (const col of columns) {
      const key = col.group ?? 'Columns'
      if (!m.has(key)) m.set(key, [])
      m.get(key)!.push(col)
    }
    
    const entries = Array.from(m.entries()).map(([k, arr]) => [
      k, 
      arr.sort((a, b) => {
        const isMandatoryA = a.showByDefault === true
        const isMandatoryB = b.showByDefault === true
        
        if (isMandatoryA && !isMandatoryB) return -1
        if (!isMandatoryA && isMandatoryB) return 1
        
        return String(a.header).localeCompare(String(b.header))
      })
    ] as const)
    entries.sort((a, b) => a[0].localeCompare(b[0]))
    return entries
  }, [columns])

  const lower = query.toLowerCase()

  const isNonDefaultVisibility = React.useMemo(() => {
    return Object.keys(defaultVisibility).some(
      (key) => visibility[key] !== defaultVisibility[key]
    )
  }, [visibility, defaultVisibility])

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm">
          Filter columns <ChevronDown className="ml-2 h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-[280px] sm:w-[400px] md:w-[600px] lg:w-[900px] max-w-[95vw] max-h-[80vh] p-0">
        <div 
          className="overflow-y-auto" 
          style={{ 
            maxHeight: '300px',
            minHeight: '200px',
            overflowY: 'auto'
          }}
        >
          <div className="p-3 sm:p-4 md:p-6 space-y-4 md:space-y-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search columns..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-10 bg-gray-50 border-gray-200"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 md:gap-x-8 gap-y-4 md:gap-y-6">
              {grouped.map(([groupTitle, cols]) => {
                const filtered = cols.filter((c) => String(c.header).toLowerCase().includes(lower))
                if (filtered.length === 0) return null
                
                return (
                  <div key={groupTitle} className="space-y-3">
                    <h3 className="font-semibold text-gray-900 text-sm">
                      {groupTitle}
                    </h3>
                    
                    <div className="space-y-3">
                      {filtered.map((col) => {
                        const isChecked = visibility[col.id] === true
                        
                        const handleToggle = (e: React.MouseEvent) => {
                          e.preventDefault()
                          e.stopPropagation()
                          setVisibility((prev) => ({ ...prev, [col.id]: !isChecked }))
                        }
                        
                        return (
                          <div
                            key={`${groupTitle}-${col.id}-${filtered.indexOf(col)}`}
                            className="flex items-center space-x-3 cursor-pointer group"
                            onClick={handleToggle}
                          >
                            <div 
                              className="relative w-4 h-4 rounded border-2 cursor-pointer transition-colors"
                              style={{
                                backgroundColor: isChecked ? '#166534' : 'white',
                                borderColor: isChecked ? '#166534' : '#d1d5db'
                              }}
                            >
                              {isChecked && (
                                <Check className="absolute h-4 w-4 text-white" style={{
                                  top: '-2px',
                                  left: '-2px',
                                  strokeWidth: '3'
                                }} />
                              )}
                            </div>
                            <span className="text-sm text-gray-700 group-hover:text-gray-900 font-medium">
                              {col.header}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
        
        <div className="flex-shrink-0 border-t border-gray-200 p-4 bg-white">
          <div className="text-center">
            <button
              onClick={() => setVisibility({ ...defaultVisibility })}
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 cursor-pointer transition-colors"
            >
              <X className="mr-2 h-4 w-4" />
              Reset to default
            </button>
          </div>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function resolveCellValue<T>(row: T, col: ColumnDef<T>): unknown {
  if (col.accessor) return col.accessor(row)
  if (col.key) return (row as any)[col.key]
  return undefined
}

function renderCell<T>(row: T, value: unknown, col: ColumnDef<T>): React.ReactNode {
  if (col.renderCell) return col.renderCell(row, value)
  if (Array.isArray(value)) {
    return (
      <div className="flex flex-wrap gap-1">
        {value.map((v, i) => (
          <span
            key={String(v) + i}
            className="px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-800 rounded-lg dark:bg-gray-700 dark:text-gray-300"
          >
            {String(v)}
          </span>
        ))}
      </div>
    )
  }
  return <span className="truncate font-semibold">{String(value as Primitive ?? '')}</span>
}
