import type { Meta, StoryObj } from '@storybook/react-vite'
import { AccessDeniedNotice } from '@/components/custom/AccessDeniedNotice'

function SettingsAccessDeniedScreen() {
  return (
    <div className="min-h-screen bg-neutral-50 p-6">
      <AccessDeniedNotice title="Settings" message="You don't have permission to view Settings." />
    </div>
  )
}

const meta = {
  title: 'Screens/Settings',
  component: SettingsAccessDeniedScreen,
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta<typeof SettingsAccessDeniedScreen>

export default meta
type Story = StoryObj<typeof meta>

export const AccessDenied: Story = {}