import type { Meta, StoryObj } from '@storybook/react-vite'
import { SettingsAccessDeniedScreen } from '@/components/screens/settings/SettingsAccessDeniedScreen'
import { withSettingsShell } from '@/stories/components/ScreenDecorators'

const meta = {
  title: 'Screens/Settings',
  component: SettingsAccessDeniedScreen,
  parameters: {
    layout: 'fullscreen',
  },
  decorators: [withSettingsShell()],
} satisfies Meta<typeof SettingsAccessDeniedScreen>

export default meta
type Story = StoryObj<typeof meta>

export const AccessDenied: Story = {}