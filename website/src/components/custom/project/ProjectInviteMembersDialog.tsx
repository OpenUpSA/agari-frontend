import * as React from 'react'
import axios from 'axios'
import { useMutation } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { ChevronDown, Search, Shield, Pencil, Eye } from 'lucide-react'

export type InviteRole = 'Admin' | 'Contributor' | 'Viewer'

export interface InviteMembersDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  projectId: string
  defaultRole?: InviteRole
  onSuccess?: (invited: string[]) => void
}

const roleInfo: Record<InviteRole, { icon: React.FC<React.SVGProps<SVGSVGElement>>, description: string }> = {
  Admin: { icon: Shield, description: "Can edit project details, add members, and upload data to this project." },
  Contributor: { icon: Pencil, description: "Can upload data to this project." },
  Viewer: { icon: Eye, description: "Can view and download data from this project." }
}

const mockExistingMembers = [
  { id: '1', name: 'Aaron Klug', email: 'contributor1@lab.bio' },
  { id: '2', name: 'Jeffrey Marks', email: 'viewer1@lab.bio'}
]

function parseEmails(raw: string): string[] {
  return raw
    .split(/[,\n\r\s]+/g)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export function ProjectInviteMembersDialog({
  open,
  onOpenChange,
  projectId,
  defaultRole = 'Contributor',
  onSuccess,
}: InviteMembersDialogProps) {
  const [emailsText, setEmailsText] = React.useState('')
  const [role, setRole] = React.useState<InviteRole>(defaultRole)
  const [localError, setLocalError] = React.useState<string | null>(null)
  const [memberSearch, setMemberSearch] = React.useState('')
  const [selectedMembers, setSelectedMembers] = React.useState<Map<string, InviteRole>>(new Map())

  const mutation = useMutation({
    mutationFn: async (payload: { invitations: { email: string; role: InviteRole }[] }) => {
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      return { 
        success: true, 
        invited: payload.invitations.map(inv => inv.email) 
      };
      
    },
    onSuccess: (data) => {
      onSuccess?.(data.invited)
      resetState()
      onOpenChange(false)
    },
  })

  const resetState = () => {
    setEmailsText('')
    setRole(defaultRole)
    setLocalError(null)
    setMemberSearch('')
    setSelectedMembers(new Map())
  }

  const handleClose = (newOpenState: boolean) => {
    if (!newOpenState && !mutation.isPending) {
      resetState()
    }
    onOpenChange(newOpenState)
  }

  const onSubmit = () => {
    setLocalError(null)
    const emails = parseEmails(emailsText)
    
    const invitations: { email: string; role: InviteRole }[] = []
    
    emails.forEach(email => {
      invitations.push({ email, role })
    })
    
    Array.from(selectedMembers.entries()).forEach(([memberId, memberRole]) => {
      const member = mockExistingMembers.find(m => m.id === memberId)
      if (member?.email) {
        invitations.push({ email: member.email, role: memberRole })
      }
    })
    
    if (invitations.length === 0) {
      setLocalError('Enter at least one valid email address or select existing members.')
      return
    }
    
    const invalid = emails.filter((e) => !isValidEmail(e))
    if (invalid.length > 0) {
      setLocalError(`Invalid email${invalid.length > 1 ? 's' : ''}: ${invalid.slice(0, 3).join(', ')}${invalid.length > 3 ? '…' : ''}`)
      return
    }
    
    mutation.mutate({ invitations })
  }

  const handleMemberToggle = (memberId: string, checked: boolean) => {
    const newSelection = new Map(selectedMembers)
    if (checked) {
      newSelection.set(memberId, defaultRole)
    } else {
      newSelection.delete(memberId)
    }
    setSelectedMembers(newSelection)
  }

  const handleMemberRoleChange = (memberId: string, newRole: InviteRole) => {
    const newSelection = new Map(selectedMembers)
    if (newSelection.has(memberId)) {
      newSelection.set(memberId, newRole)
    }
    setSelectedMembers(newSelection)
  }

  const filteredExistingMembers = React.useMemo(() => 
    mockExistingMembers.filter(member => 
      member.name.toLowerCase().includes(memberSearch.toLowerCase()) || 
      member.email.toLowerCase().includes(memberSearch.toLowerCase())
    ), 
    [memberSearch]
  )

  const serverError =
    (mutation.error as any)?.response?.data?.error ||
    (mutation.error as Error | undefined)?.message ||
    null

  const NewMemberRoleIcon = roleInfo[role].icon

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[700px]" showCloseButton={!mutation.isPending}>
        <DialogHeader>
          <DialogTitle>Invite Members</DialogTitle>
          <DialogDescription>Add new or existing members to this project.</DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto -mx-6 px-6">
          <div className="py-4 space-y-6 min-h-[350px]">
            <div className="space-y-2">
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Invite new members</h3>
              <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                <div className="flex-grow w-full space-y-2">
                  <Textarea
                    value={emailsText}
                    onChange={(e) => setEmailsText(e.target.value)}
                    rows={3}
                    placeholder="Enter one or more email addresses, separated by commas."
                    disabled={mutation.isPending}
                  />
                </div>
                <div className="w-full sm:w-48 flex-shrink-0 flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-gray-900 dark:text-gray-100">New member role</label>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" className="w-full justify-between" disabled={mutation.isPending}>
                        <span className="flex items-center gap-2">
                          {NewMemberRoleIcon && <NewMemberRoleIcon className="h-4 w-4 text-gray-500 dark:text-gray-400" />}
                          {role}
                        </span>
                        <ChevronDown className="h-4 w-4 opacity-50" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-80 p-2 space-y-1">
                      {Object.entries(roleInfo).map(([roleName, { icon: Icon, description }]) => (
                        <DropdownMenuItem
                          key={roleName}
                          onSelect={() => setRole(roleName as InviteRole)}
                          onPointerDown={(e) => e.stopPropagation()}
                          className="p-0 focus:bg-transparent dark:focus:bg-transparent hover:bg-transparent dark:hover:bg-transparent rounded-md transition-none h-auto"
                        >
                          <div className={`w-full text-left p-3 rounded-md border-2 transition-colors ${role === roleName ? 'border-green-800 bg-green-50/50 dark:bg-green-900/20' : 'border-gray-200 dark:border-gray-700'} hover:bg-gray-100/50 dark:hover:bg-gray-800/50`}>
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
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Add existing members</h3>
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 dark:text-gray-400" />
                <Input
                  placeholder="Search by name or email..."
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  className="pl-9"
                  disabled={mutation.isPending}
                />
              </div>
              <div className="rounded-md border border-gray-200 dark:border-gray-800">
                <div className="divide-y divide-gray-200 dark:divide-gray-800 max-h-64 overflow-y-auto">
                  {filteredExistingMembers.length > 0 ? (
                    filteredExistingMembers.map(member => {
                      const isAdded = selectedMembers.has(member.id)
                      const memberRole = selectedMembers.get(member.id) || defaultRole
                      const RoleIcon = roleInfo[memberRole]?.icon

                      return (
                        <div key={member.id} className={`flex items-center gap-4 p-4 ${isAdded ? 'bg-green-50/30 dark:bg-green-900/20' : ''}`}>
                          <div className="flex-shrink-0">
                            <Checkbox 
                              checked={isAdded} 
                              onCheckedChange={(checked) => handleMemberToggle(member.id, !!checked)}
                              disabled={mutation.isPending}
                            />
                          </div>
                          <div className="flex-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                            <div className="flex items-center gap-3">
                              <Avatar className="hidden sm:flex">
                                <AvatarFallback>{member.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium text-gray-900 dark:text-gray-50">{member.name}</p>
                                <p className="text-sm text-gray-500 dark:text-gray-400">{member.email}</p>
                              </div>
                            </div>
                            <div className="w-full sm:w-40 sm:flex-shrink-0">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="outline" size="sm" className="w-full justify-between" disabled={!isAdded || mutation.isPending}>
                                    <span className="flex items-center gap-2">
                                      {RoleIcon && <RoleIcon className="h-4 w-4 text-gray-500 dark:text-gray-400" />}
                                      {memberRole}
                                    </span>
                                    <ChevronDown className="h-4 w-4 opacity-50" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-80 p-2 space-y-1">
                                  {Object.entries(roleInfo).map(([roleName, { icon: Icon, description }]) => (
                                    <DropdownMenuItem
                                      key={roleName}
                                      onSelect={() => handleMemberRoleChange(member.id, roleName as InviteRole)}
                                      onPointerDown={(e) => e.stopPropagation()}
                                      className="p-0 focus:bg-transparent dark:focus:bg-transparent hover:bg-transparent dark:hover:bg-transparent rounded-md transition-none h-auto"
                                    >
                                      <div className={`w-full text-left p-3 rounded-md border-2 transition-colors ${memberRole === roleName ? 'border-green-800 bg-green-50/50 dark:bg-green-900/20' : 'border-gray-200 dark:border-gray-700'} hover:bg-gray-100/50 dark:hover:bg-gray-800/50`}>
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
                        </div>
                      )
                    })
                  ) : (
                    <div className="h-24 flex items-center justify-center text-sm text-gray-500 dark:text-gray-400">
                      No available members found.
                    </div>
                  )}
                </div>
              </div>
            </div>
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

        <DialogFooter className="pt-4">
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={mutation.isPending}>Cancel</Button>
          </DialogClose>
          <Button 
            type="button" 
            onClick={onSubmit} 
            disabled={mutation.isPending || (selectedMembers.size === 0 && emailsText.trim() === '')}
            className="bg-[var(--primary)] hover:bg-[var(--hover-primary)] text-[var(--primary-foreground)] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {mutation.isPending ? 'Sending…' : 'Add Members'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
