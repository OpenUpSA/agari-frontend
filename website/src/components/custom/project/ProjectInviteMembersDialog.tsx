import * as React from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Search, Shield, Pencil, Eye, ChevronDown } from 'lucide-react'
import { authService } from '@/services/authService'
import { folioApi } from '@/utils/apiClient'
import { organisationService } from '@/services/organisationService'
import { toast } from 'sonner'

export type InviteRole = 'Admin' | 'Contributor' | 'Viewer'

export interface InviteMembersDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  projectId: string
  organizationId?: string
  defaultRole?: InviteRole
  onSuccess?: (invited: Array<{email: string; role: string}>) => void
}

const roleInfo: Record<InviteRole, { icon: React.FC<React.SVGProps<SVGSVGElement>>, description: string }> = {
  Admin: { icon: Shield, description: "Can edit project details, add members, and upload data to this project." },
  Contributor: { icon: Pencil, description: "Can upload data to this project." },
  Viewer: { icon: Eye, description: "Can view and download data from this project." }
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

export function ProjectInviteMembersDialog({
  open,
  onOpenChange,
  projectId,
  organizationId,
  defaultRole = 'Contributor',
  onSuccess,
}: InviteMembersDialogProps) {
  const [emailsText, setEmailsText] = React.useState('')
  const [role, setRole] = React.useState<InviteRole>(defaultRole)
  const [localError, setLocalError] = React.useState<string | null>(null)
  const [memberSearch, setMemberSearch] = React.useState('')
  const [selectedMembers, setSelectedMembers] = React.useState<Map<string, InviteRole>>(new Map())
  const [isProcessing, setIsProcessing] = React.useState(false)

  const { data: userInfo } = useQuery({
    queryKey: ['user-info'],
    queryFn: async () => {
      const response = await folioApi.getUserInfo()
      if (!response.ok) throw new Error('Failed to fetch user info')
      return await response.json()
    },
    staleTime: 10 * 60 * 1000,
  })

  const fetchMembers = async (orgId: string) => {
    try {
      const members = await organisationService.listOrganisationMembers(orgId)
      
      const mappedMembers = members
        .filter(member => member.role)
        .map(member => ({
          id: member.user_id,
          name: member.name ? `${member.name}${member.surname ? ` ${member.surname}` : ''}` : member.username || member.email?.split('@')[0] || 'Unknown User',
          email: member.email,
          role: member.role!,
          username: member.username
        }))
      
      return mappedMembers
    } catch (error) {
      console.error('Error fetching members:', error)
      throw error
    }
  }

  const { data: allUsers, isLoading: isLoadingUsers } = useQuery({
    queryKey: ['org', 'members', organizationId],
    queryFn: () => fetchMembers(organizationId!),
    enabled: !!organizationId,
  })

  const mutation = useMutation({
    mutationFn: async (payload: { 
      invitations: { email: string; role: InviteRole }[], 
      existingMembers: { userId: string; email: string; role: InviteRole }[] 
    }) => {
      const results = []
      const errors = []
      
      const roleMap: Record<InviteRole, string> = {
        'Admin': 'project-admin',
        'Contributor': 'project-contributor',
        'Viewer': 'project-viewer'
      }
      
      for (const invitation of payload.invitations) {
        try {
          const createUserResponse = await folioApi.createUser({
            email: invitation.email,
            redirect_uri: window.location.origin,
            send_email: false
          })
          
          if (!createUserResponse.ok) {
            throw new Error(`Failed to create user: ${createUserResponse.statusText}`)
          }
          
          const userData = await createUserResponse.json()
          const userId = userData.user_id
          
          const backendRole = roleMap[invitation.role]

          const addUserResponse = await folioApi.addUserToProject(projectId, {
            user_id: userId,
            role: backendRole,
            redirect_uri: window.location.origin,
            send_email: true
          })
          
          if (!addUserResponse.ok) {
            throw new Error(`Failed to add user to project: ${addUserResponse.statusText}`)
          }
          
          results.push({ email: invitation.email, role: invitation.role })
          
        } catch (error) {
          console.error(`Failed to invite ${invitation.email}:`, error)
          const errorMessage = error instanceof Error ? error.message : 'Unknown error'
          errors.push(`${invitation.email}: ${errorMessage}`)
        }
      }

      for (const member of payload.existingMembers) {
        try {
          const backendRole = roleMap[member.role]

          const addUserResponse = await folioApi.addUserToProject(projectId, {
            user_id: member.userId,
            role: backendRole,
            redirect_uri: window.location.origin,
            send_email: true
          })
          
          if (!addUserResponse.ok) {
            throw new Error(`Failed to add user to project: ${addUserResponse.statusText}`)
          }
          
          results.push({ email: member.email, role: member.role })
          
        } catch (error) {
          console.error(`Failed to add existing member ${member.email}:`, error)
          const errorMessage = error instanceof Error ? error.message : 'Unknown error'
          errors.push(`${member.email}: ${errorMessage}`)
        }
      }

      if (errors.length > 0 && results.length === 0) {
        throw new Error(`Failed to send all invitations:\n${errors.join('\n')}`)
      }
      
      return { 
        success: true, 
        invited: results,
        errors: errors.length > 0 ? errors : undefined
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
            toast(
              <div className="flex items-start">
                <div className="flex-shrink-0 pt-0.5 text-green-600 dark:text-green-400">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                    <path d="m9 11 3 3L22 4"></path>
                  </svg>
                </div>
                <div className="ml-3 flex-1">
                  <p className="text-sm font-semibold">Invitations sent successfully!</p>
                </div>
              </div>,
              { duration: 2000 }
            )
          }
          
          onSuccess?.(data.invited)
        }, 300)
      }
    },
    onError: (error) => {
      console.error('Invitation mutation failed:', error)
      const errorMessage = error instanceof Error ? error.message : 'Failed to send invitations'
      toast.error(errorMessage)
    },
    onSettled: () => {
      setIsProcessing(false)
    }
  })

  const resetState = () => {
    setEmailsText('')
    setRole(defaultRole)
    setLocalError(null)
    setMemberSearch('')
    setSelectedMembers(new Map())
    setIsProcessing(false)
  }

  const handleClose = (open: boolean) => {
    if (!open && !mutation.isPending) {
      resetState()
    }
    onOpenChange(open)
  }

  const onSubmit = () => {
    if (isProcessing) return
    
    setLocalError(null)
    setIsProcessing(true)
    
    toast.dismiss()
    
    const emails = parseEmails(emailsText)
    
    const invitations: { email: string; role: InviteRole }[] = []
    const existingMembers: { userId: string; email: string; role: InviteRole }[] = []
    const emailSet = new Set<string>()
    
    emails.forEach(email => {
      if (!emailSet.has(email)) {
        emailSet.add(email)
        invitations.push({ email, role })
      }
    })
    
    Array.from(selectedMembers.entries()).forEach(([memberId, memberRole]) => {
      const member = allUsers?.find((m: any) => m.id === memberId)
      if (member?.email && !emailSet.has(member.email)) {
        emailSet.add(member.email)
        existingMembers.push({ 
          userId: member.id, 
          email: member.email, 
          role: memberRole 
        })
      }
    })
    
    if (invitations.length === 0 && existingMembers.length === 0) {
      setLocalError('Enter at least one valid email address or select existing members.')
      setIsProcessing(false)
      return
    }
    
    const invalid = emails.filter((e) => !isValidEmail(e))
    if (invalid.length > 0) {
      setLocalError(`Invalid email${invalid.length > 1 ? 's' : ''}: ${invalid.slice(0, 3).join(', ')}${invalid.length > 3 ? '…' : ''}`)
      setIsProcessing(false)
      return
    }
    
    mutation.mutate({ invitations, existingMembers })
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

  const filteredExistingMembers = React.useMemo(() => {
    if (!allUsers) return []
    
    return allUsers.filter((member: any) => {
      const isCurrentUser = member.id === userInfo?.user_id || member.email === userInfo?.email
      if (isCurrentUser) return false
      
      return member.name.toLowerCase().includes(memberSearch.toLowerCase()) || 
             member.email.toLowerCase().includes(memberSearch.toLowerCase())
    })
  }, [allUsers, memberSearch, userInfo])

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
                    <DropdownMenuContent align="end" sideOffset={2} collisionPadding={10} className="w-72 p-2 space-y-2 z-[100] max-h-[400px] overflow-y-auto">
                      {Object.entries(roleInfo).map(([roleName, { icon: Icon, description }]) => (
                        <DropdownMenuItem
                          key={roleName}
                          onSelect={() => setRole(roleName as InviteRole)}
                          className="p-0 focus:bg-transparent dark:focus:bg-transparent hover:bg-transparent dark:hover:bg-transparent rounded-md transition-none h-auto cursor-pointer"
                        >
                          <div className={`w-full text-left p-3 rounded-md border-2 transition-colors ${role === roleName ? 'border-green-700 bg-green-50/50 dark:bg-green-900/20' : 'border-gray-200 dark:border-gray-700'} hover:bg-gray-100/50 dark:hover:bg-gray-800/50`}>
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
                  disabled={mutation.isPending || isLoadingUsers}
                />
              </div>
              <div className="rounded-md border border-gray-200 dark:border-gray-800">
                <div className="divide-y divide-gray-200 dark:divide-gray-800 max-h-64 overflow-y-auto">
                  {isLoadingUsers ? (
                    <div className="h-24 flex items-center justify-center text-sm text-gray-500 dark:text-gray-400">
                      Loading users...
                    </div>
                  ) : filteredExistingMembers.length > 0 ? (
                    filteredExistingMembers.map((member: any) => {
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
                              className="data-[state=checked]:bg-green-800 data-[state=checked]:border-green-800"
                            />
                          </div>
                          <div className="flex-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                            <div className="flex items-center gap-3">
                              <Avatar className="hidden sm:flex">
                                <AvatarFallback>{member.name.split(' ').map((n: string) => n[0]).join('').toUpperCase()}</AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium text-gray-900 dark:text-gray-50">{member.name}</p>
                                <p className="text-sm text-gray-500 dark:text-gray-400">{member.email}</p>
                              </div>
                            </div>
                            <div className="w-full sm:w-48 sm:flex-shrink-0">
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
                                <DropdownMenuContent align="end" sideOffset={2} collisionPadding={10} className="w-72 p-2 space-y-2 z-[100] max-h-[400px] overflow-y-auto">
                                  {Object.entries(roleInfo).map(([roleName, { icon: Icon, description }]) => (
                                    <DropdownMenuItem
                                      key={roleName}
                                      onSelect={() => handleMemberRoleChange(member.id, roleName as InviteRole)}
                                      className="p-0 focus:bg-transparent dark:focus:bg-transparent hover:bg-transparent dark:hover:bg-transparent rounded-md transition-none h-auto cursor-pointer"
                                    >
                                      <div className={`w-full text-left p-3 rounded-md border-2 transition-colors ${memberRole === roleName ? 'border-green-700 bg-green-50/50 dark:bg-green-900/20' : 'border-gray-200 dark:border-gray-700'} hover:bg-gray-100/50 dark:hover:bg-gray-800/50`}>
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
                      {memberSearch ? 'No users found matching your search.' : 'No available users found.'}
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
            className="bg-green-800 hover:bg-green-800/90 text-white disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {mutation.isPending ? 'Sending…' : 'Add Members'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}