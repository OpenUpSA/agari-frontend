import type { Meta, StoryObj } from '@storybook/react'
import { EmptyState } from '@/components/custom/EmptyState'
import { Button } from '@/components/ui/button'
import { AlertCircle } from 'lucide-react'

const meta = {
  title: 'Components (custom)/EmptyState',
  component: EmptyState,
  tags: ['autodocs'],
  argTypes: {},
} satisfies Meta<typeof EmptyState>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    title: 'Nothing here yet',
    description: 'There is no data to display.',
  },
}

export const WithAction: Story = {
  args: {
    title: 'No projects',
    description: 'Create your first project to get started.',
    action: <Button size="sm">Create Project</Button>,
  },
}

export const WithIcon: Story = {
  args: {
    title: 'No results',
    description: 'Try adjusting your filters.',
    icon: <AlertCircle className="h-5 w-5" />,
  },
}

export const CustomClass: Story = {
  args: {
    className: 'bg-gray-50',
    title: 'Empty',
    description: '—',
  },
}
