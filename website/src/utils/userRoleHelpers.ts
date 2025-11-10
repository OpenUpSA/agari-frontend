export interface UserRoleInfo {
  role: string;
  projectCount: number;
  isMixed: boolean;
  allProjects: boolean;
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
    if (hasOrgOwner) {
      return { role: 'Owner', projectCount: 0, isMixed: false, allProjects: true };
    }
    if (hasOrgAdmin) {
      return { role: 'Organisation Admin', projectCount: 0, isMixed: false, allProjects: true };
    }
    if (hasOrgContributor) {
      return { role: 'Organisation Contributor', projectCount: 0, isMixed: false, allProjects: true };
    }
    if (hasOrgViewer) {
      return { role: 'Organisation Viewer', projectCount: 0, isMixed: false, allProjects: true };
    }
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
    return { role: 'Mixed', projectCount, isMixed: true, allProjects: false };
  }
  if (hasProjectAdmin) {
    return { role: 'Project Admin', projectCount, isMixed: false, allProjects: false };
  }
  if (hasProjectContributor) {
    return { role: 'Project Contributor', projectCount, isMixed: false, allProjects: false };
  }
  if (hasProjectViewer) {
    return { role: 'Project Viewer', projectCount, isMixed: false, allProjects: false };
  }

  return { role: 'No Role', projectCount: 0, isMixed: false, allProjects: false };
}