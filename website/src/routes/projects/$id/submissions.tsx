import { createFileRoute, useParams } from '@tanstack/react-router'
import { ProjectSubmissionsScreen } from '@/components/screens/projects/ProjectSubmissionsScreen'

function ProjectSubmissionsRoute() {
  const { id } = useParams({ from: '/projects/$id/submissions' })
  return <ProjectSubmissionsScreen projectId={id} />
}

export const Route = createFileRoute('/projects/$id/submissions')({
  component: ProjectSubmissionsRoute,
})
