import type { Meta, StoryObj } from '@storybook/react'
import { SectionHeader } from '@/components/custom/SectionHeader'

const meta = {
  title: 'Components (custom)/SectionHeader',
  component: SectionHeader,
  tags: ['autodocs'],
  argTypes: {},
} satisfies Meta<typeof SectionHeader>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    title: 'Overview',
  },
}

export const WithDescription: Story = {
  args: {
    title: 'Activity',
    description: 'Recent events and updates.',
  },
}

export const CustomClasses: Story = {
  args: {
    title: 'Details',
    description: 'Extra information.',
    className: 'bg-gray-50 p-4 rounded',
    titleClassName: 'text-green-700',
    descriptionClassName: 'text-gray-500',
  },
}
