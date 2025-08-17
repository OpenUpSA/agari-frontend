import type { Meta, StoryObj } from '@storybook/react'
import { ProjectDetailsPanel, type ProjectDetailsForm } from '@/components/custom/project/ProjectDetailsPanel'

const meta = {
  title: 'Components (custom)/Project/ProjectDetailsPanel',
  component: ProjectDetailsPanel,
  tags: ['autodocs'],
  argTypes: {},
} satisfies Meta<typeof ProjectDetailsPanel>

export default meta
type Story = StoryObj<typeof meta>

const initial: ProjectDetailsForm = {
  name: 'Cholera Surveillance 2025',
  description: 'National cholera genomic surveillance program.',
  status: 'active',
  owner: 'Dr Jane Doe',
}

export const Default: Story = {
  render: () => (
    <div className="p-6">
      <ProjectDetailsPanel projectId="proj_1" initial={initial} saving={false} onSave={() => {}} />
    </div>
  ),
}

export const Saving: Story = {
  render: () => (
    <div className="p-6">
      <ProjectDetailsPanel projectId="proj_1" initial={initial} saving={true} onSave={() => {}} />
    </div>
  ),
}