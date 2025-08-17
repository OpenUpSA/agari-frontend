import type { Meta, StoryObj } from '@storybook/react'
import * as React from 'react'
import { DownloadDetailsDialog } from '@/components/custom/project/submissions/DownloadDetailsDialog'

const meta = {
  title: 'Components (custom)/Project/DownloadDetailsDialog',
  component: DownloadDetailsDialog,
  tags: ['autodocs'],
  argTypes: {},
} satisfies Meta<typeof DownloadDetailsDialog>

export default meta
type Story = StoryObj<typeof meta>

export const OpenWithFiles: Story = {
  render: () => {
    const Wrapper = () => {
      const [open, setOpen] = React.useState(true)
      return (
        <div className="p-6">
          <DownloadDetailsDialog
            open={open}
            onOpenChange={setOpen}
            projectId="proj_1"
            submissionId="sub_1"
            loading={false}
            data={{
              files: [
                { name: '2025-08-17_batch_A.fastq.gz', size: 12_345_678 },
                { name: '2025-08-17_batch_A_metadata.json', size: 1_234 },
              ],
            }}
            onRefresh={() => {}}
            onDownloadAll={() => {}}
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
          <DownloadDetailsDialog
            open={open}
            onOpenChange={setOpen}
            projectId="proj_1"
            submissionId="sub_1"
            loading={true}
            data={undefined}
            onRefresh={() => {}}
            onDownloadAll={() => {}}
          />
        </div>
      )
    }
    return <Wrapper />
  },
}

export const NoFiles: Story = {
  render: () => {
    const Wrapper = () => {
      const [open, setOpen] = React.useState(true)
      return (
        <div className="p-6">
          <DownloadDetailsDialog
            open={open}
            onOpenChange={setOpen}
            projectId="proj_1"
            submissionId="sub_2"
            loading={false}
            data={{ files: [] }}
            onRefresh={() => {}}
            onDownloadAll={() => {}}
          />
        </div>
      )
    }
    return <Wrapper />
  },
}