import type { Meta, StoryObj } from '@storybook/react'
import * as React from 'react'
import { InviteMembersDialog } from '@/components/custom/settings/InviteMembersDialog'

const meta = {
  title: 'Components (custom)/Settings/InviteMembersDialog',
  component: InviteMembersDialog,
  tags: ['autodocs'],
  argTypes: {},
} satisfies Meta<typeof InviteMembersDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Open: Story = {
  render: () => {
    const Wrapper = () => {
      const [open, setOpen] = React.useState(true)
      return (
        <div className="p-6">
          <InviteMembersDialog open={open} onOpenChange={setOpen} defaultRole="Member" onSuccess={() => {}} />
        </div>
      )
    }
    return <Wrapper />
  },
}