import type { Meta, StoryObj } from '@storybook/react-vite'
import { ProjectSettingsScreen } from '@/components/screens/projects/ProjectSettingsScreen'
import { withProjectShell } from '@/stories/components/ScreenDecorators'

const meta = {
  title: 'Screens/Project',
  component: ProjectSettingsScreen,
  parameters: {
    layout: 'fullscreen',
  },
  decorators: [withProjectShell('proj_1')],
} satisfies Meta<typeof ProjectSettingsScreen>

export default meta
type Story = StoryObj<typeof meta>

export const Settings: Story = {
  render: () => <ProjectSettingsScreen projectId="proj_1" />,
}