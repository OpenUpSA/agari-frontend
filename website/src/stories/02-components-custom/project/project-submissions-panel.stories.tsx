import type { Meta, StoryObj } from '@storybook/react'
import * as React from 'react'
import { ProjectSubmissionsPanel, type SubmissionRow } from '@/components/custom/project/ProjectSubmissionsPanel'

const meta = {
  title: 'Components (custom)/Project/ProjectSubmissionsPanel',
  component: ProjectSubmissionsPanel,
  tags: ['autodocs'],
  argTypes: {},
} satisfies Meta<typeof ProjectSubmissionsPanel>

export default meta
type Story = StoryObj<typeof meta>

const rows: SubmissionRow[] = [
  { id: 'sub_1', name: '2025-08-17_batch_A', technology: 'Illumina', createdAt: new Date().toISOString(), status: 'ready' },
  { id: 'sub_2', name: '2025-08-16_batch_B', technology: 'Oxford Nanopore', createdAt: new Date(Date.now() - 86400000).toISOString(), status: 'processing' },
  { id: 'sub_3', name: '2025-08-10_batch_C', technology: 'PacBio', createdAt: new Date(Date.now() - 6 * 86400000).toISOString(), status: 'failed' },
]

export const Default: Story = {
  render: () => (
    <div className="p-6">
      <ProjectSubmissionsPanel
        projectId="proj_1"
        rows={rows}
        loading={false}
        onUpload={() => {}}
        onViewData={() => {}}
        onDownloadDetails={() => {}}
        onPublishedDetails={() => {}}
      />
    </div>
  ),
}

export const Empty: Story = {
  render: () => (
    <div className="p-6">
      <ProjectSubmissionsPanel projectId="proj_1" rows={[]} loading={false} onUpload={() => {}} />
    </div>
  ),
}