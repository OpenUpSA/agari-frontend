import * as React from 'react'
import { useMutation } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { X, ChevronDown, Shield, Pencil, Eye } from 'lucide-react'
import { organisationService } from '@/services/organisationService'
import { toast } from 'sonner'

export type OrganisationInviteRole = 'Organisation Admin' | 'Organisation Contributor' | 'Organisation Viewer'

export interface OrganisationInviteMembersDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  organisationId: string
  defaultRole?: OrganisationInviteRole
  onSuccess?: (invited: string[], selectedRole: OrganisationInviteRole) => void
}

const roleInfo: Record<OrganisationInviteRole, { icon: React.FC<React.SVGProps<SVGSVGElement>>, description: string }> = {
  'Organisation Admin': { 
    icon: Shield, 
    description: 'Can manage organisation settings and members across all projects.' 
  },
  'Organisation Contributor': { 
    icon: Pencil, 
    description: 'Can contribute to all projects in the organisation.' 
  },
  'Organisation Viewer': { 
    icon: Eye, 
    description: 'Can view all projects in the organisation.' 
  }
}

function parseEmails(raw: string): string[] {
  return raw
    .split(/[,\n\r\s]+/g)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export function OrganisationInviteMembersDialog({
  open,
  onOpenChange,
  organisationId,
  defaultRole = 'Organisation Viewer',
  onSuccess,
}: OrganisationInviteMembersDialogProps) {
  const [emailsText, setEmailsText] = React.useState('')
  const [role, setRole] = React.useState<OrganisationInviteRole>(defaultRole)
  const [localError, setLocalError] = React.useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: async (payload: { emails: string[]; role: OrganisationInviteRole }) => {
      const results = []
      const errors = []
      
      const roleMap: Record<OrganisationInviteRole, string> = {
        'Organisation Admin': 'org-admin',
        'Organisation Contributor': 'org-contributor',
        'Organisation Viewer': 'org-viewer'
      }
      
      const backendRole = roleMap[payload.role]
      
      for (const email of payload.emails) {
        try {
          await organisationService.inviteOrganisationMember(
            organisationId, 
            email, 
            backendRole as 'org-admin' | 'org-contributor' | 'org-viewer'
          )
          
          results.push(email)
          
        } catch (error) {
          console.error(`Failed to invite ${email}:`, error)
          const errorMessage = error instanceof Error ? error.message : 'Unknown error'
          errors.push(`${email}: ${errorMessage}`)
        }
      }

      if (errors.length > 0 && results.length === 0) {
        throw new Error(`Failed to send all invitations:\n${errors.join('\n')}`)
      }
      
      return { 
        success: true, 
        invited: results,
        errors: errors.length > 0 ? errors : undefined,
        role: payload.role
      }
    },
    onSuccess: (data) => {
      if (data.invited.length > 0) {
        resetState()
        handleClose(false)
        
        setTimeout(() => {
          if (data.errors && data.errors.length > 0) {
            toast.warning(`${data.invited.length} invitation${data.invited.length > 1 ? 's' : ''} sent successfully, ${data.errors.length} failed`)
          } else {
            toast.success('Success\n\nInvitations sent successfully.')
          }
          
          onSuccess?.(data.invited, data.role)
        }, 300)
      }
    },
    onError: (error) => {
      console.error('Invitation mutation failed:', error)
      const errorMessage = error instanceof Error ? error.message : 'Failed to send invitations'
      toast.error(errorMessage)
    }
  })

  const resetState = () => {
    setEmailsText('')
    setRole(defaultRole)
    setLocalError(null)
  }

  const handleClose = (open: boolean) => {
    if (!open && !mutation.isPending) {
      resetState()
    }
    onOpenChange(open)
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

  const RoleIcon = roleInfo[role].icon

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]" showCloseButton={false}>
        <DialogHeader className="relative">
          <Button
            variant="ghost"
            size="sm"
            className="absolute right-0 top-0 h-6 w-6 p-0"
            onClick={() => handleClose(false)}
            disabled={mutation.isPending}
          >
            <X className="h-4 w-4" />
          </Button>
          <DialogTitle>Invite New Members</DialogTitle>
          <DialogDescription>
            Invite Organisation Admins, Contributors, or Viewers who require access to all current and future projects.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label htmlFor="new-member-emails" className="text-sm font-medium text-gray-900 dark:text-gray-100">
              Email addresses
            </label>
            <Textarea
              id="new-member-emails"
              value={emailsText}
              onChange={(e) => setEmailsText(e.target.value)}
              rows={5}
              placeholder="Enter one or more email addresses, separated by commas, spaces, or new lines."
              disabled={mutation.isPending}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="new-member-role-button" className="text-sm font-medium text-gray-900 dark:text-gray-100 block mb-2">
              Role
            </label>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  id="new-member-role-button"
                  variant="outline" 
                  className="w-full justify-between"
                  disabled={mutation.isPending}
                >
                  <span className="flex items-center gap-2 justify-between w-full">
                    <span className="flex items-center gap-2">
                      <RoleIcon className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                      {role}
                    </span>
                    <ChevronDown className="h-4 w-4 opacity-50" />
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent 
                align="end" 
                className="w-[--radix-dropdown-menu-trigger-width] p-2 space-y-1 z-[100]"
              >
                {Object.entries(roleInfo).map(([roleName, { icon: Icon, description }]) => (
                  <DropdownMenuItem
                    key={roleName}
                    onSelect={() => setRole(roleName as OrganisationInviteRole)}
                    onPointerDown={(e) => e.stopPropagation()}
                    className="p-0 focus:bg-transparent dark:focus:bg-transparent hover:bg-transparent dark:hover:bg-transparent rounded-md transition-none h-auto"
                  >
                    <div className={`w-full text-left p-3 rounded-md border-2 transition-colors ${
                      role === roleName 
                        ? 'border-green-700 bg-green-50/50 dark:bg-green-900/20' 
                        : 'border-gray-200 dark:border-gray-700'
                    } hover:bg-gray-100/50 dark:hover:bg-gray-800/50`}>
                      <div className="flex items-start gap-3">
                        <Icon className="h-5 w-5 mt-0.5 text-gray-600 dark:text-gray-400" />
                        <div>
                          <p className="font-medium text-gray-900 dark:text-gray-50">{roleName}</p>
                          <p className="text-sm text-gray-500 dark:text-gray-400">{description}</p>
                        </div>
                      </div>
                    </div>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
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

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={mutation.isPending}>
              Cancel
            </Button>
          </DialogClose>
          <Button 
            type="button" 
            onClick={onSubmit} 
            disabled={mutation.isPending || emailsText.trim() === ''}
          >
            {mutation.isPending ? 'Sending…' : 'Send Invitations'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

