import type { Meta, StoryObj } from '@storybook/react-vite'
import { ProjectCasesScreen } from '@/components/screens/projects/ProjectCasesScreen'
import { withProjectShell } from '@/stories/components/ScreenDecorators'

const meta = {
  title: 'Screens/Project',
  component: ProjectCasesScreen,
  parameters: {
    layout: 'fullscreen',
  },
  decorators: [withProjectShell('proj_1')],
} satisfies Meta<typeof ProjectCasesScreen>

export default meta
type Story = StoryObj<typeof meta>

export const Cases: Story = {
  render: () => <ProjectCasesScreen projectId="proj_1" />,
}