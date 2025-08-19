import type { Meta, StoryObj } from '@storybook/react'
import * as React from 'react'
import { SiteHeader } from '@/components/custom/SiteHeader'
import { UserProvider } from '@/components/providers/UserProvider'
import { createRootRoute, createRoute, createRouter, RouterProvider, useNavigate } from '@tanstack/react-router'

const meta = {
  title: 'Components (custom)/SiteHeader',
  component: SiteHeader,
  tags: ['autodocs'],
  argTypes: {},
} satisfies Meta<typeof SiteHeader>

export default meta
type Story = StoryObj<typeof meta>

function RouterShell({ children }: { children: React.ReactNode }) {
  const rootRoute = createRootRoute()
  const index = createRoute({ getParentRoute: () => rootRoute, path: '/', component: () => null })
  const projects = createRoute({ getParentRoute: () => rootRoute, path: '/projects', component: () => null })
  const profile = createRoute({ getParentRoute: () => rootRoute, path: '/profile', component: () => null })
  const settings = createRoute({ getParentRoute: () => rootRoute, path: '/settings', component: () => null })
  const pathogen = createRoute({ getParentRoute: () => rootRoute, path: '/pathogen' })
  const cholera = createRoute({ getParentRoute: () => pathogen, path: '/cholera', component: () => null })
  const tb = createRoute({ getParentRoute: () => pathogen, path: '/tuberculosis', component: () => null })
  const covid = createRoute({ getParentRoute: () => pathogen, path: '/covid-19', component: () => null })
  const malaria = createRoute({ getParentRoute: () => pathogen, path: '/malaria', component: () => null })
  const routeTree = rootRoute.addChildren([index, projects, profile, settings, pathogen.addChildren([cholera, tb, covid, malaria])])
  const router = createRouter({ routeTree })
  return <RouterProvider router={router}>{children}</RouterProvider>
}

function InitialPath({ to }: { to: string }) {
  const navigate = useNavigate()
  React.useEffect(() => {
    navigate({ to: to as any })
  }, [navigate, to])
  return null
}

function HeaderStory({ initialPath }: { initialPath?: string }) {
  return (
    <RouterShell>
      <UserProvider>
        {initialPath ? <InitialPath to={initialPath} /> : null}
        <SiteHeader />
        <div className="p-6 text-sm text-gray-500">Main content area</div>
      </UserProvider>
    </RouterShell>
  )
}

export const Default: Story = {
  render: () => <HeaderStory />,
}

export const ProjectsActive: Story = {
  render: () => <HeaderStory initialPath="/projects" />,
}

export const PathogenActive: Story = {
  render: () => <HeaderStory initialPath="/pathogen/cholera" />,
}

export const ProfileActive: Story = {
  render: () => <HeaderStory initialPath="/profile" />,
}

export const SettingsActive: Story = {
  render: () => <HeaderStory initialPath="/settings" />,
}
