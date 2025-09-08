import * as React from 'react'
import { DataGrid } from '@/components/custom/grid/DataGrid'
import type { ColumnDef } from '@/components/custom/grid/useDataGrid'
import { c } from '@/components/custom/grid/columns'
import { useFilterRegistry } from '@/components/custom/grid/filters/registry'
import { f } from '@/components/custom/grid/filters/builders'
import { GridToolbar } from '@/components/custom/grid/GridToolbar'
import { countryNames } from '@/data/countryCodes'
import { toast } from 'sonner'

export type CaseRow = {
  id: string
  isolateId: string
  studyId: string
  collectionDate: string
  country: string
  lineageName: string
  subjectAge: string | number
}

export interface ProjectCasesPanelProps {
  projectId: string
  rows?: CaseRow[]
  loading?: boolean
}

const caseColumns = (): ColumnDef<CaseRow>[] => [
  c.text<CaseRow>('isolateId', 'Isolate ID', {
    renderCell: (row) => {
      const handleCopy = async () => {
        try {
          await navigator.clipboard.writeText(row.isolateId)
          toast(
            <div className="flex items-start">
              <div className="flex-shrink-0 pt-0.5 text-green-600 dark:text-green-400">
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
  c.text<CaseRow>('studyId', 'Study ID', { renderCell: (row) => <span className="text-sm">{row.studyId}</span> }),
  c.date<CaseRow>('collectionDate', 'Collection Date', { renderCell: (_row, value) => <span className="text-sm text-gray-900 dark:text-gray-100">{value ? new Date(String(value)).toLocaleDateString() : '-'}</span> }),
  c.text<CaseRow>('country', 'Country', { renderCell: (row) => <span className="text-sm">{countryNames[row.country] || row.country}</span> }),
  c.text<CaseRow>('lineageName', 'Lineage Name', { renderCell: (row) => <span className="text-sm">{row.lineageName}</span> }),
  c.text<CaseRow>('subjectAge', 'Subject Age', { renderCell: (row) => <span className="text-sm">{row.subjectAge}</span> }),
]

export function ProjectCasesPanel({ rows = [], loading = false }: ProjectCasesPanelProps) {
  const columns = React.useMemo(() => caseColumns(), [])

  const normalizedRows = React.useMemo(() => {
    return rows.map((row) => ({
      ...row,
      subjectAge: typeof row.subjectAge === 'string' ? parseFloat(row.subjectAge) : row.subjectAge,
    }))
  }, [rows])

  const filterSpecs = React.useMemo(
    () => [
      f.text<CaseRow>('isolateId'),
      f.text<CaseRow>('studyId'),
      f.dateRange<CaseRow>('collectionDate'),
      {
        id: 'country',
        type: 'multiSelect' as const,
        defaultValue: new Set<string>(),
        gateByColumnVisibility: true,
        getValue: (r: CaseRow) => r.country,
        getOptions: (rows: CaseRow[]) => [...new Set(rows.map((r) => r.country))].sort(),
        predicate: (row: CaseRow, value: Set<string>) => {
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
        getValue: (r: CaseRow) => r.lineageName,
        getOptions: (rows: CaseRow[]) => [...new Set(rows.map((r) => r.lineageName))].sort(),
        predicate: (row: CaseRow, value: Set<string>) => {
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
        getValue: (r: CaseRow) => r.subjectAge,
        getBounds: (rows: CaseRow[]) => {
          const ages = rows
            .map((r) => (typeof r.subjectAge === 'string' ? parseFloat(r.subjectAge) : r.subjectAge))
            .filter((age) => !isNaN(age))
          return { min: Math.min(...ages), max: Math.max(...ages) }
        },
        predicate: (row: CaseRow, value: [number, number]) => {
          const [min, max] = value ?? []
          const cell = typeof row.subjectAge === 'string' ? parseFloat(row.subjectAge) : row.subjectAge
          if (cell == null || isNaN(cell)) return false
          return cell >= min && cell <= max
        },
      },
    ],
    []
  )

  const registry = useFilterRegistry<CaseRow>(normalizedRows, filterSpecs)
  const [visibility, setVisibility] = React.useState<Record<string, boolean>>({})

  const filtered = React.useMemo(() => registry.getFilteredRows(normalizedRows, visibility), [registry, normalizedRows, visibility])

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
      {loading ? (
        <div className="text-sm text-gray-600 dark:text-gray-300">Loading isolates…</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-md border border-dashed border-gray-300 p-6 text-center text-sm text-gray-600 dark:border-gray-700 dark:text-gray-300">
          No results.
        </div>
      ) : (
        <DataGrid<CaseRow>
          rows={filtered}
          columns={columns}
          getRowId={(r) => r.id}
          options={{ initialSort: { columnId: 'collectionDate', direction: 'desc' }, initialPageSize: 10 }}
          showRowSelection={true}
          showDownload={true}
          resetSignal={registry.signature}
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