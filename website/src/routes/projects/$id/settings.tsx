import { createFileRoute, useParams } from '@tanstack/react-router'
import { ProjectSettingsScreen } from '@/components/screens/projects/ProjectSettingsScreen'

function ProjectSettingsRoute() {
  const { id } = useParams({ from: '/projects/$id/settings' })
  return <ProjectSettingsScreen projectId={id} />
}

export const Route = createFileRoute('/projects/$id/settings')({
  component: ProjectSettingsRoute,
})