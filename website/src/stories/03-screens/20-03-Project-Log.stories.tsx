import type { Meta, StoryObj } from '@storybook/react-vite'
import * as React from 'react'
import { ProjectLogPanel, type ActivityRow } from '@/components/custom/project/ProjectLogPanel'

function ProjectLogScreen() {
  const rows: ActivityRow[] = [
    { id: 'act_1', projectId: 'proj_1' as any, ts: new Date().toISOString(), actor: 'Jane Doe', action: 'created_project' },
    { id: 'act_2', projectId: 'proj_1' as any, ts: new Date().toISOString(), actor: 'John Smith', action: 'uploaded_submission', meta: { submissionId: 'sub_1' } },
  ] as any

  return (
    <div className="min-h-screen bg-neutral-50 p-6">
      <h1 className="text-3xl font-bold tracking-tight text-gray-900">Project</h1>
      <div className="mt-6">
        <ProjectLogPanel projectId="proj_1" rows={rows} loading={false} />
      </div>
    </div>
  )
}

const meta = {
  title: 'Screens/Project',
  component: ProjectLogScreen,
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta<typeof ProjectLogScreen>

export default meta
type Story = StoryObj<typeof meta>

export const Log: Story = {}