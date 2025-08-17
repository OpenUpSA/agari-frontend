import * as React from 'react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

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
    <Dialog open={open} onOpenChange={(v) => !loading && onOpenChange(v)}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Published details</DialogTitle>
          <DialogDescription>
            Repository metadata for submission <span className="font-mono">{submissionId ?? '—'}</span> in project{' '}
            <span className="font-mono">{projectId}</span>.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          {loading ? (
            <div className="text-sm text-gray-600 dark:text-gray-300">Loading published record…</div>
          ) : data ? (
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between rounded-md border border-gray-200 p-3 dark:border-gray-800">
                <span className="text-gray-500 dark:text-gray-400">Accession</span>
                <span className="font-mono text-gray-900 dark:text-gray-50">{data.accession}</span>
              </div>
              <div className="flex items-center justify-between rounded-md border border-gray-200 p-3 dark:border-gray-800">
                <span className="text-gray-500 dark:text-gray-400">URL</span>
                <a href={data.url} target="_blank" rel="noreferrer" className="text-blue-600 underline dark:text-blue-400">
                  {data.url}
                </a>
              </div>
              <div className="flex items-center justify-between rounded-md border border-gray-200 p-3 dark:border-gray-800">
                <span className="text-gray-500 dark:text-gray-400">Published</span>
                <span className="text-gray-900 dark:text-gray-50">{new Date(data.publishedAt).toLocaleString()}</span>
              </div>
            </div>
          ) : (
            <div className="text-sm text-gray-600 dark:text-gray-300">This submission is not published.</div>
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