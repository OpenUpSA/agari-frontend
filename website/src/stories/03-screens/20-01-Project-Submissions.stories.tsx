import type { Meta, StoryObj } from '@storybook/react-vite'
import { ProjectSubmissionsScreen } from '@/components/screens/projects/ProjectSubmissionsScreen'
import { withProjectShell } from '@/stories/components/ScreenDecorators'

const meta = {
  title: 'Screens/Project',
  component: ProjectSubmissionsScreen,
  parameters: {
    layout: 'fullscreen',
  },
  decorators: [withProjectShell('proj_1')],
} satisfies Meta<typeof ProjectSubmissionsScreen>

export default meta
type Story = StoryObj<typeof meta>

export const Submissions: Story = {
  render: () => <ProjectSubmissionsScreen projectId="proj_1" />,
}