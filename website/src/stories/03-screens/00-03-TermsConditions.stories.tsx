import { TermsConditionsScreen } from '@/components/screens/TermsConditionsScreen';
import type { Meta } from '@storybook/react-vite';

const meta = {
  title: 'Screens/Onboarding',
  component: TermsConditionsScreen,
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta<typeof TermsConditionsScreen>

export default meta;
type Story = StoryObj<typeof meta>;


export const Terms: Story = {}