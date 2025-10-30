import { createFileRoute, Navigate, useParams } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { usePermissions } from '@/hooks/usePermissions'
import type { ProjectResponse } from '@/services/projectService'

function ProjectIndexRoute() {
  const { id } = useParams({ from: '/projects/$id/' })
  const permissions = usePermissions()
  const queryClient = useQueryClient()
  
  const project = queryClient.getQueryData<ProjectResponse>(['study', id])

  if (!permissions.ready || !project) {
    return null
  }

  const projectOrgId = project.organization

  if (permissions.isViewerOnlyContext(id, projectOrgId)) {
    return <Navigate to="/projects/$id/isolates" params={{ id }} replace />
  }

  if (permissions.canManageProjectMembers(id, projectOrgId)) {
    return <Navigate to="/projects/$id/settings" params={{ id }} replace />
  }

  if (permissions.canCreateSubmission(id, projectOrgId)) {
    return <Navigate to="/projects/$id/submissions" params={{ id }} replace />
  }

  return <Navigate to="/projects/$id/isolates" params={{ id }} replace />
}

export const Route = createFileRoute('/projects/$id/')({
  component: ProjectIndexRoute,
})