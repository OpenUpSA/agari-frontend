import * as React from 'react'
import { Button } from '@/components/ui/button'
import { DialogShell } from '@/components/custom'
import { StatCard } from '@/components/custom'
import { InlineLoading } from '@/components/custom/empty/InlineLoading'
import { InlineEmpty } from '@/components/custom/empty/InlineEmpty'
import { formatNumber } from '@/utils/format'

export interface ViewSubmissionDataDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  projectId: string
  submissionId: string | null
  loading?: boolean
  data?: {
    preview: {
      reads: number
      gc: number
      coverage: number
      n50: number
    }
  } | null
  onRefresh?: () => void
}

export function ViewSubmissionDataDialog({
  open,
  onOpenChange,
  projectId,
  submissionId,
  loading = false,
  data,
  onRefresh,
}: ViewSubmissionDataDialogProps) {
  const disabled = loading || !submissionId

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      title="Submission data"
      description={
        <>
          Preview metrics for submission <span className="font-mono">{submissionId ?? '—'}</span> in project{' '}
          <span className="font-mono">{projectId}</span>.
        </>
      }
      busy={loading}
      maxWidthClassName="sm:max-w-[520px]"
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
          <InlineLoading>Loading preview…</InlineLoading>
        ) : data ? (
          <div className="grid grid-cols-2 gap-3 text-sm">
            <StatCard label="Reads" value={formatNumber(data.preview.reads)} />
            <StatCard label="GC (%)" value={data.preview.gc.toFixed(1)} />
            <StatCard label="Coverage (X)" value={data.preview.coverage.toFixed(1)} />
            <StatCard label="N50" value={formatNumber(data.preview.n50)} />
          </div>
        ) : (
          <InlineEmpty>No data available.</InlineEmpty>
        )}
      </div>
    </DialogShell>
  )
}