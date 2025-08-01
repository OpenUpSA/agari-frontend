import type { Meta, StoryObj } from "@storybook/react"
import { Logo } from "@/components/custom/Logo"

const meta = {
  title: "Components (custom)/Logo",
  component: Logo,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
  },
  args: {
    align: "center",
  },
} satisfies Meta<typeof Logo>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const LeftAligned: Story = {
  args: {
    align: "left",
  },
  parameters: {
    layout: "padded",
  },
}

export const RightAligned: Story = {
  args: {
    align: "right",
  },
  parameters: {
    layout: "padded",
  },
}

export const WithCustomClass: Story = {
  args: {
    className: "p-4 bg-gray-100 rounded",
  },
}
