import * as React from 'react'
import { Button } from '@/components/ui/button'
import { DialogShell } from '@/components/custom'
import { InlineLoading } from '@/components/custom/empty/InlineLoading'
import { InlineEmpty } from '@/components/custom/empty/InlineEmpty'
import { formatBytes } from '@/utils/format'

export interface DownloadDetailsDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  projectId: string
  submissionId: string | null
  loading?: boolean
  data?: {
    files: { name: string; size: number }[]
  } | null
  onRefresh?: () => void
  onDownloadAll?: () => void
}

export function DownloadDetailsDialog({
  open,
  onOpenChange,
  projectId,
  submissionId,
  loading = false,
  data,
  onRefresh,
  onDownloadAll,
}: DownloadDetailsDialogProps) {
  const disabled = loading || !submissionId

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      title="Download details"
      description={
        <>
          Files available for submission <span className="font-mono">{submissionId ?? '—'}</span> in project{' '}
          <span className="font-mono">{projectId}</span>.
        </>
      }
      busy={loading}
      maxWidthClassName="sm:max-w-[560px]"
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Close
          </Button>
          <Button onClick={() => onRefresh?.()} disabled={disabled}>
            {loading ? 'Refreshing…' : 'Refresh'}
          </Button>
          <Button
            onClick={() => onDownloadAll?.()}
            disabled={disabled}
            className="bg-[var(--primary)] hover:bg-[var(--hover-primary)] text-[var(--primary-foreground)]"
          >
            Download all
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        {loading ? (
          <InlineLoading>Loading files…</InlineLoading>
        ) : data?.files?.length ? (
          <ul className="space-y-2">
            {data.files.map((f) => (
              <li key={f.name} className="flex items-center justify-between rounded-md border border-gray-200 p-3 text-sm dark:border-gray-800">
                <span className="font-mono">{f.name}</span>
                <span className="text-gray-500 dark:text-gray-400">{formatBytes(f.size)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <InlineEmpty>No files available.</InlineEmpty>
        )}
      </div>
    </DialogShell>
  )
}