import { CreateAccountScreen } from '@/components/screens/CreateAccountScreen';
import type { Meta } from '@storybook/react-vite';

const meta = {
  title: 'Screens/Onboarding',
  component: CreateAccountScreen,
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta<typeof CreateAccountScreen>

export default meta;
type Story = StoryObj<typeof meta>;


export const CreateAccount: Story = {}