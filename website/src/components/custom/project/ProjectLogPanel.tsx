import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DataGrid } from '@/components/custom/grid/DataGrid'
import type { ColumnDef } from '@/components/custom/grid/useDataGrid'
import { c } from '@/components/custom/grid/columns'
import { GridToolbar } from '@/components/custom/grid/GridToolbar'
import { useFilterRegistry } from '@/components/custom/grid/filters/registry'
import { f } from '@/components/custom/grid/filters/builders'

export type ActivityRow = {
  id: string
  ts: string
  actor: string
  action: string
  meta?: Record<string, any>
}

export interface ProjectLogPanelProps {
  projectId: string
  rows?: ActivityRow[]
  loading?: boolean
}

export function ProjectLogPanel({
  projectId,
  rows = [],
  loading = false,
}: ProjectLogPanelProps) {
  const [selected, setSelected] = React.useState<ActivityRow | null>(null)

  // Filters (concise)
  const specs = React.useMemo(() => [
    f.dateRange<ActivityRow>('ts', { getValue: (r) => r.ts }),
    f.text<ActivityRow>('actor', { getValue: (r) => r.actor }),
    f.multiSelect<ActivityRow>('action', {
      getValue: (r) => toLabel(r.action),
      getOptions: (rs) => {
        const set = new Set(rs.map((r) => toLabel(r.action)))
        return Array.from(set).sort((a, b) => a.localeCompare(b))
      },
    }),
  ], [])

  const registry = useFilterRegistry<ActivityRow>(rows, specs)
  const filtered = React.useMemo(() => registry.getFilteredRows(rows), [registry, rows])

  const columns = React.useMemo<ColumnDef<ActivityRow>[]>(() => [
    c.date<ActivityRow>('ts', 'When', {
      renderCell: (row) => new Date(row.ts).toLocaleString(),
    }),
    c.text<ActivityRow>('actor', 'Actor'),
    c.text<ActivityRow>('action', 'Action', {
      renderCell: (row) => <span className="capitalize">{toLabel(row.action)}</span>,
    }),
    c.acc<ActivityRow>('details', 'Details', (r) => r.id, {
      align: 'right',
      sortable: false,
      renderCell: (row) => (
        <Button variant="outline" onClick={() => setSelected(row)}>View</Button>
      ),
    }),
  ], [])

  return (
    <div className="space-y-4">
      {loading ? (
        <div className="text-sm text-gray-600 dark:text-gray-300">Loading activity…</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-md border border-dashed border-gray-300 p-6 text-center text-sm text-gray-600 dark:border-gray-700 dark:text-gray-300">
          No activity recorded for project <span className="font-mono">{projectId}</span>.
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <GridToolbar registry={registry} />
          </div>
          <DataGrid<ActivityRow>
            rows={filtered}
            columns={columns}
            getRowId={(r) => r.id}
            options={{ initialSort: { columnId: 'ts', direction: 'desc' }, initialPageSize: 10 }}
            showRowSelection={false}
            showDownload={false}
            resetSignal={registry.signature}
          />
        </>
      )}

      <ProjectActivityDialog
        open={!!selected}
        onOpenChange={(v) => !v && setSelected(null)}
        row={selected}
      />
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

function toLabel(action: string) {
  return action.replace(/_/g, ' ')
}

export function ProjectActivityDialog({
  open,
  onOpenChange,
  row,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  row: ActivityRow | null
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Activity details</DialogTitle>
          <DialogDescription>
            {row ? (
              <>
                <span className="capitalize">{toLabel(row.action)}</span> by {row.actor} at{' '}
                <span className="font-mono">{new Date(row.ts).toLocaleString()}</span>
              </>
            ) : (
              '—'
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          {row?.meta ? (
            <div className="rounded-md border border-gray-200 p-3 text-sm dark:border-gray-800">
              <pre className="whitespace-pre-wrap break-words text-gray-800 dark:text-gray-200">
                {JSON.stringify(row.meta, null, 2)}
              </pre>
            </div>
          ) : (
            <div className="text-sm text-gray-600 dark:text-gray-300">No additional metadata.</div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}