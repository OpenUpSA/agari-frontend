import { createFileRoute, useParams } from '@tanstack/react-router'
import { ProjectCasesScreen } from '@/components/screens/projects/ProjectCasesScreen'

function ProjectIsolatesRoute() {
  const { id } = useParams({ from: '/projects/$id/isolates' })
  
  return <ProjectCasesScreen projectId={id} />
}

export const Route = createFileRoute('/projects/$id/isolates')({
  component: ProjectIsolatesRoute,
})