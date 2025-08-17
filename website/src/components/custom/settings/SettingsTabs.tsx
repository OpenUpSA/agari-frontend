import * as React from 'react'
import { useRouter } from '@tanstack/react-router'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

function useSettingsActiveKey() {
  const router = useRouter()
  const path = router.state.location.pathname
  if (path.startsWith('/settings/members')) return 'members'
  if (path.startsWith('/settings/policy')) return 'policy'
  return 'organization'
}

export function SettingsTabs() {
  const router = useRouter()
  const active = useSettingsActiveKey()

  const handleChange = (next: string) => {
    switch (next) {
      case 'organization':
        router.navigate({ to: '/settings/organization' })
        break
      case 'members':
        router.navigate({ to: '/settings/members' })
        break
      case 'policy':
        router.navigate({ to: '/settings/policy' })
        break
      default:
        router.navigate({ to: '/settings/organization' })
    }
  }

  return (
    <Tabs defaultValue={active} value={active} onValueChange={handleChange}>
      <TabsList>
        <TabsTrigger value="organization">Organisation</TabsTrigger>
        <TabsTrigger value="members">Members</TabsTrigger>
        <TabsTrigger value="policy">Policy</TabsTrigger>
      </TabsList>
    </Tabs>
  )
}