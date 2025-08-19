import type { Meta, StoryObj } from '@storybook/react-vite'
import { SettingsPolicyScreen } from '@/components/screens/settings/SettingsPolicyScreen'
import { withSettingsShell } from '@/stories/components/ScreenDecorators'

const meta = {
  title: 'Screens/Settings',
  component: SettingsPolicyScreen,
  parameters: {
    layout: 'fullscreen',
  },
  decorators: [withSettingsShell()],
} satisfies Meta<typeof SettingsPolicyScreen>

export default meta
type Story = StoryObj<typeof meta>

export const Policy: Story = {}