import type { Meta, StoryObj } from "@storybook/react";
import { ThemeSwitch } from "@/components/custom/ThemeSwitch";

const meta = {
  title: "Components (custom)/ThemeSwitch",
  component: ThemeSwitch,
  tags: ["autodocs"],
  argTypes: {},
} satisfies Meta<typeof ThemeSwitch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {}