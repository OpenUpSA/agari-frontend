import type { Meta, StoryObj } from '@storybook/react-vite'

function ProjectIndexScreen() {
  const demo = [
    { id: 'proj_1', name: 'Cholera Surveillance 2025' },
    { id: 'proj_2', name: 'COVID-19 Genomics Rollup' },
  ]

  return (
    <div className="min-h-screen bg-neutral-50 p-6">
      <h1 className="text-3xl font-bold tracking-tight text-gray-900">Projects</h1>
      <div className="mt-6 grid gap-3">
        {demo.map((p) => (
          <a
            key={p.id}
            href="#"
            className="rounded-md border border-gray-200 px-4 py-3 text-sm hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-slate-900"
          >
            {p.name}
          </a>
        ))}
      </div>
    </div>
  )
}

const meta = {
  title: 'Screens/Project',
  component: ProjectIndexScreen,
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta<typeof ProjectIndexScreen>

export default meta
type Story = StoryObj<typeof meta>

export const Index: Story = {}