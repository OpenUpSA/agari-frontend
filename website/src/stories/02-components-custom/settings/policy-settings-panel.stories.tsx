import type { Meta, StoryObj } from '@storybook/react'
import { PolicySettingsPanel, type PolicyForm } from '@/components/custom/settings/PolicySettingsPanel'

const meta = {
  title: 'Components (custom)/Settings/PolicySettingsPanel',
  component: PolicySettingsPanel,
  tags: ['autodocs'],
  argTypes: {},
} satisfies Meta<typeof PolicySettingsPanel>

export default meta
type Story = StoryObj<typeof meta>

const initial: PolicyForm = {
  dataAccess: { externalSharing: false, embargoDays: 14 },
  privacy: { requireConsent: true, popiaCompliant: true },
  retention: { years: 5 },
  qc: { minCoverage: 30, minPhred: 20 },
}

export const Default: Story = {
  render: () => (
    <div className="p-6">
      <PolicySettingsPanel initial={initial} saving={false} onSave={() => {}} />
    </div>
  ),
}

export const Saving: Story = {
  render: () => (
    <div className="p-6">
      <PolicySettingsPanel initial={initial} saving={true} onSave={() => {}} />
    </div>
  ),
}