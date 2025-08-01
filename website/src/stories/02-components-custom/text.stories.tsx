import type { Meta, StoryObj } from '@storybook/react';
import { Text } from '@/components/custom/Text';

const meta = {
  title: 'Components (custom)/Text',
  component: Text,
  tags: ['autodocs'],
  argTypes: {},
} satisfies Meta<typeof Text>;

export default meta;
type Story = StoryObj<typeof meta>;

export const H1: Story = {
  args: {
    variant: 'h1',
    children: 'Heading 1',
  },
};

export const H2: Story = {
  args: {
    variant: 'h2',
    children: 'Heading 2',
  },
};

export const H3: Story = {
  args: {
    variant: 'h3',
    children: 'Heading 3',
  },
};

export const H4: Story = {
  args: {
    variant: 'h4',
    children: 'Heading 4',
  },
};

export const Lead: Story = {
  args: {
    variant: 'lead',
    children: 'This is a lead paragraph.',
  },
};

export const Large: Story = {
  args: {
    variant: 'large',
    children: 'This is large text.',
  },
};

export const P: Story = {
  args: {
    variant: 'p',
    children: 'This is a paragraph.',
  },
};

export const Body: Story = {
  args: {
    variant: 'body',
    children: 'This is body text.',
  },
};

export const BodyMedium: Story = {
  args: {
    variant: 'body-medium',
    children: 'This is medium body text.',
  },
};

export const Small: Story = {
  args: {
    variant: 'small',
    children: 'This is small text.',
  },
};

export const Muted: Story = {
  args: {
    variant: 'muted',
    children: 'This is muted text.',
  },
};
