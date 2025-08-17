import type { Meta, StoryObj } from '@storybook/react-vite'
import * as React from 'react'
import { ProjectCasesPanel, type CaseRow } from '@/components/custom/project/ProjectCasesPanel'

function ProjectCasesScreen() {
  const rows: CaseRow[] = [
    { id: 'case_1', patientId: 'P-1001', age: 34, gender: 'female', country: 'ZA', status: 'confirmed', createdAt: new Date().toISOString() },
    { id: 'case_2', patientId: 'P-1002', age: 55, gender: 'male', country: 'ZA', status: 'recovered', createdAt: new Date().toISOString() },
  ]
  return (
    <div className="min-h-screen bg-neutral-50 p-6">
      <h1 className="text-3xl font-bold tracking-tight text-gray-900">Project</h1>
      <div className="mt-6">
        <ProjectCasesPanel projectId="proj_1" rows={rows} loading={false} />
      </div>
    </div>
  )
}

const meta = {
  title: 'Screens/Project',
  component: ProjectCasesScreen,
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta<typeof ProjectCasesScreen>

export default meta
type Story = StoryObj<typeof meta>

export const Cases: Story = {}