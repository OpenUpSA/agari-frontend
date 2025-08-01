import html from '../../../../mailers/html/login.html?raw'
import type { Meta, StoryObj } from "@storybook/react";

const Test = () => {
  return <div dangerouslySetInnerHTML={{__html: html}}/>
}

const meta = {
  title: 'HTML Emails/Login Code',
  parameters: {
    layout: 'fullscreen',
  },
  component: Test
} satisfies Meta



export default meta;

type Story = StoryObj<typeof meta>;
export const HTMLEmail: Story = {}
