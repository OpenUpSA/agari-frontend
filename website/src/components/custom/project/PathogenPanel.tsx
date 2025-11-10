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

export interface PathogenPanelProps {
  pathogenSlug: string
  rows?: PathogenCaseRow[]
  loading?: boolean
}

export function PathogenPanel({ pathogenSlug, rows = [], loading = false }: PathogenPanelProps) {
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
  
  const normalizedRows = React.useMemo(() => {
    try {
      return rows.map((row, index) => ({
        ...row,
        id: row.id || `${index}`,
        pathogenType: pathogenType,
      }))
    } catch (error) {
      console.error('Error normalizing pathogen sample rows:', error);
      return [];
    }
  }, [rows, pathogenType])

  // console.log('nr', rows)
  
  const registry = useFilterRegistry<PathogenCaseRow>(normalizedRows, filterSpecs)
  const [visibility, setVisibility] = React.useState<Record<string, boolean>>({})
  
  const filtered = React.useMemo(() => {
    try {
      return registry.getFilteredRows(normalizedRows, visibility)
    } catch (error) {
      console.error('Error filtering pathogen sample rows:', error);
      return normalizedRows;
    }
  }, [registry, normalizedRows, visibility])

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
      {filtered.length === 0 ? (
        normalizedRows.length === 0 ? (
          <EmptyState
            title="No samples found"
            description="There are no pathogen samples available for this project yet."
            icon={<Database className="h-8 w-8" />}
          />
        ) : (
          <EmptyState
            title="No matching samples"
            description="No samples match your current filter criteria. Try adjusting your filters to see more results."
            icon={<FilterX className="h-8 w-8" />}
          />
        )
      ) : (
        <DataGrid<PathogenCaseRow>
          key={`pathogen-datagrid-${normalizedRows.length}`}
          rows={filtered}
          columns={columns}
          getRowId={(r) => r.id}
          options={{ initialSort: { columnId: 'sample_collection_date', direction: 'desc' }, initialPageSize: 10 }}
          showRowSelection={true}
          showDownload={true}
          resetSignal={`${registry.signature}-${filtered.length}`}
          columnVisibility={visibility}
          setColumnVisibility={setVisibility}
          defaultColumnVisibility={defaultVisibility}
          onDownloadSelected={(selectedRows) => {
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
          }}
        />
      )}
    </div>
  )
}
