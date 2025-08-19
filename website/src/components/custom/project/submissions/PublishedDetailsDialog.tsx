import * as React from 'react'
import { Button } from '@/components/ui/button'
import { DialogShell } from '@/components/custom'
import { InfoRow } from '@/components/custom'
import { formatDateTime } from '@/utils/format'
import { InlineLoading } from '@/components/custom/empty/InlineLoading'
import { InlineEmpty } from '@/components/custom/empty/InlineEmpty'

export interface PublishedDetailsDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  projectId: string
  submissionId: string | null
  loading?: boolean
  data?: {
    accession: string
    url: string
    publishedAt: string
  } | null
  onRefresh?: () => void
}

export function PublishedDetailsDialog({
  open,
  onOpenChange,
  projectId,
  submissionId,
  loading = false,
  data,
  onRefresh,
}: PublishedDetailsDialogProps) {
  const disabled = loading || !submissionId

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      title="Published details"
      description={
        <>
          Repository metadata for submission <span className="font-mono">{submissionId ?? '—'}</span> in project{' '}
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
        </>
      }
    >
      <div className="space-y-3">
        {loading ? (
          <InlineLoading>Loading published record…</InlineLoading>
        ) : data ? (
          <div className="space-y-2 text-sm">
            <InfoRow label="Accession" value={data.accession} />
            <InfoRow label="URL" value={data.url} href={data.url} />
            <InfoRow label="Published" value={formatDateTime(data.publishedAt)} />
          </div>
        ) : (
          <InlineEmpty>This submission is not published.</InlineEmpty>
        )}
      </div>
    </DialogShell>
  )
}