import * as React from 'react'
import { useFilterRegistry } from '@/components/custom/grid/filters/registry'
import { GridToolbar } from '@/components/custom/grid/GridToolbar'
import { DataGrid } from '@/components/custom/grid/DataGrid'
import { getColumnsForPathogen, getFiltersForPathogen } from '@/components/custom/grid/pathogenColumns/registry'
import type { PathogenType, PathogenCaseRow } from '@/components/custom/grid/pathogenColumns/types'
import { useFilterDataSources } from '@/hooks/useFilterDataSources'
import { usePathogenCasesData } from '@/hooks/usePathogenCasesData'
import { downloadIsolatesForRows } from '@/utils/downloadIsolates'
import { toast } from 'sonner'

export interface PathogenGridProps {
  projectId?: string
  pathogenId?: string
  submissionId?: string
  additionalMust?: Array<Record<string, unknown>>
  onDataChange?: (stats: { total: number; visible: number; loading: boolean }) => void
  rows?: PathogenCaseRow[]
  loading?: boolean
  pageSize?: number
  pathogenType: PathogenType
  showDownload?: boolean
  showRowSelection?: boolean
  publishedOnly?: boolean
  submissionOnly?: boolean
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
  additionalMust,
  onDataChange,
  rows,
  loading = false,
  pageSize = 25,
  pathogenType,
  showDownload = true,
  showRowSelection = false,
  publishedOnly = false,
  submissionOnly = false,
}: PathogenGridProps) {
  const columns = React.useMemo(
    () => getColumnsForPathogen<PathogenCaseRow>(pathogenType),
    [pathogenType]
  )
  const specs = React.useMemo(
    () => getFiltersForPathogen<PathogenCaseRow>(pathogenType),
    [pathogenType]
  )

  const effectiveProjectId = submissionOnly ? undefined : projectId
  const effectivePathogenId = submissionOnly ? undefined : pathogenId
  const hasServerScope = !!effectiveProjectId || !!effectivePathogenId || !!submissionId

  const scope = React.useMemo(
    () => ({
      projectId: effectiveProjectId,
      pathogenId: effectivePathogenId,
      pathogenType,
      submissionId,
      publishedOnly,
    }),
    [effectiveProjectId, effectivePathogenId, pathogenType, submissionId, publishedOnly]
  )

  const hasClientRows = Array.isArray(rows) && rows.length > 0

  const { optionsById, boundsById } = useFilterDataSources<PathogenCaseRow>(
    specs,
    scope,
    hasServerScope && !hasClientRows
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
  const [isDownloading, setIsDownloading] = React.useState(false)

  const serverData = usePathogenCasesData({
    registry,
    columns,
    scope,
    enabled: hasServerScope && !hasClientRows,
    initialPageSize: pageSize,
    initialSort: { columnId: 'sample_collection_date', direction: 'desc' },
    additionalMust,
  })

  const clientRows = React.useMemo(() => {
    if (!hasClientRows || !rows) return []
    return registry.getFilteredRows(rows, visibility)
  }, [hasClientRows, rows, registry, visibility])

  React.useEffect(() => {
    setVisibility(defaultVisibility)
  }, [defaultVisibility])

  React.useEffect(() => {
    if (!onDataChange) return
    const totalRows = hasClientRows ? (rows?.length ?? 0) : serverData.total
    const visibleRows = hasClientRows ? clientRows.length : serverData.total
    onDataChange({
      total: totalRows,
      visible: visibleRows,
      loading: hasClientRows ? loading : serverData.isFetching,
    })
  }, [
    onDataChange,
    hasClientRows,
    rows,
    clientRows.length,
    serverData.total,
    serverData.isFetching,
    loading,
  ])

  const handleDownloadSelected = React.useCallback(
    async (selectedRows: PathogenCaseRow[]) => {
      if (selectedRows.length === 0 || isDownloading) return
      try {
        setIsDownloading(true)
        const result = await downloadIsolatesForRows(selectedRows)
        if (result?.missingSequences?.length) {
          toast.warning('Download complete with warnings', {
            description: `${result.missingSequences.length} sequence(s) could not be found and were skipped.`,
          })
        }
      } catch (error) {
        console.error('Failed to download isolates', error)
        toast.error('Failed to download isolates')
      } finally {
        setIsDownloading(false)
      }
    },
    [isDownloading]
  )

  return (
    <div className="space-y-4 relative">
        <GridToolbar
          registry={registry}
          columns={columns}
          columnVisibility={visibility}
          setColumnVisibility={setVisibility}
        />

      {!hasServerScope && !hasClientRows ? (
        <div className="text-sm text-gray-600 dark:text-gray-300">Context missing for loading samples.</div>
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
