import type { Meta, StoryObj } from "@storybook/react"
import { DecorativePanel } from "@/components/custom/DecorativePanel"

const meta = {
  title: "Components (custom)/DecorativePanel",
  component: DecorativePanel,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
  },
} satisfies Meta<typeof DecorativePanel>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <div className="flex h-screen">
      <div className="flex-1 flex items-center justify-center">
        <p className="text-gray-600">Main content area</p>
      </div>
      <DecorativePanel />
    </div>
  ),
}

export const WithContent: Story = {
  render: () => (
    <div className="flex h-screen">
      <div className="flex-1 p-8">
        <h1 className="text-2xl font-bold mb-4">Example Layout</h1>
        <p className="text-gray-600">
          The decorative panel appears on the right side on medium screens and above.
        </p>
      </div>
      <DecorativePanel />
    </div>
  ),
}
