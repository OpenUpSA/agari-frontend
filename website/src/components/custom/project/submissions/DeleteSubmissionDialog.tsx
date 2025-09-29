import * as React from 'react'
import { DialogShell } from '@/components/custom'
import { Button } from '@/components/ui/button'
import { AlertTriangle, X } from 'lucide-react'

export interface DeleteSubmissionDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  submissionName: string
  onConfirm?: () => void
  deleting?: boolean
}

export function DeleteSubmissionDialog({
  open,
  onOpenChange,
  submissionName,
  onConfirm,
  deleting = false,
}: DeleteSubmissionDialogProps) {
  const handleCancel = () => {
    if (deleting) return
    onOpenChange(false)
  }

  const handleConfirm = () => {
    if (deleting) return
    onConfirm?.()
  }

  return (
    <DialogShell
      open={open}
      onOpenChange={(v) => !deleting && onOpenChange(v)}
      title="Delete Submission?"
      busy={deleting}
      maxWidthClassName="sm:max-w-md"
      showCloseButton={!deleting}
      footer={
        <>
          <Button 
            variant="outline" 
            onClick={handleCancel} 
            disabled={deleting}
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={deleting}
            className="bg-red-600 hover:bg-red-700 text-white"
          >
            {deleting ? 'Deleting...' : 'Confirm Delete'}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
      <p className="text-sm text-gray-600 dark:text-gray-400">
          Are you sure you want to permanently delete the submission "{submissionName}"? This action cannot be undone.
        </p>

        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-semibold text-red-800 dark:text-red-300 mb-1">
                Warning
              </h4>
              <p className="text-sm text-red-700 dark:text-red-400">
                This will also permanently delete all associated isolates, including any that have been published.
              </p>
            </div>
          </div>
        </div>
      </div>
    </DialogShell>
  )
}