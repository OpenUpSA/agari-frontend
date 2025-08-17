import type { Meta, StoryObj } from '@storybook/react-vite'
import { PolicySettingsPanel, type PolicyForm } from '@/components/custom/settings/PolicySettingsPanel'

function SettingsPolicyScreen() {
  const initial: PolicyForm = {
    dataAccess: { externalSharing: false, embargoDays: 14 },
    privacy: { requireConsent: true, popiaCompliant: true },
    retention: { years: 5 },
    qc: { minCoverage: 30, minPhred: 20 },
  }

  return (
    <div className="min-h-screen bg-neutral-50 p-6">
      <h1 className="text-3xl font-bold tracking-tight text-gray-900">Settings</h1>
      <div className="mt-6">
        <PolicySettingsPanel initial={initial} saving={false} onSave={() => {}} />
      </div>
    </div>
  )
}

const meta = {
  title: 'Screens/Settings',
  component: SettingsPolicyScreen,
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta<typeof SettingsPolicyScreen>

export default meta
type Story = StoryObj<typeof meta>

export const Policy: Story = {}