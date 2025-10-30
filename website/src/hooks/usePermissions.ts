// usePermissions.ts
import { useQuery } from '@tanstack/react-query'
import { authService } from '@/services/authService'

export function usePermissions() {
  const { data, isLoading } = useQuery({
    queryKey: ['agari-permissions'],
    queryFn: async () => {
      const permissions = await authService.getUserPermissions()
      return permissions
    },
  })
  
  const ready = !isLoading && data
  
  const isDirectlyAssigned = (projectId: string) => {
    if (!ready) return false
    return (
      data.user.attributes['project-admin']?.includes(projectId) ||
      data.user.attributes['project-contributor']?.includes(projectId) ||
      data.user.attributes['project-viewer']?.includes(projectId)
    )
  }

  const isMyOrgProject = (projectOrgId: string) => {
    if (!ready || !projectOrgId) return false
    return data.user.organisation_id?.includes(projectOrgId)
  }
  
  const isViewerOnlyContext = (projectId: string, projectOrgId?: string) => {
    if (!ready || !projectOrgId) return false
    
    return !isMyOrgProject(projectOrgId) && !isDirectlyAssigned(projectId)
  }
  
  return {
    canManageProjectMembers: (projectId: string, projectOrgId?: string) => {
      if (!ready) return false
      
      if (isViewerOnlyContext(projectId, projectOrgId)) {
        return false
      }
      return (
        data.permissions.manage_project_users?.some(role => 
          data.user.roles?.includes(role)
        ) ||
        data.user.attributes['project-admin']?.includes(projectId)
      )
    },
    
    canCreateSubmission: (projectId: string, projectOrgId?: string) => {
      if (!ready) return false
      
      if (isViewerOnlyContext(projectId, projectOrgId)) {
        return false
      }
      
      return (
        data.user.roles?.includes('system-admin') ||
        data.user.roles?.includes('agari-org-owner') ||
        data.user.roles?.includes('agari-org-admin') ||
        data.permissions.submit_to_study?.some(role => 
          data.user.roles?.includes(role)
        ) ||
        data.user.attributes['project-admin']?.includes(projectId) ||
        data.user.attributes['project-contributor']?.includes(projectId)
      )
    },
    
    canManageOrgMembers: (orgId: string) => 
      ready && 
      data.user.organisation_id?.includes(orgId) &&
      (
        data.permissions.add_org_members?.some(role => data.user.roles?.includes(role)) ||
        data.permissions.remove_org_members?.some(role => data.user.roles?.includes(role))
      ),
    
    canCreateProject: (orgId: string) => 
      ready && 
      data.user.organisation_id?.includes(orgId) &&
      (
        data.user.roles?.includes('system-admin') ||
        data.user.roles?.includes('agari-org-owner') ||
        data.user.roles?.includes('agari-org-admin') ||
        data.permissions.create_project?.some(role => data.user.roles?.includes(role))
      ),
    
    canViewProject: (projectId: string) => 
      ready && (
        data.permissions.create_project?.some(role => 
          data.user.roles?.includes(role)
        ) ||
        data.user.attributes['project-admin']?.includes(projectId) ||
        data.user.attributes['project-contributor']?.includes(projectId) ||
        data.user.attributes['project-viewer']?.includes(projectId)
      ),
    
    isDirectlyAssigned,
    isMyOrgProject,
    isViewerOnlyContext,
    ready,
  }
}