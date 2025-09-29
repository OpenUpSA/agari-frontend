import * as React from 'react'
import { DataGrid } from '@/components/custom/grid/DataGrid'
import type { ColumnDef } from '@/components/custom/grid/useDataGrid'
import { c } from '@/components/custom/grid/columns'
import { useFilterRegistry } from '@/components/custom/grid/filters/registry'
import { f } from '@/components/custom/grid/filters/builders'
import { GridToolbar } from '@/components/custom/grid/GridToolbar'
import { countryNames, countryCodes } from '@/data/countryCodes'
import { toast } from 'sonner'
import { EmptyState } from '../EmptyState'
import { InlineLoading } from '@/components/custom/empty/InlineLoading'
import { Database, FilterX } from 'lucide-react'
import { Button } from '@/components/ui/button'

export type PathogenSampleRow = {
  id: string
  isolateId: string
  studyId: string
  collectionDate: string
  country: string
  lineageName: string
  subjectAge: string | number
}

export interface PathogenPanelProps {
  pathogenSlug: string
  rows?: PathogenSampleRow[]
  loading?: boolean
}

const pathogenSampleColumns = (): ColumnDef<PathogenSampleRow>[] => [
  c.text<PathogenSampleRow>('isolateId', 'Isolate ID', {
    renderCell: (row) => {
      const handleCopy = async () => {
        try {
          await navigator.clipboard.writeText(row.isolateId)
          toast(
            <div className="flex items-start">
              <div className="flex-shrink-0 pt-0.5 text-green-800 dark:text-green-400">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-circle-check-big h-5 w-5">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                  <path d="m9 11 3 3L22 4"></path>
                </svg>
              </div>
              <div className="ml-3 flex-1">
                <p className="text-sm font-semibold">Copied to clipboard</p>
                <p className="mt-1 text-sm opacity-90">Isolate ID '{row.isolateId}' has been copied.</p>
              </div>
            </div>
          )
        } catch (err) {
          console.error('Copy failed:', err)
          toast.error('Failed to copy to clipboard')
        }
      }

      return (
        <div className="flex items-center gap-2 group w-full">
          <div className="contents">
            <div className="truncate flex-1 min-w-0 text-sm font-medium">{row.isolateId}</div>
          </div>
          <button
            className="p-1 -m-1 rounded-md opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-50 cursor-pointer"
            aria-label={`Copy Isolate ID ${row.isolateId}`}
            onClick={handleCopy}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-copy h-3.5 w-3.5">
              <rect width="14" height="14" x="8" y="8" rx="2" ry="2"></rect>
              <path d="M4 16c-1.1 0-2-.9-2 2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"></path>
            </svg>
          </button>
        </div>
      )
    },
  }),
  c.text<PathogenSampleRow>('studyId', 'Study ID', { renderCell: (row) => <span className="text-sm">{row.studyId}</span> }),
  c.date<PathogenSampleRow>('collectionDate', 'Collection Date', { renderCell: (_row, value) => <span className="text-sm text-gray-900 dark:text-gray-100">{value ? new Date(String(value)).toLocaleDateString() : '-'}</span> }),
  c.text<PathogenSampleRow>('country', 'Country', { 
    renderCell: (row) => (
      <span className="text-sm">{row.country}</span>
    )
  }),
  c.text<PathogenSampleRow>('lineageName', 'Lineage Name', { renderCell: (row) => <span className="text-sm">{row.lineageName}</span> }),
  c.text<PathogenSampleRow>('subjectAge', 'Subject Age', { renderCell: (row) => <span className="text-sm">{row.subjectAge}</span> }),
]

