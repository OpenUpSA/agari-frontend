import type { Meta, StoryObj } from '@storybook/react-vite'
import { ProjectDetailsPanel, type ProjectDetailsForm } from '@/components/custom/project/ProjectDetailsPanel'

function ProjectDetailsScreen() {
  const initial: ProjectDetailsForm = {
    name: 'Cholera Surveillance 2025',
    description: 'National cholera genomic surveillance program.',
    status: 'active',
    owner: 'Dr Jane Doe',
  }

  return (
    <div className="min-h-screen bg-neutral-50 p-6">
      <h1 className="text-3xl font-bold tracking-tight text-gray-900">Project</h1>
      <div className="mt-6">
        <ProjectDetailsPanel projectId="proj_1" initial={initial} saving={false} onSave={() => {}} />
      </div>
    </div>
  )
}

const meta = {
  title: 'Screens/Project',
  component: ProjectDetailsScreen,
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta<typeof ProjectDetailsScreen>

export default meta
type Story = StoryObj<typeof meta>

export const Details: Story = {}