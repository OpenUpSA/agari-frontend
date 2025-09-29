import * as React from 'react'
import { useRouter } from '@tanstack/react-router'
import { RouteTabs } from '@/components/custom'

export function ProjectTabs({ projectId }: { projectId: string }) {
  const router = useRouter()
  const pathname = router.state.location.pathname
  
  let active = 'isolates'
  if (pathname.includes('/submissions')) active = 'submissions'
  else if (pathname.includes('/settings')) active = 'settings'
  else if (pathname.includes('/isolates')) active = 'isolates'
  
  const items = React.useMemo(() => [
    { value: 'isolates', label: 'Isolates Table', to: `/projects/${projectId}/isolates` },
    { value: 'submissions', label: 'Submissions', to: `/projects/${projectId}/submissions` },
    { value: 'settings', label: 'Settings', to: `/projects/${projectId}/settings` },
  ], [projectId])
  return <RouteTabs active={active} items={items} />
}