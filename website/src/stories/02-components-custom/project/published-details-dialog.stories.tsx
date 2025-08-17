import type { Meta, StoryObj } from '@storybook/react'
import * as React from 'react'
import { PublishedDetailsDialog } from '@/components/custom/project/submissions/PublishedDetailsDialog'

const meta = {
  title: 'Components (custom)/Project/PublishedDetailsDialog',
  component: PublishedDetailsDialog,
  tags: ['autodocs'],
  argTypes: {},
} satisfies Meta<typeof PublishedDetailsDialog>

export default meta
type Story = StoryObj<typeof meta>

export const OpenWithRecord: Story = {
  render: () => {
    const Wrapper = () => {
      const [open, setOpen] = React.useState(true)
      return (
        <div className="p-6">
          <PublishedDetailsDialog
            open={open}
            onOpenChange={setOpen}
            projectId="proj_1"
            submissionId="sub_1"
            loading={false}
            data={{
              accession: 'PRJSUB_1',
              url: 'https://example.org/repository/record/sub_1',
              publishedAt: new Date().toISOString(),
            }}
            onRefresh={() => {}}
          />
        </div>
      )
    }
    return <Wrapper />
  },
}

export const Loading: Story = {
  render: () => {
    const Wrapper = () => {
      const [open, setOpen] = React.useState(true)
      return (
        <div className="p-6">
          <PublishedDetailsDialog
            open={open}
            onOpenChange={setOpen}
            projectId="proj_1"
            submissionId="sub_1"
            loading={true}
            data={undefined}
            onRefresh={() => {}}
          />
        </div>
      )
    }
    return <Wrapper />
  },
}

export const NotPublished: Story = {
  render: () => {
    const Wrapper = () => {
      const [open, setOpen] = React.useState(true)
      return (
        <div className="p-6">
          <PublishedDetailsDialog
            open={open}
            onOpenChange={setOpen}
            projectId="proj_1"
            submissionId="sub_2"
            loading={false}
            data={null}
            onRefresh={() => {}}
          />
        </div>
      )
    }
    return <Wrapper />
  },
}