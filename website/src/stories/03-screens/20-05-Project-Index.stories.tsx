import type { Meta, StoryObj } from '@storybook/react-vite'
import { ProjectsIndexScreen } from '@/components/screens/projects/ProjectsIndexScreen'
import { withGenericShell } from '@/stories/components/ScreenDecorators'

const meta = {
  title: 'Screens/Project',
  component: ProjectsIndexScreen,
  parameters: {
    layout: 'fullscreen',
  },
  decorators: [withGenericShell()],
} satisfies Meta<typeof ProjectsIndexScreen>

export default meta
type Story = StoryObj<typeof meta>

export const ProjectList: Story = {}