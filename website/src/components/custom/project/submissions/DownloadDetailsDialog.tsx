import * as React from 'react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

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
    <Dialog open={open} onOpenChange={(v) => !loading && onOpenChange(v)}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Download details</DialogTitle>
          <DialogDescription>
            Files available for submission <span className="font-mono">{submissionId ?? '—'}</span> in project{' '}
            <span className="font-mono">{projectId}</span>.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          {loading ? (
            <div className="text-sm text-gray-600 dark:text-gray-300">Loading files…</div>
          ) : data?.files?.length ? (
            <ul className="space-y-2">
              {data.files.map((f) => (
                <li key={f.name} className="flex items-center justify-between rounded-md border border-gray-200 p-3 text-sm dark:border-gray-800">
                  <span className="font-mono">{f.name}</span>
                  <span className="text-gray-500 dark:text-gray-400">{formatSize(f.size)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="text-sm text-gray-600 dark:text-gray-300">No files available.</div>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Close
          </Button>
          <Button onClick={() => onRefresh?.()} disabled={disabled}>
            {loading ? 'Refreshing…' : 'Refresh'}
          </Button>
          <Button onClick={() => onDownloadAll?.()} disabled={disabled} className="bg-[#348f41] hover:bg-[#2a7334] text-white">
            Download all
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function formatSize(bytes: number) {
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let i = 0
  let n = bytes
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024
    i++
  }
  return `${n.toFixed(1)} ${units[i]}`
}