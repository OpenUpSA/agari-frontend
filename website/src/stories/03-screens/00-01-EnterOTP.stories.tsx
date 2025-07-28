import { LoginScreen } from '@/components/screens/LoginScreen';
import type { Meta } from '@storybook/react-vite';

const meta = {
  title: 'Screens/Onboarding',
  component: LoginScreen,
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta<typeof LoginScreen>

export default meta;
type Story = StoryObj<typeof meta>;


export const EnterOTP: Story = {}