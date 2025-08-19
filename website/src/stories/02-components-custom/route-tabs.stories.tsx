import type { Meta, StoryObj } from '@storybook/react'
import * as React from 'react'
import { RouteTabs } from '@/components/custom/RouteTabs'
import { createRootRoute, createRoute, createRouter, RouterProvider } from '@tanstack/react-router'

const meta = {
  title: 'Components (custom)/RouteTabs',
  component: RouteTabs,
  tags: ['autodocs'],
  argTypes: {},
} satisfies Meta<typeof RouteTabs>

export default meta
type Story = StoryObj<typeof meta>

function RouterShell({ children }: { children: React.ReactNode }) {
  const rootRoute = createRootRoute()
  const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: '/', component: () => null })
  const projectsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/projects', component: () => null })
  const profileRoute = createRoute({ getParentRoute: () => rootRoute, path: '/profile', component: () => null })
  const settingsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/settings', component: () => null })
  const routeTree = rootRoute.addChildren([indexRoute, projectsRoute, profileRoute, settingsRoute])
  const router = createRouter({ routeTree })
  return <RouterProvider router={router}>{children}</RouterProvider>
}

const items = [
  { value: 'overview', label: 'Overview', to: '/' },
  { value: 'projects', label: 'Projects', to: '/projects' },
  { value: 'profile', label: 'Profile', to: '/profile' },
  { value: 'settings', label: 'Settings', to: '/settings' },
]

export const Default: Story = {
  render: args => {
    const Wrapper = () => {
      const [active, setActive] = React.useState(args.active ?? 'overview')
      return (
        <RouterShell>
          <div className="p-6">
            <RouteTabs
              active={active}
              items={args.items ?? items}
              onBeforeNavigate={next => setActive(next)}
            />
          </div>
        </RouterShell>
      )
    }
    return <Wrapper />
  },
  args: {
    active: 'overview',
    items,
  },
}

export const ProfileActive: Story = {
  ...Default,
  args: {
    active: 'profile',
    items,
  },
}

export const WithCustomLabels: Story = {
  render: () => {
    const custom = [
      { value: 'a', label: <span className="text-sm">Alpha</span>, to: '/' },
      { value: 'b', label: <span className="text-sm">Beta</span>, to: '/projects' },
    ]
    const Wrapper = () => {
      const [active, setActive] = React.useState('a')
      return (
        <RouterShell>
          <div className="p-6">
            <RouteTabs active={active} items={custom} onBeforeNavigate={setActive} />
          </div>
        </RouterShell>
      )
    }
    return <Wrapper />
  },
}
