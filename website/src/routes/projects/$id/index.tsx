import { createFileRoute, Navigate, useParams } from '@tanstack/react-router'

function ProjectIndexRoute() {
  const { id } = useParams({ from: '/projects/$id/' })
  return <Navigate to="/projects/$id/isolates" params={{ id }} replace />
}

export const Route = createFileRoute('/projects/$id/')({
  component: ProjectIndexRoute,
})