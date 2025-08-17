import type { Meta, StoryObj } from '@storybook/react-vite'
import * as React from 'react'
import { ProjectSubmissionsPanel, type SubmissionRow } from '@/components/custom/project/ProjectSubmissionsPanel'

function ProjectSubmissionsListScreen() {
  const rows: SubmissionRow[] = [
    { id: 'sub_1', name: '2025-08-17_batch_A', technology: 'Illumina', createdAt: new Date().toISOString(), status: 'ready' },
    { id: 'sub_2', name: '2025-08-16_batch_B', technology: 'Oxford Nanopore', createdAt: new Date(Date.now() - 86400000).toISOString(), status: 'processing' },
  ]
  return (
    <div className="min-h-screen bg-neutral-50 p-6">
      <h1 className="text-3xl font-bold tracking-tight text-gray-900">Project</h1>
      <div className="mt-6">
        <ProjectSubmissionsPanel projectId="proj_1" rows={rows} loading={false} onUpload={() => {}} />
      </div>
    </div>
  )
}

function ProjectSubmissionsEmptyScreen() {
  return (
    <div className="min-h-screen bg-neutral-50 p-6">
      <h1 className="text-3xl font-bold tracking-tight text-gray-900">Project</h1>
      <div className="mt-6">
        <ProjectSubmissionsPanel projectId="proj_1" rows={[]} loading={false} onUpload={() => {}} />
      </div>
    </div>
  )
}

const meta = {
  title: 'Screens/Project',
  component: ProjectSubmissionsListScreen,
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta<typeof ProjectSubmissionsListScreen>

export default meta
type Story = StoryObj<typeof meta>

export const SubmissionsList: Story = {
  render: () => <ProjectSubmissionsListScreen />,
}

export const SubmissionsEmpty: Story = {
  render: () => <ProjectSubmissionsEmptyScreen />,
}