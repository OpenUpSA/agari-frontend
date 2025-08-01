import { LoginScreen } from '@/components/screens/LoginScreen';
import type { Meta, StoryObj } from '@storybook/react-vite';

const meta = {
  title: 'Screens/Onboarding',
  component: LoginScreen,
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta<typeof LoginScreen>

export default meta;
type Story = StoryObj<typeof meta>;

export const EnterLoginCode: Story = {
  render: () => {
    // Create a wrapper component that shows the OTP phase
    const LoginScreenOTPPhase = () => {
      return <LoginScreen phase="otp"/>;
    };
    return <LoginScreenOTPPhase />;
  },
};
