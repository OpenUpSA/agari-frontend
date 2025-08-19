import { createFileRoute, useParams } from '@tanstack/react-router'
import { ProjectCasesScreen } from '@/components/screens/projects/ProjectCasesScreen'

function ProjectCasesRoute() {
  const { id } = useParams({ from: '/projects/$id/cases' })
  return <ProjectCasesScreen projectId={id} />
}

export const Route = createFileRoute('/projects/$id/cases')({
  component: ProjectCasesRoute,
})