import * as React from 'react'
import axios from 'axios'
import { useMutation } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

export type InviteRole = 'Admin' | 'Member'

export interface InviteMembersDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  defaultRole?: InviteRole
  onSuccess?: (invited: string[]) => void
}

function parseEmails(raw: string): string[] {
  return raw
    .split(/[,\n\r\s]+/g)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
}

function isValidEmail(email: string) {
  // Lightweight validation to prevent obvious mistakes; server remains source of truth
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export function InviteMembersDialog({
  open,
  onOpenChange,
  defaultRole = 'Member',
  onSuccess,
}: InviteMembersDialogProps) {
  const [emailsText, setEmailsText] = React.useState('')
  const [role, setRole] = React.useState<InviteRole>(defaultRole)
  const [localError, setLocalError] = React.useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: async (payload: { emails: string[]; role: InviteRole }) => {
      const res = await axios.post('http://localhost:3001/org/members/invite', payload, {
        headers: { 'Content-Type': 'application/json' },
      })
      return res.data as { success: true; invited: string[] }
    },
    onSuccess: (data) => {
      onSuccess?.(data.invited)
      setEmailsText('')
      setRole(defaultRole)
      onOpenChange(false)
    },
  })

  const onCancel = () => {
    if (mutation.isPending) return
    setLocalError(null)
    onOpenChange(false)
  }

  const onSubmit = () => {
    setLocalError(null)
    const emails = parseEmails(emailsText)
    if (emails.length === 0) {
      setLocalError('Enter at least one valid email address.')
      return
    }
    const invalid = emails.filter((e) => !isValidEmail(e))
    if (invalid.length > 0) {
      setLocalError(`Invalid email${invalid.length > 1 ? 's' : ''}: ${invalid.slice(0, 3).join(', ')}${invalid.length > 3 ? '…' : ''}`)
      return
    }
    mutation.mutate({ emails, role })
  }

  const serverError =
    (mutation.error as any)?.response?.data?.error ||
    (mutation.error as Error | undefined)?.message ||
    null

  return (
    <Dialog open={open} onOpenChange={(v) => !mutation.isPending && onOpenChange(v)}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Invite members</DialogTitle>
          <DialogDescription>
            Paste one or more email addresses. We will send each recipient a sign-in link.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-900 dark:text-gray-100">
              Email addresses
            </label>
            <Textarea
              value={emailsText}
              onChange={(e) => setEmailsText(e.target.value)}
              rows={5}
              placeholder="alice@example.org, bob@example.org&#10;carol@example.org"
              disabled={mutation.isPending}
            />
            <p className="text-xs text-gray-500 dark:text-gray-400">Separate with commas or new lines.</p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-900 dark:text-gray-100">Role</label>
            <Select value={role} onValueChange={(v) => setRole(v as InviteRole)}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Admin">Admin</SelectItem>
                <SelectItem value="Member">Member</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {localError && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
              {localError}
            </div>
          )}
          {serverError && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
              {serverError}
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onCancel} disabled={mutation.isPending}>Cancel</Button>
          <Button
            onClick={onSubmit}
            disabled={mutation.isPending}
            className="bg-[#348f41] hover:bg-[#2a7334] text-white disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {mutation.isPending ? 'Sending…' : 'Send invites'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}