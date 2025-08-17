import type { Meta, StoryObj } from '@storybook/react-vite'
import { OrganisationSettingsPanel, type OrgForm } from '@/components/custom/settings/OrganisationSettingsPanel'

function SettingsOrganizationScreen() {
  const initial: OrgForm = {
    name: 'Global Health Initiative',
    slug: 'ghi',
    region: 'Global',
    contactName: 'Dr Jane Doe',
    contactEmail: 'jane.doe@example.org',
    description: 'International collaboration on pathogen surveillance.',
  }

  return (
    <div className="min-h-screen bg-neutral-50 p-6">
      <h1 className="text-3xl font-bold tracking-tight text-gray-900">Settings</h1>
      <div className="mt-6">
        <OrganisationSettingsPanel initial={initial} saving={false} onSave={() => {}} />
      </div>
    </div>
  )
}

const meta = {
  title: 'Screens/Settings',
  component: SettingsOrganizationScreen,
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta<typeof SettingsOrganizationScreen>

export default meta
type Story = StoryObj<typeof meta>

export const Organization: Story = {}