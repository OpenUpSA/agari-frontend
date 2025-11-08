export interface UserRoleInfo {
  role: string;
  projectCount: number;
  isMixed: boolean;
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

  if (hasOrgOwner) {
    return { role: 'Owner', projectCount: 0, isMixed: false };
  }
  if (hasOrgAdmin) {
    return { role: 'Organisation Admin', projectCount: 0, isMixed: false };
  }
  if (hasOrgContributor) {
    return { role: 'Organisation Contributor', projectCount: 0, isMixed: false };
  }
  if (hasOrgViewer) {
    return { role: 'Organisation Viewer', projectCount: 0, isMixed: false };
  }
  
  const hasProjectAdmin = projectAdminIds.length > 0;
  const hasProjectContributor = projectContributorIds.length > 0;
  const hasProjectViewer = projectViewerIds.length > 0;

  const allProjectIds = new Set([
    ...projectAdminIds, 
    ...projectContributorIds,
    ...projectViewerIds
  ]);
  const projectCount = allProjectIds.size;
  
  const roleCount = [hasProjectAdmin, hasProjectContributor, hasProjectViewer].filter(Boolean).length;
  const isMixed = roleCount > 1;
  
  if (isMixed) {
    return { role: 'Mixed', projectCount, isMixed: true };
  }
  
  if (hasProjectAdmin) {
    return { role: 'Project Admin', projectCount, isMixed: false };
  }
  if (hasProjectContributor) {
    return { role: 'Project Contributor', projectCount, isMixed: false };
  }
  if (hasProjectViewer) {
    return { role: 'Project Viewer', projectCount, isMixed: false };
  }
  
  return { role: 'No Role', projectCount: 0, isMixed: false };
}