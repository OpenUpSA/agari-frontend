import type { Meta, StoryObj } from '@storybook/react-vite'
import { SettingsOrganizationScreen } from '@/components/screens/settings/SettingsOrganizationScreen'
import { withSettingsShell } from '@/stories/components/ScreenDecorators'

const meta = {
  title: 'Screens/Settings',
  component: SettingsOrganizationScreen,
  parameters: {
    layout: 'fullscreen',
  },
  decorators: [withSettingsShell()],
} satisfies Meta<typeof SettingsOrganizationScreen>

export default meta
type Story = StoryObj<typeof meta>

export const Organization: Story = {}