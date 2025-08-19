import type { Meta, StoryObj } from '@storybook/react-vite'
import { ProjectDetailsScreen } from '@/components/screens/projects/ProjectDetailsScreen'
import { withProjectShell } from '@/stories/components/ScreenDecorators'

const meta = {
  title: 'Screens/Project',
  component: ProjectDetailsScreen,
  parameters: {
    layout: 'fullscreen',
  },
  decorators: [withProjectShell('proj_1')],
} satisfies Meta<typeof ProjectDetailsScreen>

export default meta
type Story = StoryObj<typeof meta>

export const Details: Story = {
  render: () => <ProjectDetailsScreen projectId="proj_1" />,
}