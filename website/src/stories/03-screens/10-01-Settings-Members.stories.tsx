import type { Meta, StoryObj } from '@storybook/react-vite'
import * as React from 'react'
import { OrganizationMembersTable, type OrgMember } from '@/components/custom/settings/OrganizationMembersTable'
import { InviteMembersDialog } from '@/components/custom/settings/InviteMembersDialog'

function SettingsMembersListScreen() {
  const [inviteOpen, setInviteOpen] = React.useState(false)
  const members: OrgMember[] = [
    { id: 'u_1', name: 'Jane Doe', email: 'jane.doe@example.org', role: 'Owner' },
    { id: 'u_2', name: 'John Smith', email: 'john.smith@example.org', role: 'Admin' },
    { id: 'u_3', name: 'Alice Johnson', email: 'alice.j@example.org', role: 'Member' },
  ]
  return (
    <div className="min-h-screen bg-neutral-50 p-6">
      <h1 className="text-3xl font-bold tracking-tight text-gray-900">Settings</h1>
      <div className="mt-6">
        <OrganizationMembersTable
          members={members}
          onInviteClick={() => setInviteOpen(true)}
          onRoleChange={() => {}}
          onRemove={() => {}}
        />
      </div>
      <InviteMembersDialog open={inviteOpen} onOpenChange={setInviteOpen} defaultRole="Member" onSuccess={() => {}} />
    </div>
  )
}

function SettingsMembersEmptyScreen() {
  const [inviteOpen, setInviteOpen] = React.useState(false)
  return (
    <div className="min-h-screen bg-neutral-50 p-6">
      <h1 className="text-3xl font-bold tracking-tight text-gray-900">Settings</h1>
      <div className="mt-6">
        <OrganizationMembersTable
          members={[]}
          onInviteClick={() => setInviteOpen(true)}
          onRoleChange={() => {}}
          onRemove={() => {}}
        />
      </div>
      <InviteMembersDialog open={inviteOpen} onOpenChange={setInviteOpen} defaultRole="Member" onSuccess={() => {}} />
    </div>
  )
}

function SettingsMembersInviteOpenScreen() {
  const [inviteOpen, setInviteOpen] = React.useState(true)
  const members: OrgMember[] = [
    { id: 'u_1', name: 'Jane Doe', email: 'jane.doe@example.org', role: 'Owner' },
    { id: 'u_2', name: 'John Smith', email: 'john.smith@example.org', role: 'Admin' },
  ]
  return (
    <div className="min-h-screen bg-neutral-50 p-6">
      <h1 className="text-3xl font-bold tracking-tight text-gray-900">Settings</h1>
      <div className="mt-6">
        <OrganizationMembersTable
          members={members}
          onInviteClick={() => setInviteOpen(true)}
          onRoleChange={() => {}}
          onRemove={() => {}}
        />
      </div>
      <InviteMembersDialog open={inviteOpen} onOpenChange={setInviteOpen} defaultRole="Member" onSuccess={() => {}} />
    </div>
  )
}

const meta = {
  title: 'Screens/Settings',
  component: SettingsMembersListScreen,
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta<typeof SettingsMembersListScreen>

export default meta
type Story = StoryObj<typeof meta>

export const MembersList: Story = {
  render: () => <SettingsMembersListScreen />,
}

export const MembersEmpty: Story = {
  render: () => <SettingsMembersEmptyScreen />,
}

export const MembersInviteDialogOpen: Story = {
  render: () => <SettingsMembersInviteOpenScreen />,
}