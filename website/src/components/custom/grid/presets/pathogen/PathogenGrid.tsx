import * as React from 'react'
import { useFilterRegistry } from '@/components/custom/grid/filters/registry'
import { GridToolbar } from '@/components/custom/grid/GridToolbar'
import { DataGrid } from '@/components/custom/grid/DataGrid'
import { getColumnsForPathogen, getFiltersForPathogen } from '@/components/custom/grid/pathogenColumns/registry'
import type { PathogenType, PathogenCaseRow } from '@/components/custom/grid/pathogenColumns/types'
import { useFilterDataSources } from '@/hooks/useFilterDataSources'
import { usePathogenCasesData } from '@/hooks/usePathogenCasesData'

export interface PathogenGridProps {
  projectId?: string
  pathogenId?: string
  submissionId?: string
  rows?: PathogenCaseRow[]
  loading?: boolean
  pageSize?: number
  pathogenType: PathogenType
  showDownload?: boolean
  showRowSelection?: boolean
  publishedOnly?: boolean
}

/**
 * PathogenGrid replicates the prototype UX:
 * - Column Manager for selecting visible columns (grouped, searchable)
 * - Filters toolbar only shows controls for currently visible columns (gated)
 * - Default visible columns curated to a small, high-signal set (rest hidden by default)
 */
export function PathogenGrid({
  projectId,
  pathogenId,
  submissionId,
  rows,
  loading = false,
  pageSize = 25,
  pathogenType,
  showDownload = true,
  showRowSelection = false,
  publishedOnly = false,
}: PathogenGridProps) {
  const columns = React.useMemo(
    () => getColumnsForPathogen<PathogenCaseRow>(pathogenType),
    [pathogenType]
  )
  const specs = React.useMemo(
    () => getFiltersForPathogen<PathogenCaseRow>(pathogenType),
    [pathogenType]
  )

  const scope = React.useMemo(
    () => ({
      projectId,
      pathogenId,
      pathogenType,
      submissionId,
      publishedOnly,
    }),
    [projectId, pathogenId, pathogenType, submissionId, publishedOnly]
  )

  const hasClientRows = Array.isArray(rows) && rows.length > 0

  const { optionsById, boundsById } = useFilterDataSources<PathogenCaseRow>(
    specs,
    scope,
    !!projectId && !hasClientRows
  )

  const registry = useFilterRegistry<PathogenCaseRow>(hasClientRows && rows ? rows : [], specs, {
    resolveAccessorById: (id: string) => {
      const column = columns.find((c) => c.id === id)
      return column?.accessor || ((row) => (row as any)[id])
    },
    injectedOptions: hasClientRows ? undefined : optionsById,
    injectedBounds: hasClientRows ? undefined : boundsById,
  })
  const defaultVisibility = React.useMemo(() => {
    const rec: Record<string, boolean> = {}
    columns.forEach((c) => {
      rec[c.id] = c.showByDefault === true
    })
    return rec
  }, [columns])

  const [visibility, setVisibility] = React.useState<Record<string, boolean>>(() => defaultVisibility)

  const serverData = usePathogenCasesData({
    registry,
    columns,
    scope,
    enabled: !!projectId && !hasClientRows,
    initialPageSize: pageSize,
    initialSort: { columnId: 'sample_collection_date', direction: 'desc' },
  })

  const clientRows = React.useMemo(() => {
    if (!hasClientRows || !rows) return []
    return registry.getFilteredRows(rows, visibility)
  }, [hasClientRows, rows, registry, visibility])

  React.useEffect(() => {
    setVisibility(defaultVisibility)
  }, [defaultVisibility])

  const handleDownloadSelected = React.useCallback((selectedRows: PathogenCaseRow[]) => {
    if (selectedRows.length === 0) return

    const downloadCols = columns
    
    const headers = downloadCols.map(col => col.header).join('\t')
    const dataRows = selectedRows.map(row => {
      return downloadCols.map(col => {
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
    link.download = `agari_data_export_${new Date().toISOString().split('T')[0]}.tsv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  }, [columns])

  return (
    <div className="space-y-4 relative">
        <GridToolbar
          registry={registry}
          columns={columns}
          columnVisibility={visibility}
          setColumnVisibility={setVisibility}
        />

      {!projectId && !hasClientRows ? (
        <div className="text-sm text-gray-600 dark:text-gray-300">Project context missing.</div>
      ) : loading ? (
        <div className="text-sm text-gray-600 dark:text-gray-300">Loading samples…</div>
      ) : (hasClientRows ? clientRows.length === 0 : serverData.rows.length === 0) ? (
        <div className="rounded-md border border-dashed border-gray-300 p-6 text-center text-sm text-gray-600 dark:border-gray-700 dark:text-gray-300">
          {registry.isFiltered() ? 'No results match your filters.' : 'No results.'}
        </div>
      ) : (
        <DataGrid<PathogenCaseRow>
          mode={hasClientRows ? 'client' : 'server'}
          rows={hasClientRows ? clientRows : serverData.rows}
          columns={columns}
          getRowId={(r) => r.id}
          showRowSelection={showRowSelection}
          showDownload={showDownload}
          loading={hasClientRows ? loading : serverData.isFetching}
          sorting={hasClientRows ? undefined : serverData.sorting}
          onSortingChange={hasClientRows ? undefined : serverData.setSorting}
          pagination={hasClientRows ? undefined : serverData.pagination}
          onPaginationChange={hasClientRows ? undefined : serverData.setPagination}
          totalRows={hasClientRows ? rows?.length : serverData.total}
          pageCount={hasClientRows ? undefined : serverData.pageCount}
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
