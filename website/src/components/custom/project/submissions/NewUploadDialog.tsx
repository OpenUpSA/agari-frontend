import * as React from 'react'
import { DialogShell } from '@/components/custom'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'

export interface NewUploadDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  projectId: string
  onSubmit?: (payload: {
    name: string
    notes?: string
    technology: string
    files?: FileList | null
  }) => void
  submitting?: boolean
}

const technologies = ['Illumina', 'Oxford Nanopore', 'PacBio', 'Unknown']

export function NewUploadDialog({
  open,
  onOpenChange,
  projectId,
  onSubmit,
  submitting = false,
}: NewUploadDialogProps) {
  const [name, setName] = React.useState('')
  const [notes, setNotes] = React.useState('')
  const [technology, setTechnology] = React.useState('Unknown')
  const [files, setFiles] = React.useState<FileList | null>(null)

  const reset = () => {
    setName('')
    setNotes('')
    setTechnology('Unknown')
    setFiles(null)
  }

  const handleCancel = () => {
    if (submitting) return
    reset()
    onOpenChange(false)
  }

  const handleSubmit = () => {
    if (!name.trim()) return
    onSubmit?.({ name: name.trim(), notes: notes.trim() || undefined, technology, files })
  }

  return (
    <DialogShell
      open={open}
      onOpenChange={(v) => !submitting && onOpenChange(v)}
      title="New upload"
      description={
        <>
          Upload sequencing files to project <span className="font-mono">{projectId}</span>.
        </>
      }
      busy={submitting}
      maxWidthClassName="sm:max-w-[560px]"
      footer={
        <>
          <Button variant="outline" onClick={handleCancel} disabled={submitting}>Cancel</Button>
          <Button
            onClick={handleSubmit}
            disabled={!name.trim() || submitting}
            className="bg-[var(--primary)] hover:bg-[var(--hover-primary)] text-[var(--primary-foreground)] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? 'Uploading…' : 'Upload'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-900 dark:text-gray-100">Submission name</label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. 2025-08-17_batch_A"
            disabled={submitting}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-900 dark:text-gray-100">Sequencing technology</label>
          <Select value={technology} onValueChange={setTechnology}>
            <SelectTrigger className="w-60" disabled={submitting}>
              <SelectValue placeholder="Select technology" />
            </SelectTrigger>
            <SelectContent>
              {technologies.map((t) => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-900 dark:text-gray-100">Files</label>
          <Input
            type="file"
            multiple
            onChange={(e) => setFiles(e.target.files)}
            disabled={submitting}
          />
          <p className="text-xs text-gray-500 dark:text-gray-400">Attach FASTQ/FASTA or archive files.</p>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-900 dark:text-gray-100">Notes (optional)</label>
          <Textarea
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Any context for reviewers..."
            disabled={submitting}
          />
        </div>
      </div>
    </DialogShell>
  )
}