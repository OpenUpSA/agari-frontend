import * as React from 'react'
import { useRouter } from '@tanstack/react-router'
import { RouteTabs } from '@/components/custom'
import { usePermissions } from '@/hooks/usePermissions'

export function ProjectTabs({ projectId }: { projectId: string }) {
  const router = useRouter()
  const pathname = router.state.location.pathname
  const permissions = usePermissions()
  
  let active = 'isolates'
  if (pathname.includes('/submissions')) active = 'submissions'
  else if (pathname.includes('/settings')) active = 'settings'
  else if (pathname.includes('/isolates')) active = 'isolates'
  
  const items = React.useMemo(() => {
    const allItems = [
      { value: 'isolates', label: 'Isolates Table', to: `/projects/${projectId}/isolates` },
    ]
    
    if (permissions.ready && permissions.canCreateSubmission(projectId)) {
      allItems.push({ value: 'submissions', label: 'Submissions', to: `/projects/${projectId}/submissions` })
    }
    
    if (permissions.ready && permissions.canManageProjectMembers(projectId)) {
      allItems.push({ value: 'settings', label: 'Settings', to: `/projects/${projectId}/settings` })
    }
    
    return allItems
  }, [projectId, permissions.ready])
  
  return <RouteTabs active={active} items={items} />
}