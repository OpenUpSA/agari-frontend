import { createFileRoute, Navigate, useParams } from '@tanstack/react-router'
import { usePermissions } from '@/hooks/usePermissions'

function ProjectIndexRoute() {
  const { id } = useParams({ from: '/projects/$id/' })
  const permissions = usePermissions()

  if (!permissions.ready) {
    return null
  }

  if (permissions.canManageProjectMembers(id)) {
    return <Navigate to="/projects/$id/settings" params={{ id }} replace />
  }

  if (permissions.canCreateSubmission(id)) {
    return <Navigate to="/projects/$id/submissions" params={{ id }} replace />
  }

  return <Navigate to="/projects/$id/isolates" params={{ id }} replace />
}

export const Route = createFileRoute('/projects/$id/')({
  component: ProjectIndexRoute,
})