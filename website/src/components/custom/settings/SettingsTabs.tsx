import * as React from 'react'
import { useRouter } from '@tanstack/react-router'
import { RouteTabs } from '@/components/custom'

function useSettingsActiveKey() {
  const router = useRouter()
  const path = router.state.location.pathname
  if (path.startsWith('/settings/members')) return 'members'
  if (path.startsWith('/settings/policy')) return 'policy'
  return 'organization'
}

export function SettingsTabs() {
  const active = useSettingsActiveKey()
  const items = React.useMemo(() => [
    { value: 'organization', label: 'Organisation', to: '/settings/organization' },
    { value: 'members', label: 'Members', to: '/settings/members' },
    { value: 'policy', label: 'Policy', to: '/settings/policy' },
  ], [])
  return <RouteTabs active={active} items={items} />
}