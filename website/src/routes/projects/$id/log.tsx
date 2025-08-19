import { createFileRoute, useParams } from '@tanstack/react-router'
import { ProjectLogScreen } from '@/components/screens/projects/ProjectLogScreen'

function ProjectLogRoute() {
  const { id } = useParams({ from: '/projects/$id/log' })
  return <ProjectLogScreen projectId={id} />
}

export const Route = createFileRoute('/projects/$id/log')({
  component: ProjectLogRoute,
})