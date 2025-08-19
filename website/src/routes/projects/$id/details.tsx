import { createFileRoute, useParams } from '@tanstack/react-router'
import { ProjectDetailsScreen } from '@/components/screens/projects/ProjectDetailsScreen'

function ProjectDetailsRoute() {
  const { id } = useParams({ from: '/projects/$id/details' })
  return <ProjectDetailsScreen projectId={id} />
}

export const Route = createFileRoute('/projects/$id/details')({
  component: ProjectDetailsRoute,
})