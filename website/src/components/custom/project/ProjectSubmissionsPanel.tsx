import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { EmptyState } from '@/components/custom/EmptyState'
import { NewUploadDialog } from '@/components/custom/project/submissions/NewUploadDialog'
import { DataGrid } from '@/components/custom/grid/DataGrid'
import type { ColumnDef } from '@/components/custom/grid/useDataGrid'
import { GridToolbar } from '@/components/custom/grid/GridToolbar'
import { useFilterRegistry } from '@/components/custom/grid/filters/registry'
import { f } from '@/components/custom/grid/filters/builders'
import { c } from '@/components/custom/grid/columns'

export type SubmissionRow = {
  id: string
  name: string
  technology: string
  createdAt: string
  status: 'processing' | 'ready' | 'failed' | 'published'
}

export interface ProjectSubmissionsPanelProps {
  projectId: string
  rows?: SubmissionRow[]
  loading?: boolean
  onUpload?: (payload: { name: string; notes?: string; technology: string; files?: FileList | null }) => void
  onViewData?: (submissionId: string) => void
  onDownloadDetails?: (submissionId: string) => void
  onPublishedDetails?: (submissionId: string) => void
}

export function ProjectSubmissionsPanel({
  projectId,
  rows = [],
  loading = false,
  onUpload,
  onViewData,
  onDownloadDetails,
  onPublishedDetails,
}: ProjectSubmissionsPanelProps) {
  const [inviteOpen, setInviteOpen] = React.useState(false)

  // Generic grid filters (one-liners)
  const specs = React.useMemo(() => [
    f.text<SubmissionRow>('name', { getValue: (r) => r.name }),
    f.multiSelect<SubmissionRow>('technology', {
      getValue: (r) => r.technology,
      options: ['Illumina', 'Oxford Nanopore', 'PacBio', 'Unknown'],
    }),
    f.multiSelect<SubmissionRow>('status', {
      getValue: (r) => r.status,
      options: ['processing', 'ready', 'failed', 'published'],
    }),
    f.dateRange<SubmissionRow>('createdAt', { getValue: (r) => r.createdAt }),
  ], [])

  const registry = useFilterRegistry<SubmissionRow>(rows, specs)
  const filtered = React.useMemo(() => registry.getFilteredRows(rows), [registry, rows])

  const columns = React.useMemo<ColumnDef<SubmissionRow>[]>(() => [
    c.text<SubmissionRow>('name', 'Name', { cellClassName: 'max-w-xs' }),
    c.text<SubmissionRow>('technology', 'Technology'),
    c.date<SubmissionRow>('createdAt', 'Uploaded', {
      renderCell: (_row, value) => (
        <span className="text-gray-600 dark:text-gray-300">
          {new Date(String(value ?? '')).toLocaleString()}
        </span>
      ),
    }),
    c.key<SubmissionRow>('status', 'Status', {
      renderCell: (row) => <StatusBadge status={row.status} />,
    }),
    c.acc<SubmissionRow>('actions', 'Actions', (r) => r.id, {
      align: 'right',
      sortable: false,
      renderCell: (row) => (
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" onClick={() => onViewData?.(row.id)}>View data</Button>
          <Button variant="outline" onClick={() => onPublishedDetails?.(row.id)}>Published</Button>
          <Button variant="outline" onClick={() => onDownloadDetails?.(row.id)}>Download</Button>
        </div>
      ),
    }),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [onViewData, onPublishedDetails, onDownloadDetails])

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <GridToolbar registry={registry} />
        <div>
          <Button className="bg-[var(--primary)] hover:bg-[var(--hover-primary)] text-[var(--primary-foreground)]" onClick={() => setInviteOpen(true)} disabled={loading}>
            New upload
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No submissions"
          description="There are no submissions yet. Upload sequencing files to get started."
          action={
            <Button onClick={() => setInviteOpen(true)} className="bg-[var(--primary)] hover:bg-[var(--hover-primary)] text-[var(--primary-foreground)]">
              New upload
            </Button>
          }
        />
      ) : (
        <DataGrid<SubmissionRow>
          rows={filtered}
          columns={columns}
          getRowId={(r) => r.id}
          options={{ initialSort: { columnId: 'createdAt', direction: 'desc' }, initialPageSize: 10 }}
          showRowSelection={false}
          showDownload={false}
          resetSignal={registry.signature}
        />
      )}

      <NewUploadDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        projectId={projectId}
        onSubmit={(payload) => {
          onUpload?.(payload)
          setInviteOpen(false)
        }}
      />
    </div>
  )
}

function StatusBadge({ status }: { status: SubmissionRow['status'] }) {
  const map: Record<SubmissionRow['status'], string> = {
    processing: 'bg-amber-100 text-amber-900 dark:bg-amber-900/30 dark:text-amber-200',
    ready: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/30 dark:text-emerald-200',
    failed: 'bg-red-100 text-red-900 dark:bg-red-900/30 dark:text-red-200',
    published: 'bg-blue-100 text-blue-900 dark:bg-blue-900/30 dark:text-blue-200',
  }
  const label = status.charAt(0).toUpperCase() + status.slice(1)
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ${map[status]}`}>
      {label}
    </span>
  )
}