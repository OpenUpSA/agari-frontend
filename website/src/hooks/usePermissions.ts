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
  
  return {
    canManageProjectMembers: (projectId: string) => 
      ready && (
        data.permissions.manage_project_users?.some(role => 
          data.user.roles?.includes(role)
        ) ||
        data.user.attributes['project-admin']?.includes(projectId)
      ),
    
    canCreateSubmission: (projectId: string) => 
      ready && (
        data.user.roles?.includes('system-admin') ||
        data.user.roles?.includes('agari-org-owner') ||
        data.user.roles?.includes('agari-org-admin') ||
        data.permissions.submit_to_study?.some(role => 
          data.user.roles?.includes(role)
        ) ||
        data.user.attributes['project-admin']?.includes(projectId) ||
        data.user.attributes['project-contributor']?.includes(projectId)
      ),
    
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
    
    ready,
  }
}