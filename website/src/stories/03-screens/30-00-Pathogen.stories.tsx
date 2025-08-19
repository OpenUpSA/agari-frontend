import type { Meta, StoryObj } from '@storybook/react-vite'
import { PathogenScreen } from '@/components/screens/pathogen/PathogenScreen'
import { withGenericShell } from '@/stories/components/ScreenDecorators'

const meta = {
  title: 'Screens/Pathogen',
  component: PathogenScreen,
  parameters: {
    layout: 'fullscreen',
  },
  decorators: [withGenericShell()],
} satisfies Meta<typeof PathogenScreen>

export default meta
type Story = StoryObj<typeof meta>

export const Cholera: Story = {
  render: () => <PathogenScreen pathogenSlug="cholera" />,
}