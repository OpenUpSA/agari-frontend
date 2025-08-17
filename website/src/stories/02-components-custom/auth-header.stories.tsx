import type { Meta, StoryObj } from "@storybook/react";
import { AuthHeader } from "@/components/custom/AuthHeader";

const meta = {
  title: "Components (custom)/Onboarding/AuthHeader",
  component: AuthHeader,
  tags: ["autodocs"],
  argTypes: {},
} satisfies Meta<typeof AuthHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    title: "Login to AGARI",
    compact: false,
    align: "center",
  },
};

export const WithSubtitle: Story = {
  args: {
    title: "Create an account",
    subtitle: "to join Acme Corporation",
    compact: false,
    align: "center",
  },
};

export const LeftAligned: Story = {
  args: {
    title: "Create an account",
    subtitle: "to join Acme Corporation",
    compact: false,
    align: "left",
  },
};

export const Compact: Story = {
  args: {
    title: "Login to AGARI",
    compact: true,
    align: "center",
  },
};

export const CompactWithSubtitle: Story = {
  args: {
    title: "Create an account",
    subtitle: "to join Acme Corporation",
    compact: true,
    align: "center",
  },
};

export const CompactLeftAligned: Story = {
  args: {
    title: "Create an account",
    subtitle: "to join Acme Corporation",
    compact: true,
    align: "left",
  },
};
