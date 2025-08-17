import type { Meta, StoryObj } from '@storybook/react'
import { OrganisationSettingsPanel, type OrgForm } from '@/components/custom/settings/OrganisationSettingsPanel'

const meta = {
  title: 'Components (custom)/Settings/OrganisationSettingsPanel',
  component: OrganisationSettingsPanel,
  tags: ['autodocs'],
  argTypes: {},
} satisfies Meta<typeof OrganisationSettingsPanel>

export default meta
type Story = StoryObj<typeof meta>

const initial: OrgForm = {
  name: 'Global Health Initiative',
  slug: 'ghi',
  region: 'Global',
  contactName: 'Dr Jane Doe',
  contactEmail: 'jane.doe@example.org',
  description: 'International collaboration on pathogen surveillance.',
}

export const Default: Story = {
  render: () => (
    <div className="p-6">
      <OrganisationSettingsPanel initial={initial} saving={false} onSave={() => {}} />
    </div>
  ),
}

export const Saving: Story = {
  render: () => (
    <div className="p-6">
      <OrganisationSettingsPanel initial={initial} saving={true} onSave={() => {}} />
    </div>
  ),
}