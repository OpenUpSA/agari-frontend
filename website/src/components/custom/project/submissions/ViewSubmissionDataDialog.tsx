import * as React from 'react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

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
    <Dialog open={open} onOpenChange={(v) => !loading && onOpenChange(v)}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Submission data</DialogTitle>
          <DialogDescription>
            Preview metrics for submission <span className="font-mono">{submissionId ?? '—'}</span> in project{' '}
            <span className="font-mono">{projectId}</span>.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          {loading ? (
            <div className="text-sm text-gray-600 dark:text-gray-300">Loading preview…</div>
          ) : data ? (
            <div className="grid grid-cols-2 gap-3 text-sm">
              <Stat label="Reads" value={formatNumber(data.preview.reads)} />
              <Stat label="GC (%)" value={data.preview.gc.toFixed(1)} />
              <Stat label="Coverage (X)" value={data.preview.coverage.toFixed(1)} />
              <Stat label="N50" value={formatNumber(data.preview.n50)} />
            </div>
          ) : (
            <div className="text-sm text-gray-600 dark:text-gray-300">No data available.</div>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Close
          </Button>
          <Button onClick={() => onRefresh?.()} disabled={disabled}>
            {loading ? 'Refreshing…' : 'Refresh'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-md border border-gray-200 p-3 dark:border-gray-800">
      <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">{label}</div>
      <div className="mt-1 text-sm font-medium text-gray-900 dark:text-gray-50">{value}</div>
    </div>
  )
}

function formatNumber(n: number) {
  return new Intl.NumberFormat().format(n)
}