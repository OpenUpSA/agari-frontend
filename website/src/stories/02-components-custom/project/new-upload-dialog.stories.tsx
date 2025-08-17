import type { Meta, StoryObj } from '@storybook/react'
import * as React from 'react'
import { NewUploadDialog } from '@/components/custom/project/submissions/NewUploadDialog'

const meta = {
  title: 'Components (custom)/Project/NewUploadDialog',
  component: NewUploadDialog,
  tags: ['autodocs'],
  argTypes: {},
} satisfies Meta<typeof NewUploadDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Open: Story = {
  render: () => {
    const Wrapper = () => {
      const [open, setOpen] = React.useState(true)
      return (
        <div className="p-6">
          <NewUploadDialog
            open={open}
            onOpenChange={setOpen}
            projectId="proj_1"
            onSubmit={() => {}}
            submitting={false}
          />
        </div>
      )
    }
    return <Wrapper />
  },
}