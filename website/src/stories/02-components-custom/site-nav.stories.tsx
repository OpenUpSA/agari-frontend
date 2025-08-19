import type { Meta, StoryObj } from '@storybook/react'
import { SiteNav } from '@/components/custom/SiteNav'

const meta = {
  title: 'Components (custom)/SiteNav',
  component: SiteNav,
  tags: ['autodocs'],
  argTypes: {
    showAdmin: { control: { type: 'boolean' } },
  },
} satisfies Meta<typeof SiteNav>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    showAdmin: true,
  },
}

export const WithoutAdmin: Story = {
  args: {
    showAdmin: false,
  },
}
