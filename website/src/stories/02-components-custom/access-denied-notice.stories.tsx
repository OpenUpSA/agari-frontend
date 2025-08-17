import type { Meta, StoryObj } from '@storybook/react'
import { AccessDeniedNotice } from '@/components/custom/AccessDeniedNotice'

const meta = {
  title: 'Components (custom)/AccessDeniedNotice',
  component: AccessDeniedNotice,
  tags: ['autodocs'],
  argTypes: {},
} satisfies Meta<typeof AccessDeniedNotice>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    title: 'Settings',
    message: "You don't have permission to view Settings.",
  },
}