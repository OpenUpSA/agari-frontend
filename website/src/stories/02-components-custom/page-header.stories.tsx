import type { Meta, StoryObj } from "@storybook/react";
import { PageHeader } from "@/components/custom/PageHeader";
import { Button } from "@/components/ui/button";

const meta = {
  title: "Components (custom)/PageHeader",
  component: PageHeader,
  tags: ["autodocs"],
  argTypes: {},
} satisfies Meta<typeof PageHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    title: "Projects",
  },
};

export const WithActions: Story = {
  args: {
    title: "Projects",
    children: <Button size="sm">New Project</Button>,
  },
};