import type { Meta, StoryObj } from '@storybook/react-vite'
import { ProfileScreen } from '@/components/screens/profile/ProfileScreen'
import { withGenericShell } from '@/stories/components/ScreenDecorators'

const meta = {
  title: 'Screens/Profile',
  component: ProfileScreen,
  parameters: {
    layout: 'fullscreen',
  },
  decorators: [withGenericShell()],
} satisfies Meta<typeof ProfileScreen>

export default meta
type Story = StoryObj<typeof meta>

export const Profile: Story = {}