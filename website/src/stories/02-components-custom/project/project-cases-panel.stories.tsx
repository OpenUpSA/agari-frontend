import type { Meta, StoryObj } from '@storybook/react'
import * as React from 'react'
import { ProjectCasesPanel, type CaseRow } from '@/components/custom/project/ProjectCasesPanel'

const meta = {
  title: 'Components (custom)/Project/ProjectCasesPanel',
  component: ProjectCasesPanel,
  tags: ['autodocs'],
  argTypes: {},
} satisfies Meta<typeof ProjectCasesPanel>

export default meta
type Story = StoryObj<typeof meta>

const rows: CaseRow[] = [
  { id: 'case_1', patientId: 'P-1001', age: 34, gender: 'female', country: 'ZA', status: 'confirmed', createdAt: new Date().toISOString() },
  { id: 'case_2', patientId: 'P-1002', age: 55, gender: 'male', country: 'ZA', status: 'recovered', createdAt: new Date().toISOString() },
  { id: 'case_3', patientId: 'P-1003', age: 41, gender: 'other', country: 'ZA', status: 'suspected', createdAt: new Date().toISOString() },
]

export const Default: Story = {
  render: () => (
    <div className="p-6">
      <ProjectCasesPanel projectId="proj_1" rows={rows} loading={false} />
    </div>
  ),
}

export const Empty: Story = {
  render: () => (
    <div className="p-6">
      <ProjectCasesPanel projectId="proj_1" rows={[]} loading={false} />
    </div>
  ),
}