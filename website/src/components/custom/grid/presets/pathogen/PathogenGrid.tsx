import * as React from 'react'
import { useFilterRegistry } from '@/components/custom/grid/filters/registry'
import { GridToolbar } from '@/components/custom/grid/GridToolbar'
import { DataGrid } from '@/components/custom/grid/DataGrid'
import { getColumnsForPathogen, getFiltersForPathogen } from '@/components/custom/grid/pathogenColumns/registry'
import type { PathogenType, PathogenCaseRow } from '@/components/custom/grid/pathogenColumns/types'

export interface PathogenGridProps {
  rows: PathogenCaseRow[]
  loading?: boolean
  pageSize?: number
  pathogenType: PathogenType
  showDownload?: boolean
  showRowSelection?: boolean
}

/**
 * PathogenGrid replicates the prototype UX:
 * - Column Manager for selecting visible columns (grouped, searchable)
 * - Filters toolbar only shows controls for currently visible columns (gated)
 * - Default visible columns curated to a small, high-signal set (rest hidden by default)
 */
export function PathogenGrid({ rows, loading = false, pageSize = 10, pathogenType, showDownload = true, showRowSelection = false }: PathogenGridProps) {
  const columns = React.useMemo(() => getColumnsForPathogen<PathogenCaseRow>(pathogenType), [pathogenType])
  const specs = React.useMemo(() => getFiltersForPathogen<PathogenCaseRow>(pathogenType), [pathogenType])
  const registry = useFilterRegistry<PathogenCaseRow>(rows, specs, {
    resolveAccessorById: (id: string) => {
      const column = columns.find(c => c.id === id)
      return column?.accessor || ((row) => (row as any)[id])
    }
  })
  const [visibility, setVisibility] = React.useState<Record<string, boolean>>({})
  const filtered = React.useMemo(() => registry.getFilteredRows(rows, visibility), [registry, rows, visibility])

  // Default visibility derived from column metadata (showByDefault)
  const defaultVisibility = React.useMemo(() => {
    const rec: Record<string, boolean> = {}
    columns.forEach((c) => {
      rec[c.id] = c.showByDefault === true
    })
    return rec
  }, [columns])

  // Initialize visibility from defaults (and update if column set changes)
  React.useEffect(() => {
    setVisibility(defaultVisibility)
  }, [defaultVisibility])

  const handleDownloadSelected = React.useCallback((selectedRows: PathogenCaseRow[]) => {
    if (selectedRows.length === 0) return

    const visibleCols = columns.filter(col => visibility[col.id] === true)
    
    const headers = visibleCols.map(col => col.header).join('\t')
    const dataRows = selectedRows.map(row => {
      return visibleCols.map(col => {
        let value: unknown
        if (col.accessor) {
          value = col.accessor(row)
        } else if (col.key) {
          value = (row as any)[col.key]
        } else {
          value = (row as any)[col.id]
        }
        
        if (Array.isArray(value)) {
          return value.join('; ')
        }
        if (value === null || value === undefined) {
          return ''
        }
        const str = String(value)
        return str.includes('\t') || str.includes('\n') || str.includes('"') 
          ? `"${str.replace(/"/g, '""')}"` 
          : str
      }).join('\t')
    })
    
    const csvContent = [headers, ...dataRows].join('\n')
    const blob = new Blob([csvContent], { type: 'text/tab-separated-values;charset=utf-8;' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `isolates-${new Date().toISOString().split('T')[0]}.tsv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  }, [columns, visibility])

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <GridToolbar
          registry={registry}
          columns={columns}
          columnVisibility={visibility}
          setColumnVisibility={setVisibility}
        />
      </div>

      {loading ? (
        <div className="text-sm text-gray-600 dark:text-gray-300">Loading samples…</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-md border border-dashed border-gray-300 p-6 text-center text-sm text-gray-600 dark:border-gray-700 dark:text-gray-300">
          No results.
        </div>
      ) : (
        <DataGrid<PathogenCaseRow>
          rows={filtered}
          columns={columns}
          getRowId={(r) => r.id}
          options={{ initialSort: { columnId: 'sample_collection_date', direction: 'desc' }, initialPageSize: pageSize }}
          showRowSelection={showRowSelection}
          showDownload={showDownload}
          onDownloadSelected={handleDownloadSelected}
          resetSignal={registry.signature}
          columnVisibility={visibility}
          setColumnVisibility={setVisibility}
          defaultColumnVisibility={defaultVisibility}
        />
      )}
    </div>
  )
}
