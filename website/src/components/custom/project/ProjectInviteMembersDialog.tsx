import * as React from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Search, Shield, Pencil, Eye } from 'lucide-react'
import { authService } from '@/services/authService'
import { folioApi } from '@/utils/apiClient'
import { toast } from 'sonner'

export type InviteRole = 'Admin' | 'Contributor' | 'Viewer'

export interface InviteMembersDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  projectId: string
  defaultRole?: InviteRole
  onSuccess?: (invited: string[], selectedRole: InviteRole) => void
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

  const { data: allUsers, isLoading: isLoadingUsers } = useQuery({
    queryKey: ['all-users'],
    queryFn: async () => {
      const response = await folioApi.listAllUsers()
      if (!response.ok) {
        throw new Error('Failed to fetch users')
      }
      const data = await response.json()
      const usersList = data.users || data || []
      return usersList.map((user: any) => ({
        id: user.user_id || user.id,
        name: user.name || user.full_name || user.username || user.email?.split('@')[0] || 'Unknown User',
        email: user.email,
        username: user.username
      }))
    },
    enabled: open,
    staleTime: 5 * 60 * 1000,
  })

  const mutation = useMutation({
    mutationFn: async (payload: { invitations: { email: string; role: InviteRole }[] }) => {
      const results = []
      const errors = []
      
      const roleMap: Record<InviteRole, string> = {
        'Admin': 'project-admin',
        'Contributor': 'project-contributor',
        'Viewer': 'project-viewer'
      }
      
      for (const invitation of payload.invitations) {
        try {
          const inviteResponse = await authService.inviteUserWithRole(
            invitation.email,
            false,
            projectId
          )
          
          const backendRole = roleMap[invitation.role]
          
          await folioApi.addUserToProject(projectId, {
            user_id: inviteResponse.user_id,
            role: backendRole
          })
          
          const attributeKey = backendRole as 'project-admin' | 'project-contributor' | 'project-viewer'
          await folioApi.assignUserRole({
            user_id: inviteResponse.user_id,
            attributes: {
              [attributeKey]: [projectId]
            }
          })
          
          await authService.inviteUserWithRole(
            invitation.email,
            true,
            projectId,
            invitation.role
          )
          
          results.push(invitation.email)
          
        } catch (error) {
          console.error(`Failed to invite ${invitation.email}:`, error)
          const errorMessage = error instanceof Error ? error.message : 'Unknown error'
          errors.push(`${invitation.email}: ${errorMessage}`)
        }
      }

      if (errors.length > 0 && results.length === 0) {
        throw new Error(`Failed to send invitations:\n${errors.join('\n')}`)
      }
      
      return { 
        success: true, 
        invited: results,
        errors: errors.length > 0 ? errors : undefined
      }
    },
    onSuccess: (data) => {
      setIsProcessing(false)
      
      if (data.invited.length > 0) {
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
                <p className="text-sm font-semibold">Invitations sent successfully.</p>
              </div>
            </div>
          )
        }
        onSuccess?.(data.invited, role)
      }
    },
    onError: (error) => {
      setIsProcessing(false)
      
      console.error('Invitation mutation failed:', error)
      const errorMessage = error instanceof Error ? error.message : 'Failed to send invitations'
      toast.error(errorMessage)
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

  const handleClose = (newOpenState: boolean) => {
    if (!newOpenState && !mutation.isPending) {
      resetState()
    }
    onOpenChange(newOpenState)
  }

  const onSubmit = () => {
    if (isProcessing) return
    
    setLocalError(null)
    setIsProcessing(true)
    
    toast.dismiss()
    
    const emails = parseEmails(emailsText)
    
    const invitations: { email: string; role: InviteRole }[] = []
    
    emails.forEach(email => {
      invitations.push({ email, role })
    })
    
    Array.from(selectedMembers.entries()).forEach(([memberId, memberRole]) => {
      const member = allUsers?.find((m: any) => m.id === memberId)
      if (member?.email) {
        invitations.push({ email: member.email, role: memberRole })
      }
    })
    
    if (invitations.length === 0) {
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
    
    mutation.mutate({ invitations })
    
    toast.info(`Sending ${invitations.length} invitation${invitations.length > 1 ? 's' : ''}...`)
    resetState()
    onOpenChange(false)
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
    
    return allUsers.filter((member: any) => 
      member.name.toLowerCase().includes(memberSearch.toLowerCase()) || 
      member.email.toLowerCase().includes(memberSearch.toLowerCase())
    )
  }, [allUsers, memberSearch])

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
                  <Select value={role} onValueChange={(value) => setRole(value as InviteRole)} disabled={mutation.isPending}>
                    <SelectTrigger className="w-full">
                      <SelectValue>
                        <span className="flex items-center gap-2">
                          {NewMemberRoleIcon && <NewMemberRoleIcon className="h-4 w-4 text-gray-500 dark:text-gray-400" />}
                          {role}
                        </span>
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent className="z-[100] w-80 p-3" align="start">
                      <div className="space-y-2">
                        {Object.entries(roleInfo).map(([roleName, { icon: Icon, description }]) => (
                          <SelectItem 
                            key={roleName} 
                            value={roleName}
                            className="p-0 focus:bg-transparent data-[highlighted]:bg-transparent w-full"
                          >
                            <div className={`w-full p-3 rounded-md border transition-colors cursor-pointer min-h-[80px] flex ${role === roleName ? 'border-green-800 bg-green-50' : 'border-gray-200 hover:border-gray-300'}`}>
                              <div className="flex items-start gap-3 w-full">
                                <div className={`flex items-center justify-center w-4 h-4 border-2 rounded-full mt-0.5 flex-shrink-0 ${role === roleName ? 'border-green-800 bg-green-800' : 'border-gray-300'}`}>
                                  {role === roleName && (
                                    <div className="w-2 h-2 bg-white rounded-full"></div>
                                  )}
                                </div>
                                <Icon className="h-5 w-5 mt-0.5 text-gray-600 flex-shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-gray-900">{roleName}</p>
                                  <p className="text-sm text-gray-500 leading-tight">{description}</p>
                                </div>
                              </div>
                            </div>
                          </SelectItem>
                        ))}
                      </div>
                    </SelectContent>
                  </Select>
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
                            <div className="w-full sm:w-40 sm:flex-shrink-0">
                              <Select 
                                value={memberRole} 
                                onValueChange={(value) => handleMemberRoleChange(member.id, value as InviteRole)} 
                                disabled={!isAdded || mutation.isPending}
                              >
                                <SelectTrigger className="w-full" size="sm">
                                  <SelectValue>
                                    <span className="flex items-center gap-2">
                                      {RoleIcon && <RoleIcon className="h-4 w-4 text-gray-500 dark:text-gray-400" />}
                                      {memberRole}
                                    </span>
                                  </SelectValue>
                                </SelectTrigger>
                                <SelectContent className="z-[100] w-80 p-3" align="start">
                                  <div className="space-y-2">
                                    {Object.entries(roleInfo).map(([roleName, { icon: Icon, description }]) => (
                                      <SelectItem 
                                        key={roleName} 
                                        value={roleName}
                                        className="p-0 focus:bg-transparent data-[highlighted]:bg-transparent w-full"
                                      >
                                        <div className={`w-full p-3 rounded-md border transition-colors cursor-pointer min-h-[80px] flex ${memberRole === roleName ? 'border-green-800 bg-green-50' : 'border-gray-200 hover:border-gray-300'}`}>
                                          <div className="flex items-start gap-3 w-full">
                                            <div className={`flex items-center justify-center w-4 h-4 border-2 rounded-full mt-0.5 flex-shrink-0 ${memberRole === roleName ? 'border-green-800 bg-green-800' : 'border-gray-300'}`}>
                                              {memberRole === roleName && (
                                                <div className="w-2 h-2 bg-white rounded-full"></div>
                                              )}
                                            </div>
                                            <Icon className="h-5 w-5 mt-0.5 text-gray-600 flex-shrink-0" />
                                            <div className="flex-1 min-w-0">
                                              <p className="font-medium text-gray-900">{roleName}</p>
                                              <p className="text-sm text-gray-500 leading-tight">{description}</p>
                                            </div>
                                          </div>
                                        </div>
                                      </SelectItem>
                                    ))}
                                  </div>
                                </SelectContent>
                              </Select>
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
