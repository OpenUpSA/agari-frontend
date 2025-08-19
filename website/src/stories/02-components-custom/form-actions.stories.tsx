import type { Meta, StoryObj } from '@storybook/react'
import { FormActions } from '@/components/custom/FormActions'

const meta = {
  title: 'Components (custom)/FormActions',
  component: FormActions,
  tags: ['autodocs'],
  argTypes: {
    align: {
      control: { type: 'select' },
      options: ['left', 'right', 'between'],
    },
  },
} satisfies Meta<typeof FormActions>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    isDirty: true,
    saving: false,
    onSave: () => {},
    onReset: () => {},
    primaryLabel: 'Save changes',
    align: 'left',
  },
}

export const Saving: Story = {
  args: {
    isDirty: true,
    saving: true,
    onSave: () => {},
    onReset: () => {},
  },
}

export const DisabledWhenPristine: Story = {
  args: {
    isDirty: false,
    saving: false,
    onSave: () => {},
    onReset: () => {},
  },
}

export const AlignRight: Story = {
  args: {
    isDirty: true,
    onSave: () => {},
    onReset: () => {},
    align: 'right',
  },
}

export const AlignBetween: Story = {
  args: {
    isDirty: true,
    onSave: () => {},
    onReset: () => {},
    align: 'between',
  },
}

export const CustomPrimaryLabel: Story = {
  args: {
    isDirty: true,
    onSave: () => {},
    onReset: () => {},
    primaryLabel: 'Update',
  },
}
