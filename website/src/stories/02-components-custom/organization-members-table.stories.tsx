import type { Meta, StoryObj } from '@storybook/react'
import * as React from 'react'
import { OrganizationMembersTable, type OrgMember } from '@/components/custom/settings/OrganizationMembersTable'

const meta = {
  title: 'Components (custom)/Settings/OrganizationMembersTable',
  component: OrganizationMembersTable,
  tags: ['autodocs'],
  argTypes: {},
} satisfies Meta<typeof OrganizationMembersTable>

export default meta
type Story = StoryObj<typeof meta>

const sampleMembers: OrgMember[] = [
  { id: 'u_1', name: 'Jane Doe', email: 'jane.doe@example.org', role: 'Owner' },
  { id: 'u_2', name: 'John Smith', email: 'john.smith@example.org', role: 'Admin' },
  { id: 'u_3', name: 'Alice Johnson', email: 'alice.j@example.org', role: 'Member' },
]

export const Default: Story = {
  render: () => (
    <div className="p-6">
      <OrganizationMembersTable
        members={sampleMembers}
        onInviteClick={() => {}}
        onRoleChange={() => {}}
        onRemove={() => {}}
      />
    </div>
  ),
}

export const Empty: Story = {
  render: () => (
    <div className="p-6">
      <OrganizationMembersTable
        members={[]}
        onInviteClick={() => {}}
        onRoleChange={() => {}}
        onRemove={() => {}}
      />
    </div>
  ),
}