import type { Meta, StoryObj } from '@storybook/react-vite'
import { ProjectSettingsPanel, type ProjectSettingsForm } from '@/components/custom/project/ProjectSettingsPanel'

function ProjectSettingsScreen() {
  const initial: ProjectSettingsForm = {
    allowUploads: true,
    requireApproval: true,
    notifyOnUpload: true,
  }

  return (
    <div className="min-h-screen bg-neutral-50 p-6">
      <h1 className="text-3xl font-bold tracking-tight text-gray-900">Project</h1>
      <div className="mt-6">
        <ProjectSettingsPanel projectId="proj_1" initial={initial} saving={false} onSave={() => {}} />
      </div>
    </div>
  )
}

const meta = {
  title: 'Screens/Project',
  component: ProjectSettingsScreen,
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta<typeof ProjectSettingsScreen>

export default meta
type Story = StoryObj<typeof meta>

export const Settings: Story = {}