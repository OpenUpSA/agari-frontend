import * as React from 'react'
import { useRouter } from '@tanstack/react-router'
import { RouteTabs } from '@/components/custom'
import { usePermissions } from '@/hooks/usePermissions'

export function ProjectTabs({ 
  projectId, 
  projectOrgId 
}: { 
  projectId: string
  projectOrgId?: string
}) {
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
    
    if (permissions.ready && !permissions.isViewerOnlyContext(projectId, projectOrgId)) {
      if (permissions.canCreateSubmission(projectId, projectOrgId)) {
        allItems.push({ value: 'submissions', label: 'Submissions', to: `/projects/${projectId}/submissions` })
      }
      
      if (permissions.canManageProjectMembers(projectId, projectOrgId)) {
        allItems.push({ value: 'settings', label: 'Settings', to: `/projects/${projectId}/settings` })
      }
    }
    
    return allItems
  }, [projectId, projectOrgId, permissions.ready])
  
  return <RouteTabs active={active} items={items} />
}