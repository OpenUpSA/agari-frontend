import * as React from 'react'
import axios from 'axios'
import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { OrganizationMembersTable, type OrgMember } from '@/components/custom/settings/OrganizationMembersTable'
import { InviteMembersDialog } from '@/components/custom/settings/InviteMembersDialog'
import { SettingsSkeleton } from '@/components/custom/settings/SettingsSkeleton'

const fetchMembers = async (): Promise<OrgMember[]> => {
  const res = await axios.get('http://localhost:3001/org/members')
  return (res.data?.members ?? []) as OrgMember[]
}

function MembersSettingsRoute() {
  const queryClient = useQueryClient()
  const [inviteOpen, setInviteOpen] = React.useState(false)

  // Load members
  const membersQuery = useQuery({
    queryKey: ['org', 'members'],
    queryFn: fetchMembers,
  })

  // Change role
  const roleMutation = useMutation({
    mutationFn: async (payload: { id: string; role: OrgMember['role'] }) => {
      const res = await axios.patch(`http://localhost:3001/org/members/${payload.id}/role`, {
        role: payload.role,
      })
      return res.data as OrgMember
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['org', 'members'] })
    },
  })

  // Remove member
  const removeMutation = useMutation({
    mutationFn: async (memberId: string) => {
      const res = await axios.delete(`http://localhost:3001/org/members/${memberId}`)
      return res.data as { success: boolean }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['org', 'members'] })
    },
  })

  const handleRoleChange = (memberId: string, role: OrgMember['role']) => {
    roleMutation.mutate({ id: memberId, role })
  }

  const handleRemove = (memberId: string) => {
    removeMutation.mutate(memberId)
  }

  if (membersQuery.isLoading) {
    return <SettingsSkeleton />
  }

  const members = membersQuery.data ?? []

  return (
    <div className="space-y-4">
      <OrganizationMembersTable
        members={members}
        onInviteClick={() => setInviteOpen(true)}
        onRoleChange={handleRoleChange}
        onRemove={handleRemove}
      />

      <InviteMembersDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        defaultRole="Member"
        onSuccess={() => {
          // Refresh list after successful invites
          queryClient.invalidateQueries({ queryKey: ['org', 'members'] })
        }}
      />
    </div>
  )
}

export const Route = createFileRoute('/settings/members')({
  component: MembersSettingsRoute,
})