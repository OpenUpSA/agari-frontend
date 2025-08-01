import { LoginScreen } from "@/components/screens/LoginScreen";
import type { Meta, StoryObj } from "@storybook/react";

const meta = {
  title: "Screens/Onboarding",
  component: LoginScreen,
  parameters: {
    layout: "fullscreen",
  },
} satisfies Meta<typeof LoginScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ExpiredCode: Story = {
  args: {
    phase: "invalid",
    invalidCodeReason: "expired",
  },
};

export const InvalidCode: Story = {
  args: {
    phase: "invalid",
    invalidCodeReason: "invalid",
  },
};
