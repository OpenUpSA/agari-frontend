import * as React from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { DataGrid } from '@/components/custom/grid/DataGrid'
import type { ColumnDef } from '@/components/custom/grid/useDataGrid'
import { c } from '@/components/custom/grid/columns'
import { GridToolbar } from '@/components/custom/grid/GridToolbar'
import { useFilterRegistry } from '@/components/custom/grid/filters/registry'
import { f } from '@/components/custom/grid/filters/builders'

type DemoRow = {
  id: string
  name: string
  status: 'new' | 'processing' | 'ready' | 'failed'
  createdAt: string
  score: number
  tags: string[]
  lat: number
  lon: number
}

const meta: Meta = {
  title: 'Components (custom)/Grid/DataGrid',
  parameters: { layout: 'fullscreen' },
}
export default meta
type Story = StoryObj

const rows: DemoRow[] = [
  { id: 'r1', name: 'Alpha', status: 'ready', createdAt: '2024-06-01', score: 88, tags: ['x', 'y'], lat: -33.9, lon: 18.4 },
  { id: 'r2', name: 'Beta', status: 'processing', createdAt: '2024-05-15', score: 42, tags: ['a', 'b', 'c'], lat: 40.7, lon: -74.0 },
  { id: 'r3', name: 'Gamma', status: 'failed', createdAt: '2024-04-10', score: 12, tags: [], lat: 51.5, lon: -0.12 },
  { id: 'r4', name: 'Delta', status: 'new', createdAt: '2024-06-12', score: 65, tags: ['y'], lat: 35.7, lon: 139.7 },
  { id: 'r5', name: 'Epsilon', status: 'ready', createdAt: '2024-03-20', score: 95, tags: ['a'], lat: -1.29, lon: 36.82 },
  { id: 'r6', name: 'Zeta', status: 'processing', createdAt: '2024-02-25', score: 77, tags: ['c', 'z'], lat: 9.03, lon: 38.74 },
  { id: 'r7', name: 'Eta', status: 'ready', createdAt: '2024-01-18', score: 30, tags: ['x'], lat: -6.8, lon: 39.28 },
  { id: 'r8', name: 'Theta', status: 'failed', createdAt: '2024-05-03', score: 54, tags: ['b'], lat: 18.59, lon: -72.30 },
  { id: 'r9', name: 'Iota', status: 'new', createdAt: '2024-02-10', score: 10, tags: [], lat: -15.41, lon: 28.28 },
  { id: 'r10', name: 'Kappa', status: 'processing', createdAt: '2024-04-28', score: 81, tags: ['k', 'x'], lat: 6.52, lon: 3.37 },
]

function BadgeList({ values }: { values: string[] }) {
  if (!values || values.length === 0) return <span className="text-gray-500">—</span>
  return (
    <div className="flex flex-wrap gap-1">
      {values.map((v, i) => (
        <span
          key={v + i}
          className="px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-800 rounded-lg dark:bg-gray-700 dark:text-gray-300"
        >
          {v}
        </span>
      ))}
    </div>
  )
}

function DataGridDemo() {
  const columns = React.useMemo<ColumnDef<DemoRow>[]>(() => [
    c.text<DemoRow>('name', 'Name', { cellClassName: 'max-w-xs' }),
    c.text<DemoRow>('status', 'Status'),
    c.date<DemoRow>('createdAt', 'Created', {
      renderCell: (_row, value) => <span className="text-gray-600 dark:text-gray-300">{new Date(String(value ?? '')).toLocaleString()}</span>,
    }),
    c.number<DemoRow>('score', 'Score'),
    { ...c.key<DemoRow>('tags', 'Tags'), renderCell: (row) => <BadgeList values={row.tags} /> },
    c.number<DemoRow>('lat', 'Latitude'),
    c.number<DemoRow>('lon', 'Longitude'),
  ], [])

  const specs = React.useMemo(() => [
    f.text<DemoRow>('name', { getValue: (r) => r.name }),
    f.multiSelect<DemoRow>('status', { getValue: (r) => r.status, options: ['new', 'processing', 'ready', 'failed'] }),
    f.dateRange<DemoRow>('createdAt', { getValue: (r) => r.createdAt }),
    f.numberRange<DemoRow>('score', { getValue: (r) => r.score }),
    f.arrayAny<DemoRow>('tags', { getValue: (r) => r.tags }),
    f.geoRange<DemoRow>('lat', { getValue: (r) => r.lat, bounds: { min: -90, max: 90 } }),
    f.geoRange<DemoRow>('lon', { getValue: (r) => r.lon, bounds: { min: -180, max: 180 } }),
  ], [])

  const registry = useFilterRegistry<DemoRow>(rows, specs)
  const filtered = React.useMemo(() => registry.getFilteredRows(rows), [registry, rows])

  return (
    <div className="p-4 space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <GridToolbar registry={registry} />
      </div>
      <DataGrid<DemoRow>
        rows={filtered}
        columns={columns}
        getRowId={(r) => r.id}
        options={{ initialSort: { columnId: 'createdAt', direction: 'desc' }, initialPageSize: 10 }}
        showRowSelection={false}
        showDownload={false}
        resetSignal={registry.signature}
      />
    </div>
  )
}

export const Default: Story = {
  render: () => <DataGridDemo />,
}