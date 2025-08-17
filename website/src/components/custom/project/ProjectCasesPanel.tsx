import * as React from 'react'
import { EmptyState } from '@/components/custom/EmptyState'
import { DataGrid } from '@/components/custom/grid/DataGrid'
import type { ColumnDef } from '@/components/custom/grid/useDataGrid'
import { c } from '@/components/custom/grid/columns'
import { GridToolbar } from '@/components/custom/grid/GridToolbar'
import { useFilterRegistry } from '@/components/custom/grid/filters/registry'
import { f } from '@/components/custom/grid/filters/builders'

export type CaseRow = {
  id: string
  patientId: string
  age: number
  gender: 'male' | 'female' | 'other'
  country: string
  status: 'suspected' | 'confirmed' | 'recovered' | 'deceased'
  createdAt: string
}

export interface ProjectCasesPanelProps {
  projectId: string
  rows?: CaseRow[]
  loading?: boolean
}

export function ProjectCasesPanel({
  projectId,
  rows = [],
  loading = false,
}: ProjectCasesPanelProps) {
  // Filters (one-liners)
  const specs = React.useMemo(() => [
    f.text<CaseRow>('patientId', { getValue: (r) => r.patientId }),
    f.text<CaseRow>('country', { getValue: (r) => r.country }),
    f.multiSelect<CaseRow>('status', {
      getValue: (r) => r.status,
      options: ['suspected', 'confirmed', 'recovered', 'deceased'],
    }),
    f.multiSelect<CaseRow>('gender', {
      getValue: (r) => r.gender,
      options: ['male', 'female', 'other'],
    }),
    f.dateRange<CaseRow>('createdAt', { getValue: (r) => r.createdAt }),
  ], [])

  const registry = useFilterRegistry<CaseRow>(rows, specs)
  const filtered = React.useMemo(() => registry.getFilteredRows(rows), [registry, rows])

  const columns = React.useMemo<ColumnDef<CaseRow>[]>(() => [
    c.text<CaseRow>('patientId', 'Patient', {
      renderCell: (row) => <span className="font-mono">{row.patientId}</span>,
    }),
    c.number<CaseRow>('age', 'Age'),
    c.text<CaseRow>('gender', 'Gender', {
      renderCell: (row) => <span className="capitalize">{row.gender}</span>,
    }),
    c.text<CaseRow>('country', 'Country'),
    c.text<CaseRow>('status', 'Status', {
      renderCell: (row) => <span className="capitalize">{row.status}</span>,
    }),
    c.date<CaseRow>('createdAt', 'Created', {
      renderCell: (_row, value) => (
        <span className="text-gray-600 dark:text-gray-300">
          {new Date(String(value ?? '')).toLocaleString()}
        </span>
      ),
    }),
  ], [])
  
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <GridToolbar registry={registry} />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No cases"
          description={`There are no cases in project ${projectId}.`}
        />
      ) : (
        <DataGrid<CaseRow>
          rows={filtered}
          columns={columns}
          getRowId={(r) => r.id}
          options={{ initialSort: { columnId: 'createdAt', direction: 'desc' }, initialPageSize: 10 }}
          showRowSelection={false}
          showDownload={false}
          resetSignal={registry.signature}
        />
      )}
    </div>
  )
}

function Th({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <th
      scope="col"
      className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300 ${className}`}
    >
      {children}
    </th>
  )
}

function Td({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-4 py-3 align-middle ${className}`}>{children}</td>
}