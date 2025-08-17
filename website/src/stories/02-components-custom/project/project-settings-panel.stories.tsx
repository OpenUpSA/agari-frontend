import type { Meta, StoryObj } from '@storybook/react'
import { ProjectSettingsPanel, type ProjectSettingsForm } from '@/components/custom/project/ProjectSettingsPanel'

const meta = {
  title: 'Components (custom)/Project/ProjectSettingsPanel',
  component: ProjectSettingsPanel,
  tags: ['autodocs'],
  argTypes: {},
} satisfies Meta<typeof ProjectSettingsPanel>

export default meta
type Story = StoryObj<typeof meta>

const initial: ProjectSettingsForm = {
  allowUploads: true,
  requireApproval: true,
  notifyOnUpload: true,
}

export const Default: Story = {
  render: () => (
    <div className="p-6">
      <ProjectSettingsPanel projectId="proj_1" initial={initial} saving={false} onSave={() => {}} />
    </div>
  ),
}

export const Saving: Story = {
  render: () => (
    <div className="p-6">
      <ProjectSettingsPanel projectId="proj_1" initial={initial} saving={true} onSave={() => {}} />
    </div>
  ),
}