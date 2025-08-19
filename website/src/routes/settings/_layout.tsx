import * as React from 'react'
import { Outlet, createFileRoute } from '@tanstack/react-router'
import { useUser } from '@/components/providers/UserProvider'
import { SettingsTabs } from '@/components/custom/settings/SettingsTabs'
import { SettingsAccessDeniedScreen } from '@/components/screens/settings/SettingsAccessDeniedScreen'

function SettingsLayout() {
  const { currentUser } = useUser()
  const canAccess =
    currentUser.role === 'Owner' ||
    (currentUser.role === 'Admin' && currentUser.roleType === 'all_projects')

  if (!canAccess) {
    return <SettingsAccessDeniedScreen />
  }

  return (
    <div className="container mx-auto px-4 sm:px-2 lg:px-8 py-6">
      <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">
        Settings
      </h1>

      <div className="mt-6">
        <SettingsTabs />
      </div>

      <div className="mt-6">
        <Outlet />
      </div>
    </div>
  )
}

export const Route = createFileRoute('/settings/_layout')({
  component: SettingsLayout,
})