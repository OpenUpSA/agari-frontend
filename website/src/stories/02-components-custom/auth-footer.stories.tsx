import type { Meta, StoryObj } from '@storybook/react';
import { AuthFooter } from '@/components/custom/AuthFooter';

const meta = {
  title: 'Components (custom)/Onboarding/AuthFooter',
  component: AuthFooter,
  tags: ['autodocs'],
  argTypes: {},
} satisfies Meta<typeof AuthFooter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {},
};
