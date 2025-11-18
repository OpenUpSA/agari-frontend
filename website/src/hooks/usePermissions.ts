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
  
  const hasOrgWideRole = () => {
    if (!ready) return false
    return (
      data.user.roles?.includes('agari-org-owner') ||
      data.user.roles?.includes('agari-org-admin') ||
      data.user.roles?.includes('agari-org-contributor') ||
      data.user.roles?.includes('agari-org-viewer') ||
      data.user.roles?.includes('agari-org-partial')
    )
  }
  
  const isViewerOnlyContext = (projectId: string, projectOrgId?: string) => {
    if (!ready || !projectOrgId) return false
    
    return !isMyOrgProject(projectOrgId) && !isDirectlyAssigned(projectId)
  }
  
  const isOwner = () => {
    if (!ready) return false
    return data.user.roles?.includes('agari-org-owner')
  }
  
  const isOrgAdmin = () => {
    if (!ready) return false
    return data.user.roles?.includes('agari-org-admin')
  }
  
  const isOrgContributor = () => {
    if (!ready) return false
    return data.user.roles?.includes('agari-org-contributor')
  }
  
  const isOrgViewer = () => {
    if (!ready) return false
    return data.user.roles?.includes('agari-org-viewer')
  }
  
  const isOrgPartial = () => {
    if (!ready) return false
    return data.user.roles?.includes('agari-org-partial')
  }
  
  const isProjectAdmin = (projectId: string) => {
    if (!ready) return false
    return data.user.attributes['project-admin']?.includes(projectId)
  }
  
  const isProjectContributor = (projectId: string) => {
    if (!ready) return false
    return data.user.attributes['project-contributor']?.includes(projectId)
  }
  
  const isProjectViewer = (projectId: string) => {
    if (!ready) return false
    return data.user.attributes['project-viewer']?.includes(projectId)
  }
  
  // ORG PERMISSIONS
  
  const canManageOrgSettings = (orgId: string) => {
    if (!ready) return false
    return (
      data.user.organisation_id?.includes(orgId) &&
      isOwner()
    )
  }
  
  const canManageOrgMembers = (orgId: string) => {
    if (!ready) return false
    return (
      data.user.organisation_id?.includes(orgId) &&
      (isOwner() || isOrgAdmin())
    )
  }
  
  const canTransferOrgOwnership = (orgId: string) => {
    if (!ready) return false
    return (
      data.user.organisation_id?.includes(orgId) &&
      isOwner()
    )
  }
  
  const canViewOrgActivityLog = (orgId: string) => {
    if (!ready) return false
    return (
      data.user.organisation_id?.includes(orgId) &&
      (isOwner() || isOrgAdmin())
    )
  }
  
  const canCreateProject = (orgId: string) => {
    if (!ready) return false
    return (
      data.user.organisation_id?.includes(orgId) &&
      (isOwner() || isOrgAdmin())
    )
  }
  
  // PROJECT PERMISSIONS
  
  const canManageProjectSettings = (projectId: string, projectOrgId?: string) => {
    if (!ready) return false

    if (isViewerOnlyContext(projectId, projectOrgId)) {
      return false
    }
    
    if (projectOrgId && isMyOrgProject(projectOrgId)) {
      if (isOwner() || isOrgAdmin()) {
        return true
      }
    }
    
    return isProjectAdmin(projectId)
  }
  
  const canDeleteProject = (projectId: string, projectOrgId?: string) => {
    if (!ready) return false
    
    if (isViewerOnlyContext(projectId, projectOrgId)) {
      return false
    }
    
    if (projectOrgId && isMyOrgProject(projectOrgId)) {
      if (isOwner() || isOrgAdmin()) {
        return true
      }
    }
    
    return isProjectAdmin(projectId)
  }
  
  const canManageProjectMembers = (projectId: string, projectOrgId?: string) => {
    if (!ready) return false
    
    if (isViewerOnlyContext(projectId, projectOrgId)) {
      return false
    }
    
    // Only Org Owner and Org Admin can invite members to projects
    if (projectOrgId && isMyOrgProject(projectOrgId)) {
      if (isOwner() || isOrgAdmin()) {
        return true
      }
    }
    
    // Project Admin cannot invite members - removed this line
    return false
  }
  
  // DATA & SUBMISSION PERMISSIONS
  
  const canViewAllSubmissions = (projectId: string, projectOrgId?: string) => {
    if (!ready) return false
    
    if (isViewerOnlyContext(projectId, projectOrgId)) {
      return false
    }
    
    if (projectOrgId && isMyOrgProject(projectOrgId)) {
      if (isOwner() || isOrgAdmin()) {
        return true
      }
    }

    return isProjectAdmin(projectId)
  }
  
  const canViewOwnSubmissions = (projectId: string, projectOrgId?: string) => {
    if (!ready) return false
    
    if (isViewerOnlyContext(projectId, projectOrgId)) {
      return false
    }
    
    if (projectOrgId && isMyOrgProject(projectOrgId)) {
      if (isOwner() || isOrgAdmin() || isOrgContributor()) {
        return true
      }
    }
    
    return (
      isProjectAdmin(projectId) ||
      isProjectContributor(projectId)
    )
  }
  
  const canCreateSubmission = (projectId: string, projectOrgId?: string) => {
    if (!ready) return false
    
    if (isViewerOnlyContext(projectId, projectOrgId)) {
      return false
    }
    
    if (projectOrgId && isMyOrgProject(projectOrgId)) {
      if (isOwner() || isOrgAdmin() || isOrgContributor()) {
        return true
      }
    }

    return (
      isProjectAdmin(projectId) ||
      isProjectContributor(projectId)
    )
  }
  
  const canPublishOwnDraft = (projectId: string, projectOrgId?: string) => {
    if (!ready) return false
    
    if (isViewerOnlyContext(projectId, projectOrgId)) {
      return false
    }
    
    if (projectOrgId && isMyOrgProject(projectOrgId)) {
      if (isOwner() || isOrgAdmin() || isOrgContributor()) {
        return true
      }
    }
    
    return (
      isProjectAdmin(projectId) ||
      isProjectContributor(projectId)
    )
  }
  
  const canPublishAnyDraft = (projectId: string, projectOrgId?: string) => {
    if (!ready) return false
    
    if (isViewerOnlyContext(projectId, projectOrgId)) {
      return false
    }
    
    if (projectOrgId && isMyOrgProject(projectOrgId)) {
      if (isOwner() || isOrgAdmin()) {
        return true
      }
    }
    
    return isProjectAdmin(projectId)
  }
  
  // DATA ACCESS PERMISSIONS
  
  const canViewPublishedData = (projectId: string, projectOrgId?: string) => {
    if (!ready) return false
    
    if (projectOrgId && isMyOrgProject(projectOrgId)) {
      if (isOwner() || isOrgAdmin() || isOrgContributor() || isOrgViewer()) {
        return true
      }
    }
    
    return (
      isProjectAdmin(projectId) ||
      isProjectContributor(projectId) ||
      isProjectViewer(projectId)
    )
  }
  
  const canDownloadPublishedData = (projectId: string, projectOrgId?: string) => {
    if (!ready) return false
    
    if (projectOrgId && isMyOrgProject(projectOrgId)) {
      if (isOwner() || isOrgAdmin() || isOrgContributor() || isOrgViewer()) {
        return true
      }
    }
    
    return (
      isProjectAdmin(projectId) ||
      isProjectContributor(projectId) ||
      isProjectViewer(projectId)
    )
  }
  
  const canViewOwnDraftData = (projectId: string, projectOrgId?: string) => {
    if (!ready) return false
    
    if (isViewerOnlyContext(projectId, projectOrgId)) {
      return false
    }
    
    if (projectOrgId && isMyOrgProject(projectOrgId)) {
      if (isOwner() || isOrgAdmin() || isOrgContributor()) {
        return true
      }
    }
    
    return (
      isProjectAdmin(projectId) ||
      isProjectContributor(projectId)
    )
  }
  
  const canViewAllDraftData = (projectId: string, projectOrgId?: string) => {
    if (!ready) return false
    
    if (isViewerOnlyContext(projectId, projectOrgId)) {
      return false
    }
    
    if (projectOrgId && isMyOrgProject(projectOrgId)) {
      if (isOwner() || isOrgAdmin()) {
        return true
      }
    }
    
    return isProjectAdmin(projectId)
  }
  
  const canViewProject = (projectId: string, projectOrgId?: string) => {
    if (!ready) return false
    
    if (projectOrgId && isMyOrgProject(projectOrgId)) {
      if (isOwner() || isOrgAdmin() || isOrgContributor() || isOrgViewer()) {
        return true
      }
    }
    
    return (
      isProjectAdmin(projectId) ||
      isProjectContributor(projectId) ||
      isProjectViewer(projectId)
    )
  }
  
  // ROUTE-LEVEL ACCESS (For /settings page)
  
  const canAccessOrgSettings = (orgId: string) => {
    if (!ready) return false
    return (
      data.user.organisation_id?.includes(orgId) &&
      (isOwner() || isOrgAdmin())
    )
  }
  
  return {
    // Organization-level permissions
    canManageOrgSettings,
    canManageOrgMembers,
    canTransferOrgOwnership,
    canViewOrgActivityLog,
    canCreateProject,
    canAccessOrgSettings,
    
    // Project-level permissions
    canManageProjectSettings,
    canDeleteProject,
    canManageProjectMembers,
    
    // Data & Submission management
    canViewAllSubmissions,
    canViewOwnSubmissions,
    canCreateSubmission,
    canPublishOwnDraft,
    canPublishAnyDraft,
    
    // Data access
    canViewPublishedData,
    canDownloadPublishedData,
    canViewOwnDraftData,
    canViewAllDraftData,
    canViewProject,
    
    isDirectlyAssigned,
    isMyOrgProject,
    isViewerOnlyContext,
    hasOrgWideRole,
    isOwner,
    isOrgAdmin,
    isOrgContributor,
    isOrgViewer,
    isOrgPartial,
    isProjectAdmin,
    isProjectContributor,
    isProjectViewer,
    
    ready,
  }
}
