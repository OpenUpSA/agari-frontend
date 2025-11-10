export interface UserRoleInfo {
    displayRole: string;
    projectCount: number;
    showAllProjects: boolean;
  }
  
  export function getUserRoleInfo(user: any): UserRoleInfo {
    const orgRoles = user.roles || [];
    const projectAdminIds = user.attributes?.['project-admin'] || [];
    const projectContributorIds = user.attributes?.['project-contributor'] || [];
    const projectViewerIds = user.attributes?.['project-viewer'] || [];


    const hasOrgOwner = orgRoles.includes('agari-org-owner');
    const hasOrgAdmin = orgRoles.includes('agari-org-admin');
    const hasOrgContributor = orgRoles.includes('agari-org-contributor');
    const hasOrgViewer = orgRoles.includes('agari-org-viewer');
    
    const hasAnyOrgRole = hasOrgOwner || hasOrgAdmin || hasOrgContributor || hasOrgViewer;
  
    if (hasAnyOrgRole) {
      let displayRole = 'Owner';
      if (hasOrgOwner) displayRole = 'Owner';
      else if (hasOrgAdmin) displayRole = 'Organisation Admin';
      else if (hasOrgContributor) displayRole = 'Organisation Contributor';
      else if (hasOrgViewer) displayRole = 'Organisation Viewer';
      
      return { 
        displayRole, 
        projectCount: 0, 
        showAllProjects: true 
      };
    }
  
    const allProjectIds = new Set([
      ...projectAdminIds,
      ...projectContributorIds,
      ...projectViewerIds
    ]);
    const projectCount = allProjectIds.size;
  
    const hasProjectAdmin = projectAdminIds.length > 0;
    const hasProjectContributor = projectContributorIds.length > 0;
    const hasProjectViewer = projectViewerIds.length > 0;
  
    const projectRoleTypes = [hasProjectAdmin, hasProjectContributor, hasProjectViewer].filter(Boolean).length;
  
    if (projectRoleTypes > 1) {
      return { 
        displayRole: 'Mixed', 
        projectCount, 
        showAllProjects: false 
      };
    }

    if (hasProjectAdmin) {
      return { 
        displayRole: 'Admin', 
        projectCount, 
        showAllProjects: false 
      };
    }
    if (hasProjectContributor) {
      return { 
        displayRole: 'Contributor', 
        projectCount, 
        showAllProjects: false 
      };
    }
    if (hasProjectViewer) {
      return { 
        displayRole: 'Viewer', 
        projectCount, 
        showAllProjects: false 
      };
    }
  
    return { 
      displayRole: 'No Role', 
      projectCount: 0, 
      showAllProjects: false 
    };
  }