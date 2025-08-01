import type { Meta, StoryObj } from "@storybook/react";
import { Spinner } from "@/components/custom/Spinner";

const meta = {
  title: "Components (custom)/Spinner",
  component: Spinner,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
  },
  argTypes: {
    size: {
      control: { type: "select" },
      options: ["sm", "md", "lg"],
    },
    color: {
      control: { type: "select" },
      options: ["primary", "secondary", "white", "black"],
    },
    loading: {
      control: { type: "boolean" },
    },
  },
} satisfies Meta<typeof Spinner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    size: "md",
    color: "primary",
    loading: true,
  },
};

export const Small: Story = {
  args: {
    size: "sm",
    color: "primary",
    loading: true,
  },
};

export const Large: Story = {
  args: {
    size: "lg",
    color: "primary",
    loading: true,
  },
};

export const SecondaryColor: Story = {
  args: {
    size: "md",
    color: "secondary",
    loading: true,
  },
};

export const WhiteColor: Story = {
  args: {
    size: "md",
    color: "white",
    loading: true,
  },
  parameters: {
    backgrounds: { default: "dark" },
  },
};

export const BlackColor: Story = {
  args: {
    size: "md",
    color: "black",
    loading: true,
  },
};

export const NotLoading: Story = {
  args: {
    size: "md",
    color: "primary",
    loading: false,
  },
};

// Example showing all sizes side by side
export const AllSizes: Story = {
  render: () => (
    <div className="flex items-center gap-8">
      <div className="text-center">
        <Spinner size="sm" />
        <p className="mt-2 text-sm">Small</p>
      </div>
      <div className="text-center">
        <Spinner size="md" />
        <p className="mt-2 text-sm">Medium</p>
      </div>
      <div className="text-center">
        <Spinner size="lg" />
        <p className="mt-2 text-sm">Large</p>
      </div>
    </div>
  ),
};

// Example showing all colors
export const AllColors: Story = {
  render: () => (
    <div className="flex items-center gap-8">
      <div className="text-center">
        <Spinner color="primary" />
        <p className="mt-2 text-sm">Primary</p>
      </div>
      <div className="text-center">
        <Spinner color="secondary" />
        <p className="mt-2 text-sm">Secondary</p>
      </div>
      <div className="text-center bg-gray-800 p-4 rounded">
        <Spinner color="white" />
        <p className="mt-2 text-sm text-white">White</p>
      </div>
      <div className="text-center">
        <Spinner color="black" />
        <p className="mt-2 text-sm">Black</p>
      </div>
    </div>
  ),
};
