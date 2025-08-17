import type { Meta, StoryObj } from '@storybook/react'
import * as React from 'react'
import { ViewSubmissionDataDialog } from '@/components/custom/project/submissions/ViewSubmissionDataDialog'

const meta = {
  title: 'Components (custom)/Project/ViewSubmissionDataDialog',
  component: ViewSubmissionDataDialog,
  tags: ['autodocs'],
  argTypes: {},
} satisfies Meta<typeof ViewSubmissionDataDialog>

export default meta
type Story = StoryObj<typeof meta>

export const OpenWithData: Story = {
  render: () => {
    const Wrapper = () => {
      const [open, setOpen] = React.useState(true)
      return (
        <div className="p-6">
          <ViewSubmissionDataDialog
            open={open}
            onOpenChange={setOpen}
            projectId="proj_1"
            submissionId="sub_1"
            loading={false}
            data={{
              preview: {
                reads: 1250000,
                gc: 48.2,
                coverage: 36.7,
                n50: 14500,
              }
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
          <ViewSubmissionDataDialog
            open={open}
            onOpenChange={setOpen}
            projectId="proj_1"
            submissionId="sub_1"
            loading={true}
            data={null}
            onRefresh={() => {}}
          />
        </div>
      )
    }
    return <Wrapper />
  },
}

export const NoData: Story = {
  render: () => {
    const Wrapper = () => {
      const [open, setOpen] = React.useState(true)
      return (
        <div className="p-6">
          <ViewSubmissionDataDialog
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