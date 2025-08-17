import { WelcomeScreen } from '@/components/screens/WelcomeScreen';
import type { Meta, StoryObj } from '@storybook/react-vite';

const meta = {
  title: 'Screens/Onboarding',
  component: WelcomeScreen,
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta<typeof WelcomeScreen>

export default meta;
type Story = StoryObj<typeof meta>;

export const Welcome: Story = {}