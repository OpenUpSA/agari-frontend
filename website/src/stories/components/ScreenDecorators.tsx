import * as React from 'react'
import { UserProvider } from '@/components/providers/UserProvider'
import { SiteNav } from '@/components/custom'
import { SettingsTabs } from '@/components/custom/settings/SettingsTabs'
import { ProjectTabs } from '@/components/custom/project/ProjectTabs'

type Decorator = (Story: React.FC) => JSX.Element

export function withGenericShell(): Decorator {
  return (Story) => (
    <UserProvider>
      <div className="min-h-screen bg-neutral-50">
        <SiteNav />
        <div className="container mx-auto px-4 sm:px-2 lg:px-8 py-6">
          <Story />
        </div>
      </div>
    </UserProvider>
  )
}

export function withSettingsShell(): Decorator {
  return (Story) => (
    <UserProvider>
      <div className="min-h-screen bg-neutral-50">
        <SiteNav />
        <div className="container mx-auto px-4 sm:px-2 lg:px-8 py-6">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">
            Settings
          </h1>
          <div className="mt-6">
            <SettingsTabs />
          </div>
          <div className="mt-6">
            <Story />
          </div>
        </div>
      </div>
    </UserProvider>
  )
}

export function withProjectShell(projectId: string = 'proj_1'): Decorator {
  return (Story) => (
    <UserProvider>
      <div className="min-h-screen bg-neutral-50">
        <SiteNav />
        <div className="container mx-auto px-4 sm:px-2 lg:px-8 py-6">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">
            Project
          </h1>
          <div className="mt-6">
            <ProjectTabs projectId={projectId} />
          </div>
          <div className="mt-6">
            <Story />
          </div>
        </div>
      </div>
    </UserProvider>
  )
}