import * as React from 'react'
import { useRouter } from '@tanstack/react-router'
import { RouteTabs } from '@/components/custom'

function useProjectActiveKey(projectId: string) {
  const router = useRouter()
  const path = router.state.location.pathname
  if (path.startsWith(`/projects/${projectId}/submissions`)) return 'submissions'
  if (path.startsWith(`/projects/${projectId}/cases`)) return 'cases'
  if (path.startsWith(`/projects/${projectId}/log`)) return 'log'
  if (path.startsWith(`/projects/${projectId}/settings`)) return 'settings'
  return 'details'
}

export function ProjectTabs({ projectId }: { projectId: string }) {
  const active = useProjectActiveKey(projectId)
  const items = React.useMemo(() => [
    { value: 'details', label: 'Details', to: '/projects/$id/details', params: { id: projectId } },
    { value: 'submissions', label: 'Submissions', to: '/projects/$id/submissions', params: { id: projectId } },
    { value: 'cases', label: 'Cases', to: '/projects/$id/cases', params: { id: projectId } },
    { value: 'log', label: 'Log', to: '/projects/$id/log', params: { id: projectId } },
    { value: 'settings', label: 'Settings', to: '/projects/$id/settings', params: { id: projectId } },
  ], [projectId])
  return <RouteTabs active={active} items={items} />
}