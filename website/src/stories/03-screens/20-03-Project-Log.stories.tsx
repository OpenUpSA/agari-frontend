import type { Meta, StoryObj } from '@storybook/react-vite'
import { ProjectLogScreen } from '@/components/screens/projects/ProjectLogScreen'
import { withProjectShell } from '@/stories/components/ScreenDecorators'

const meta = {
  title: 'Screens/Project',
  component: ProjectLogScreen,
  parameters: {
    layout: 'fullscreen',
  },
  decorators: [withProjectShell('proj_1')],
} satisfies Meta<typeof ProjectLogScreen>

export default meta
type Story = StoryObj<typeof meta>

export const Log: Story = {
  render: () => <ProjectLogScreen projectId="proj_1" />,
}