export function PathogenPanel({ pathogenSlug, rows = [], loading = false }: PathogenPanelProps) {
  const columns = React.useMemo(() => pathogenSampleColumns(), [])
  
  const normalizedRows = React.useMemo(() => {
    try {
      return rows.map((row, index) => ({
        ...row,
        id: row.id || `${row.studyId}-${row.isolateId}-${index}`,
        subjectAge: typeof row.subjectAge === 'string' ? parseFloat(row.subjectAge) : row.subjectAge,
      }))
    } catch (error) {
      console.error('Error normalizing pathogen sample rows:', error);
      return [];
    }
  }, [rows])

  const filterSpecs = React.useMemo(
    () => [
      {
        id: 'isolateId',
        type: 'text' as const,
        defaultValue: '',
        gateByColumnVisibility: true,
        getValue: (r: PathogenSampleRow) => r.isolateId,
        predicate: (row: PathogenSampleRow, value: string) => {
          if (!value || value.trim() === '') return true;
          return row.isolateId.toLowerCase().includes(value.toLowerCase());
        },
      },
      {
        id: 'studyId',
        type: 'text' as const,
        defaultValue: '',
        gateByColumnVisibility: true,
        getValue: (r: PathogenSampleRow) => r.studyId,
        predicate: (row: PathogenSampleRow, value: string) => {
          if (!value || value.trim() === '') return true;
          return row.studyId.toLowerCase().includes(value.toLowerCase());
        },
      },
      {
        id: 'collectionDate',
        type: 'dateRange' as const,
        defaultValue: [null, null] as [Date | null, Date | null],
        gateByColumnVisibility: true,
        getValue: (r: PathogenSampleRow) => r.collectionDate,
        getBounds: (rows: PathogenSampleRow[]) => {
          const dates = rows
            .map((r) => {
              if (!r.collectionDate) return null;
              const dateStr = r.collectionDate;
              let date: Date | null = null;
              
              if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
                date = new Date(dateStr);
              }
              else if (dateStr.match(/^\d{1,2}\/\d{1,2}\/\d{4}$/)) {
                date = new Date(dateStr);
              }
              else {
                date = new Date(dateStr);
              }
              
              return isNaN(date.getTime()) ? null : date;
            })
            .filter((date): date is Date => date !== null);
            
          if (dates.length === 0) return { min: Date.now(), max: Date.now() };
          
          const timestamps = dates.map(d => d.getTime());
          return {
            min: Math.min(...timestamps),
            max: Math.max(...timestamps)
          };
        },
        predicate: (row: PathogenSampleRow, value: [Date | null, Date | null]) => {
          const [startDate, endDate] = value ?? [null, null];
          
          if (!startDate && !endDate) return true;
          
          if (!row.collectionDate) return false;
          
          const dateStr = row.collectionDate;
          let rowDate: Date | null = null;
          
          if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
            rowDate = new Date(dateStr);
          } else if (dateStr.match(/^\d{1,2}\/\d{1,2}\/\d{4}$/)) {
            rowDate = new Date(dateStr);
          } else {
            rowDate = new Date(dateStr);
          }
          
          if (!rowDate || isNaN(rowDate.getTime())) return false;
          
          const rowDateOnly = new Date(rowDate.getFullYear(), rowDate.getMonth(), rowDate.getDate());
          
          if (startDate && endDate) {
            const startDateOnly = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
            const endDateOnly = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
            return rowDateOnly >= startDateOnly && rowDateOnly <= endDateOnly;
          }
          
          if (startDate) {
            const startDateOnly = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
            return rowDateOnly >= startDateOnly;
          }
          
          if (endDate) {
            const endDateOnly = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
            return rowDateOnly <= endDateOnly;
          }
          
          return true;
        },
      },
      {
        id: 'country',
        type: 'multiSelect' as const,
        defaultValue: new Set<string>(),
        gateByColumnVisibility: true,
        getValue: (r: PathogenSampleRow) => r.country,
        getOptions: (rows: PathogenSampleRow[]) => [...new Set(rows.map((r) => r.country))].sort(),
        predicate: (row: PathogenSampleRow, value: Set<string>) => {
          const selected = value instanceof Set ? value : new Set(value ?? [])
          if (selected.size === 0) return true
          return row.country != null && selected.has(String(row.country))
        },
      },
      {
        id: 'lineageName',
        type: 'multiSelect' as const,
        defaultValue: new Set<string>(),
        gateByColumnVisibility: true,
        getValue: (r: PathogenSampleRow) => r.lineageName,
        getOptions: (rows: PathogenSampleRow[]) => [...new Set(rows.map((r) => r.lineageName))].sort(),
        predicate: (row: PathogenSampleRow, value: Set<string>) => {
          const selected = value instanceof Set ? value : new Set(value ?? [])
          if (selected.size === 0) return true
          return row.lineageName != null && selected.has(String(row.lineageName))
        },
      },
      {
        id: 'subjectAge',
        type: 'numberRange' as const,
        defaultValue: [0, 0] as [number, number],
        gateByColumnVisibility: true,
        getValue: (r: PathogenSampleRow) => r.subjectAge,
        getBounds: (rows: PathogenSampleRow[]) => {
          const ages = rows
            .map((r) => (typeof r.subjectAge === 'string' ? parseFloat(r.subjectAge) : r.subjectAge))
            .filter((age) => !isNaN(age))
          if (ages.length === 0) return { min: 0, max: 0 }
          return { min: Math.min(...ages), max: Math.max(...ages) }
        },
        predicate: (row: PathogenSampleRow, value: [number, number]) => {
          const [min, max] = value ?? [0, 0]
          if (min === 0 && max === 0) return true
          const cell = typeof row.subjectAge === 'string' ? parseFloat(row.subjectAge) : row.subjectAge
          if (cell == null || isNaN(cell)) return false
          return cell >= min && cell <= max
        },
      },
    ],
    []
  )

  const registry = useFilterRegistry<PathogenSampleRow>(normalizedRows, filterSpecs)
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
      rec[c.id] = c.hiddenByDefault ? false : true
    })
    return rec
  }, [columns])

  React.useEffect(() => {
    setVisibility(defaultVisibility)
  }, [defaultVisibility])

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
        <DataGrid<PathogenSampleRow>
          key={`pathogen-datagrid-${normalizedRows.length}`}
          rows={filtered}
          columns={columns}
          getRowId={(r) => r.id}
          options={{ initialSort: { columnId: 'collectionDate', direction: 'desc' }, initialPageSize: 10 }}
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