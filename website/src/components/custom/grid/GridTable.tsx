import * as React from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import { ArrowUpDown } from 'lucide-react'
import type { ColumnDef, SortDirection } from './useDataGrid'

type Primitive = string | number | boolean | null | undefined

export interface DataGridSorting {
  columnId: string
  direction: SortDirection
}

export interface GridTableProps<T> {
  rows: T[]
  columns: ColumnDef<T>[]
  getRowId: (row: T) => string
  showRowSelection?: boolean
  selection: Record<string, boolean>
  headerCheckboxState: boolean | 'indeterminate'
  onToggleAll: (checked: boolean) => void
  onToggleRow: (row: T, checked: boolean) => void
  sorting?: DataGridSorting | null
  onSortRequest?: (columnId: string) => void
  emptyState?: React.ReactNode
  loading?: boolean
  columnWidths?: Record<string, number>
  onColumnWidthMeasured?: (columnId: string, width: number) => void
}

export function GridTable<T>({
  rows,
  columns,
  getRowId,
  showRowSelection = false,
  selection,
  headerCheckboxState,
  onToggleAll,
  onToggleRow,
  sorting,
  onSortRequest,
  emptyState,
  loading = false,
  columnWidths,
  onColumnWidthMeasured,
}: GridTableProps<T>) {
  const hasRows = rows.length > 0
  const showSkeletons = loading && hasRows
  const tableRef = React.useRef<HTMLTableElement>(null)

  React.useLayoutEffect(() => {
    if (!tableRef.current || !onColumnWidthMeasured || loading || !hasRows) return
    const table = tableRef.current
    columns.forEach((col) => {
      const cells = table.querySelectorAll<HTMLTableCellElement>(`td[data-column-id="${col.id}"]`)
      let maxWidth = 0
      cells.forEach((cell) => {
        const width = cell.getBoundingClientRect().width
        if (!width) return
        const styles = window.getComputedStyle(cell)
        const paddingLeft = parseFloat(styles.paddingLeft || '0')
        const paddingRight = parseFloat(styles.paddingRight || '0')
        const contentWidth = Math.max(width - paddingLeft - paddingRight, 0)
        if (contentWidth > maxWidth) maxWidth = contentWidth
      })
      if (maxWidth > 0) {
        onColumnWidthMeasured(col.id, Math.ceil(maxWidth))
      }
    })
  }, [columns, rows, loading, hasRows, onColumnWidthMeasured])

  return (
    <div
      className="overflow-x-auto"
      style={{
        scrollbarWidth: 'thin',
        scrollbarColor: '#e5e7eb #f9fafb',
      }}
    >
      <table ref={tableRef} className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
        <thead>
          <tr className="bg-white dark:bg-slate-900">
            {showRowSelection && (
              <Th className="w-12">
                <Checkbox
                  checked={headerCheckboxState}
                  onCheckedChange={(value) => onToggleAll(Boolean(value))}
                  aria-label="Select all rows on this page"
                  disabled={loading}
                  className="data-[state=checked]:bg-green-800 data-[state=checked]:border-green-800 data-[state=checked]:text-white"
                />
              </Th>
            )}
            {columns.map((col) => {
              const isSortable = !!col.sortable
              const isActive = sorting?.columnId === col.id
              return (
                <Th
                  key={`header-${col.id}`}
                  className={`${isSortable ? 'cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800/50' : ''} ${col.headerClassName ?? ''}`}
                  onClick={() => isSortable && onSortRequest?.(col.id)}
                >
                  <div className="flex items-start gap-2">
                    <span className="whitespace-normal break-words leading-tight">{col.header}</span>
                    {isSortable && (
                      <ArrowUpDown
                        className={`h-4 w-4 flex-shrink-0 ${isActive ? 'text-gray-900 dark:text-gray-100' : 'text-gray-400'}`}
                      />
                    )}
                  </div>
                </Th>
              )
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-800 bg-white dark:bg-slate-900">
          {!hasRows ? (
            <tr>
              <Td colSpan={(showRowSelection ? 1 : 0) + columns.length} className="h-24 text-center">
                {emptyState ?? 'No results.'}
              </Td>
            </tr>
          ) : (
            rows.map((row) => {
              const id = getRowId(row)
              return (
                <tr key={id}>
                  {showRowSelection && (
                    <Td>
                      <Checkbox
                        checked={!!selection[id]}
                        onCheckedChange={(value) => onToggleRow(row, Boolean(value))}
                        aria-label={`Select row ${id}`}
                        disabled={loading}
                        className="data-[state=checked]:bg-green-800 data-[state=checked]:border-green-800 data-[state=checked]:text-white"
                      />
                    </Td>
                  )}
                  {columns.map((col) => {
                    const cellValue = showSkeletons ? undefined : resolveCellValue(row, col)
                    const skeletonWidth = columnWidths?.[col.id]
                    return (
                      <Td key={`${id}-${col.id}`} className={col.cellClassName} columnId={col.id}>
                        {showSkeletons ? (
                          <Skeleton
                            className="h-4 w-full max-w-[240px]"
                            style={
                              skeletonWidth
                                ? { width: `${Math.ceil(skeletonWidth)}px`, maxWidth: '100%', boxSizing: 'border-box' }
                                : undefined
                            }
                          />
                        ) : (
                          renderCell(row, cellValue, col)
                        )}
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
  )
}

function Th({
  children,
  className = '',
  onClick,
}: {
  children: React.ReactNode
  className?: string
  onClick?: () => void
}) {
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
  columnId,
}: {
  children: React.ReactNode
  className?: string
  colSpan?: number
  columnId?: string
}) {
  return (
    <td
      data-column-id={columnId}
      className={`px-4 py-3 h-[57px] align-middle text-sm ${className}`}
      colSpan={colSpan}
    >
      {children}
    </td>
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
        {value.map((v, index) => (
          <span
            key={String(v) + index}
            className="px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-800 rounded-lg dark:bg-gray-700 dark:text-gray-300"
          >
            {String(v)}
          </span>
        ))}
      </div>
    )
  }
  return <span className="truncate font-semibold">{String((value as Primitive) ?? '')}</span>
}
