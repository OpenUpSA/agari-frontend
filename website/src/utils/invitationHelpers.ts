export interface InvitationStatus {
  isPending: boolean;
  inviteOrgId?: string;
  inviteType?: 'organisation' | 'project' | 'none';
  pendingProjects?: string[];
}

export interface UserWithInvitationStatus {
  user_id: string;
  email: string;
  name?: string;
  surname?: string;
  username?: string;
  role?: string;
  joined_at?: string;
  projectCount?: number;
  isMixed?: boolean;
  showAllProjects?: boolean;
  invitationStatus: InvitationStatus;
}

export function getInvitationStatus(user: any, currentOrgId?: string): InvitationStatus {
  const inviteOrgId = user.attributes?.['invite_org_id']?.[0] || 
                      user.invite_org_id || 
                      user.attributes?.invite_org_id;

  if (inviteOrgId) {
    const isOrgInvitePending = currentOrgId ? inviteOrgId === currentOrgId : true;
    return {
      isPending: isOrgInvitePending,
      inviteOrgId,
      inviteType: 'organisation'
    };
  }

  const projectAdminIds = user.attributes?.['project-admin'] || [];
  const projectContributorIds = user.attributes?.['project-contributor'] || [];
  const projectViewerIds = user.attributes?.['project-viewer'] || [];
  
  const hasProjectRoles = projectAdminIds.length > 0 || 
                         projectContributorIds.length > 0 || 
                         projectViewerIds.length > 0;

  if (hasProjectRoles) {
    const hasOrgRoles = user.roles && user.roles.some((role: string) => 
      role.includes('agari-org-') || role.includes('org-')
    );

    if (!hasOrgRoles) {
      const hasCompletedProfile = user.attributes?.name?.[0] && user.attributes?.surname?.[0];
      
      if (!hasCompletedProfile) {
        const allProjectIds = [...projectAdminIds, ...projectContributorIds, ...projectViewerIds];
        return {
          isPending: true,
          inviteType: 'project',
          pendingProjects: allProjectIds
        };
      }
    }
  }

  return { 
    isPending: false, 
    inviteType: 'none' 
  };
}

export function getPendingInvitations(users: any[], currentOrgId?: string): UserWithInvitationStatus[] {
  return users
    .map(user => ({
      ...user,
      invitationStatus: getInvitationStatus(user, currentOrgId)
    }))
    .filter(user => user.invitationStatus.isPending);
}

export function separateActiveAndPendingUsers(users: any[], currentOrgId?: string): {
  activeMembers: UserWithInvitationStatus[];
  pendingInvitations: UserWithInvitationStatus[];
} {
  const usersWithStatus = users.map(user => ({
    ...user,
    invitationStatus: getInvitationStatus(user, currentOrgId)
  }));

  const activeMembers = usersWithStatus.filter(user => !user.invitationStatus.isPending);
  const pendingInvitations = usersWithStatus.filter(user => user.invitationStatus.isPending);

  return { activeMembers, pendingInvitations };
}

export function getUserRoleInfoWithInvitation(user: any, currentOrgId?: string) {
  const invitationStatus = getInvitationStatus(user, currentOrgId);
  
  if (invitationStatus.isPending) {
    if (invitationStatus.inviteType === 'organisation') {
      return {
        displayRole: 'Pending Organisation Invitation',
        projectCount: 0,
        showAllProjects: false,
        invitationStatus
      };
    } else if (invitationStatus.inviteType === 'project') {
      const projectCount = invitationStatus.pendingProjects?.length || 0;
      return {
        displayRole: `Pending Project Invitation${projectCount > 1 ? 's' : ''}`,
        projectCount,
        showAllProjects: false,
        invitationStatus
      };
    }
  }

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
      return { displayRole: 'Owner', projectCount: 0, showAllProjects: true, invitationStatus };
    }
    if (hasOrgAdmin) {
      return { displayRole: 'Organisation Admin', projectCount: 0, showAllProjects: true, invitationStatus };
    }
    if (hasOrgContributor) {
      return { displayRole: 'Organisation Contributor', projectCount: 0, showAllProjects: true, invitationStatus };
    }
    if (hasOrgViewer) {
      return { displayRole: 'Organisation Viewer', projectCount: 0, showAllProjects: true, invitationStatus };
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
    return { displayRole: 'Mixed', projectCount, showAllProjects: false, invitationStatus };
  }
  if (hasProjectAdmin) {
    return { displayRole: 'Project Admin', projectCount, showAllProjects: false, invitationStatus };
  }
  if (hasProjectContributor) {
    return { displayRole: 'Project Contributor', projectCount, showAllProjects: false, invitationStatus };
  }
  if (hasProjectViewer) {
    return { displayRole: 'Project Viewer', projectCount, showAllProjects: false, invitationStatus };
  }

  return { displayRole: 'No Role', projectCount: 0, showAllProjects: false, invitationStatus };
}

export function hasPendingInvitation(user: any, currentOrgId?: string): boolean {
  return getInvitationStatus(user, currentOrgId).isPending;
}
