import type { Meta, StoryObj } from '@storybook/react-vite'
import { SettingsMembersScreen } from '@/components/screens/settings/SettingsMembersScreen'
import { withSettingsShell } from '@/stories/components/ScreenDecorators'

const meta = {
  title: 'Screens/Settings',
  component: SettingsMembersScreen,
  parameters: {
    layout: 'fullscreen',
  },
  decorators: [withSettingsShell()],
} satisfies Meta<typeof SettingsMembersScreen>

export default meta
type Story = StoryObj<typeof meta>

export const Members: Story = {}