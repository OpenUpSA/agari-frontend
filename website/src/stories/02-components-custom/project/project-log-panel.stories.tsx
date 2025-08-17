import type { Meta, StoryObj } from '@storybook/react'
import * as React from 'react'
import { ProjectLogPanel, type ActivityRow } from '@/components/custom/project/ProjectLogPanel'

const meta = {
  title: 'Components (custom)/Project/ProjectLogPanel',
  component: ProjectLogPanel,
  tags: ['autodocs'],
  argTypes: {},
} satisfies Meta<typeof ProjectLogPanel>

export default meta
type Story = StoryObj<typeof meta>

const rows: ActivityRow[] = [
  { id: 'act_1', ts: new Date().toISOString(), actor: 'Jane Doe', action: 'created_project' },
  { id: 'act_2', ts: new Date().toISOString(), actor: 'John Smith', action: 'uploaded_submission', meta: { submissionId: 'sub_1' } },
  { id: 'act_3', ts: new Date().toISOString(), actor: 'System', action: 'updated_project', meta: { status: 'active' } },
]

export const Default: Story = {
  render: () => (
    <div className="p-6">
      <ProjectLogPanel projectId="proj_1" rows={rows} loading={false} />
    </div>
  ),
}

export const Empty: Story = {
  render: () => (
    <div className="p-6">
      <ProjectLogPanel projectId="proj_1" rows={[]} loading={false} />
    </div>
  ),
}

export const Loading: Story = {
  render: () => (
    <div className="p-6">
      <ProjectLogPanel projectId="proj_1" rows={[]} loading={true} />
    </div>
  ),
}