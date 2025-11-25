import * as React from 'react'
import { DataGrid } from '@/components/custom/grid/DataGrid'
import { useFilterRegistry } from '@/components/custom/grid/filters/registry'
import { GridToolbar } from '@/components/custom/grid/GridToolbar'
import { toast } from 'sonner'
import { EmptyState } from '../EmptyState'
import { LoadingState } from '../Spinner'
import { Database, FilterX } from 'lucide-react'
import { 
  getColumnsForPathogen,
  getFiltersForPathogen,
  isPathogenSupported,
  type PathogenType,
  type PathogenCaseRow
} from '@/components/custom/grid/pathogenColumns'
import { useFilterDataSources } from '@/hooks/useFilterDataSources'
import { usePathogenCasesData } from '@/hooks/usePathogenCasesData'
import { downloadIsolatesForRows } from '@/utils/downloadIsolates'

export interface PathogenPanelProps {
  pathogenSlug: string
  pathogenId?: string
  loading?: boolean
}

export function PathogenPanel({ pathogenSlug, pathogenId, loading = false }: PathogenPanelProps) {
  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-12 bg-gray-50 dark:bg-gray-800 rounded animate-pulse" />
        <LoadingState 
          message="Loading pathogen samples..." 
          size="lg" 
          color="primary" 
        />
      </div>
    )
  }

  const pathogenType: PathogenType = React.useMemo(() => {
    const slugToTypeMapping: Record<string, PathogenType> = {
      'cholera': 'cholera',
      'klebsiella': 'klebsiella',
      'klebsiella-pneumoniae': 'klebsiella',
      'covid-19': 'sarscov2',
      'sarscov2': 'sarscov2',
      'malaria-human': 'malaria_human',
      'malaria_human': 'malaria_human',
      'malaria-vector': 'malaria_vector',
      'malaria_vector': 'malaria_vector',
      'mpox': 'mpox',
    }
    
    return slugToTypeMapping[pathogenSlug] || pathogenSlug as PathogenType
  }, [pathogenSlug])
  
  const isSupported = isPathogenSupported(pathogenType)
  
  const columns = React.useMemo(() => {
    if (!isSupported) return []
    return getColumnsForPathogen(pathogenType)
  }, [pathogenType, isSupported])

  const filterSpecs = React.useMemo(() => {
    if (!isSupported) return []
    return getFiltersForPathogen(pathogenType)
  }, [pathogenType, isSupported])
  
  const scope = React.useMemo(
    () => ({
      pathogenId,
      pathogenType,
      publishedOnly: true,
    }),
    [pathogenId, pathogenType]
  )

  const { optionsById, boundsById } = useFilterDataSources<PathogenCaseRow>(filterSpecs, scope, !!pathogenId)

  const registry = useFilterRegistry<PathogenCaseRow>([], filterSpecs, {
    resolveAccessorById: (id: string) => (row: PathogenCaseRow) => (row as Record<string, unknown>)[id],
    injectedOptions: optionsById,
    injectedBounds: boundsById,
  })
  const [visibility, setVisibility] = React.useState<Record<string, boolean>>({})

  const defaultVisibility = React.useMemo(() => {
    const rec: Record<string, boolean> = {}
    columns.forEach((c) => {
      rec[c.id] = c.showByDefault === true
    })
    return rec
  }, [columns])

  React.useEffect(() => {
    setVisibility(defaultVisibility)
  }, [defaultVisibility])

  const serverData = usePathogenCasesData({
    registry,
    columns,
    scope,
    enabled: !!pathogenId && isSupported,
    initialPageSize: 10,
    initialSort: { columnId: 'sample_collection_date', direction: 'desc' },
  })
  React.useEffect(() => {
    if (process.env.NODE_ENV === 'production') return
    if (!columns.length) return
    const sampleRow = serverData.rows[0] as PathogenCaseRow | undefined
    if (!sampleRow) return
    const columnSources = columns.map((column) => {
      const sourceKey = (column.key as string | undefined) ?? column.id
      const hasTopLevelValue = Object.prototype.hasOwnProperty.call(sampleRow, sourceKey)
      return {
        id: column.id,
        sourceKey,
        usesAccessor: typeof column.accessor === 'function',
        hasTopLevelValue,
      }
    })
    // console.log('[PathogenPanel] column source keys', {
    //   pathogenType,
    //   sampleRowId: sampleRow.id,
    //   sampleRowKeys: Object.keys(sampleRow),
    //   columnSources,
    // })
  }, [columns, pathogenType, serverData.rows])

  const isFiltered = registry.isFiltered()
  const showPlaceholderRows = serverData.isLoading && serverData.rows.length === 0
  const placeholderRows = React.useMemo(
    () =>
      Array.from({ length: serverData.pagination.pageSize || 10 }, (_, index) => ({
        id: `placeholder-${index}`,
      })) as PathogenCaseRow[],
    [serverData.pagination.pageSize]
  )
  const gridRows = showPlaceholderRows ? placeholderRows : serverData.rows
  const showEmptyState = !serverData.isLoading && serverData.rows.length === 0
  const [isDownloading, setIsDownloading] = React.useState(false)

  if (!isSupported) {
    return (
      <EmptyState
        title="Pathogen not supported"
        description={`The pathogen type "${pathogenSlug}" is not yet configured.`}
        icon={<Database className="h-8 w-8" />}
      />
    )
  }

  return (
    <div className="space-y-4">
      <GridToolbar registry={registry} columns={columns} columnVisibility={visibility} />
      {showEmptyState ? (
        isFiltered ? (
          <EmptyState
            title="No matching samples"
            description="No samples match your current filter criteria. Try adjusting your filters to see more results."
            icon={<FilterX className="h-8 w-8" />}
          />
        ) : (
          <EmptyState
            title="No samples found"
            description="There are no pathogen samples available for this project yet."
            icon={<Database className="h-8 w-8" />}
          />
        )
      ) : (
        <DataGrid<PathogenCaseRow>
          mode="server"
          rows={gridRows}
          columns={columns}
          getRowId={(r) => r.id}
          showRowSelection={true}
          showDownload={true}
          loading={serverData.isFetching}
          resetSignal={registry.signature}
          sorting={serverData.sorting}
          onSortingChange={serverData.setSorting}
          pagination={serverData.pagination}
          onPaginationChange={serverData.setPagination}
          totalRows={serverData.total}
          pageCount={serverData.pageCount}
          columnVisibility={visibility}
          setColumnVisibility={setVisibility}
          defaultColumnVisibility={defaultVisibility}
          onDownloadSelected={async (selectedRows) => {
            if (isDownloading) return
            toast(
              <div className="flex items-start">
                <div className="flex-shrink-0 pt-0.5 text-green-600 dark:text-green-400">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                    <path d="m9 11 3 3L22 4"></path>
                  </svg>
                </div>
                <div className="ml-3 flex-1">
                  <p className="text-sm font-semibold">Download Started</p>
                  <p className="mt-1 text-sm opacity-90">Your download has started and will appear in your browser.</p>
                </div>
              </div>
            )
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
          }}
        />
      )}
    </div>
  )
}
