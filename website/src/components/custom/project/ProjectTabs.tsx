import * as React from 'react'
import { useRouter } from '@tanstack/react-router'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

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
  const router = useRouter()
  const active = useProjectActiveKey(projectId)

  const onChange = (val: string) => {
    switch (val) {
      case 'details':
        router.navigate({ to: '/projects/$id/details', params: { id: projectId } })
        break
      case 'submissions':
        router.navigate({ to: '/projects/$id/submissions', params: { id: projectId } })
        break
      case 'cases':
        router.navigate({ to: '/projects/$id/cases', params: { id: projectId } })
        break
      case 'log':
        router.navigate({ to: '/projects/$id/log', params: { id: projectId } })
        break
      case 'settings':
        router.navigate({ to: '/projects/$id/settings', params: { id: projectId } })
        break
      default:
        router.navigate({ to: '/projects/$id/details', params: { id: projectId } })
    }
  }

  return (
    <Tabs defaultValue={active} value={active} onValueChange={onChange}>
      <TabsList>
        <TabsTrigger value="details">Details</TabsTrigger>
        <TabsTrigger value="submissions">Submissions</TabsTrigger>
        <TabsTrigger value="cases">Cases</TabsTrigger>
        <TabsTrigger value="log">Log</TabsTrigger>
        <TabsTrigger value="settings">Settings</TabsTrigger>
      </TabsList>
    </Tabs>
  )
}