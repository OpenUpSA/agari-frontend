import * as React from 'react'
import type { PathogenRow } from './types'
import { pathogenColumns } from './columns'
import { pathogenFilters } from './filters'
import { useFilterRegistry } from '@/components/custom/grid/filters/registry'
import { GridToolbar } from '@/components/custom/grid/GridToolbar'
import { DataGrid } from '@/components/custom/grid/DataGrid'

export interface PathogenGridProps {
  rows: PathogenRow[]
  loading?: boolean
  pageSize?: number
}

/**
 * PathogenGrid replicates the prototype UX:
 * - Column Manager for selecting visible columns (grouped, searchable)
 * - Filters toolbar only shows controls for currently visible columns (gated)
 * - Default visible columns curated to a small, high-signal set (rest hidden by default)
 */
export function PathogenGrid({ rows, loading = false, pageSize = 10 }: PathogenGridProps) {
  const columns = React.useMemo(() => pathogenColumns(), [])
  const specs = React.useMemo(() => pathogenFilters(), [])
  const registry = useFilterRegistry<PathogenRow>(rows, specs)
  const [visibility, setVisibility] = React.useState<Record<string, boolean>>({})
  const filtered = React.useMemo(() => registry.getFilteredRows(rows, visibility), [registry, rows, visibility])

  // Default visibility derived from column metadata (hiddenByDefault)
  const defaultVisibility = React.useMemo(() => {
    const rec: Record<string, boolean> = {}
    columns.forEach((c) => {
      rec[c.id] = c.hiddenByDefault ? false : true
    })
    return rec
  }, [columns])

  // Initialize visibility from defaults (and update if column set changes)
  React.useEffect(() => {
    setVisibility(defaultVisibility)
  }, [defaultVisibility])

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <GridToolbar
          registry={registry}
          columns={columns}
          columnVisibility={visibility}
        />
      </div>

      {loading ? (
        <div className="text-sm text-gray-600 dark:text-gray-300">Loading samples…</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-md border border-dashed border-gray-300 p-6 text-center text-sm text-gray-600 dark:border-gray-700 dark:text-gray-300">
          No results.
        </div>
      ) : (
        <DataGrid<PathogenRow>
          rows={filtered}
          columns={columns}
          getRowId={(r) => r.sampleId}
          options={{ initialSort: { columnId: 'collectionDate', direction: 'desc' }, initialPageSize: pageSize }}
          showRowSelection={false}
          showDownload={false}
          resetSignal={registry.signature}
          columnVisibility={visibility}
          setColumnVisibility={setVisibility}
          defaultColumnVisibility={defaultVisibility}
        />
      )}
    </div>
  )
}