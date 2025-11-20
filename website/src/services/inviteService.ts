import { folioApi } from '@/utils/apiClient';

export interface PendingInvite {
  id: string;
  email: string;
  role: string;
  type: 'project' | 'organisation';
  project_id?: string;
  organisation_id?: string;
  invited_at: string;
  expires_at: string;
  status: 'pending' | 'accepted' | 'expired' | 'revoked';
}

export interface InviteToken {
  token: string;
  type: 'project' | 'organisation';
  project_id?: string;
  organisation_id?: string;
}

class InviteService {
  async createProjectInvite(
    projectId: string,
    email: string,
    role: string,
    sendEmail: boolean = true
  ): Promise<{ invite_id: string; token: string; email: string }> {
    try {
      const userResponse = await folioApi.createUser({
        email,
        redirect_uri: window.location.origin,
        send_email: sendEmail
      });

      if (!userResponse.ok) {
        const errorText = await userResponse.text();
        throw new Error(`Failed to create user invite: ${errorText}`);
      }

      const userData = await userResponse.json();

      const response = await folioApi.addUserToProject(projectId, {
        user_id: userData.user_id,
        role: this.mapToBackendProjectRole(role),
        redirect_uri: window.location.origin,
        send_email: false
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to add user to project: ${errorText}`);
      }

      const data = await response.json();
      
      // Storing the pending invite locally for now until we get backend tracking
      this.storePendingInviteLocally('project', projectId, email, role);
      
      return {
        invite_id: data.invite_id || `project_${projectId}_${email}_${Date.now()}`,
        token: userData.magic_link || data.token || '',
        email
      };
    } catch (error) {
      throw error;
    }
  }

  async createOrganisationInvite(
    organisationId: string,
    email: string,
    role: string,
    sendEmail: boolean = true
  ): Promise<{ invite_id: string; token: string; email: string }> {
    try {
      const response = await folioApi.addMemberToOrganisation(organisationId, {
        email,
        role: this.mapToBackendOrgRole(role),
        redirect_uri: window.location.origin,
        send_email: sendEmail
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to create organisation invite: ${errorText}`);
      }

      const data = await response.json();
      
      this.storePendingInviteLocally('organisation', organisationId, email, role);
      
      return {
        invite_id: data.invite_id || `org_${organisationId}_${email}_${Date.now()}`,
        token: data.token || '',
        email
      };
    } catch (error) {
      throw error;
    }
  }

  async acceptProjectInvite(token: string): Promise<{ project_id: string; user_id: string }> {
    try {
      const data = await folioApi.acceptProjectInvite(token);
      
      this.cleanupLocalInviteByToken(token);
      
      return data;
    } catch (error) {
      throw error;
    }
  }

  async acceptOrganisationInvite(token: string): Promise<{ organisation_id: string; user_id: string }> {
    try {
      const data = await folioApi.acceptOrganisationInvite(token);
      
      this.cleanupLocalInviteByToken(token);
      
      return data;
    } catch (error) {
      throw error;
    }
  }

  getPendingProjectInvites(projectId: string): PendingInvite[] {
    try {
      const storageKey = `agari_pending_project_invites_${projectId}`;
      const saved = localStorage.getItem(storageKey);
      
      if (!saved) return [];
      
      const parsed = JSON.parse(saved);
      const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
      
      const validInvites = parsed.filter((invite: any) => 
        invite.invitedAt > thirtyDaysAgo
      ).map((invite: any) => {
        let emailStr = '';
        let roleStr = '';
        
        if (typeof invite.email === 'string') {
          emailStr = invite.email;
        } else if (invite.email && typeof invite.email === 'object' && invite.email.email) {
          emailStr = invite.email.email;
          roleStr = invite.email.role || invite.role || 'Viewer';
        }
        
        if (typeof invite.role === 'string') {
          roleStr = invite.role;
        }
        
        if (!roleStr) {
          roleStr = 'Viewer';
        }
        
        return {
          id: `project_${projectId}_${emailStr}`,
          email: emailStr,
          role: roleStr,
          type: 'project' as const,
          project_id: projectId,
          invited_at: new Date(invite.invitedAt).toISOString(),
          expires_at: new Date(invite.invitedAt + (30 * 24 * 60 * 60 * 1000)).toISOString(),
          status: 'pending' as const
        };
      });
      
      if (validInvites.length !== parsed.length || validInvites.length > 0) {
        localStorage.setItem(storageKey, JSON.stringify(
          validInvites.map((inv: PendingInvite) => ({
            email: inv.email,
            role: inv.role,
            invitedAt: new Date(inv.invited_at).getTime()
          }))
        ));
      }
      
      return validInvites;
    } catch (error) {
      console.error('Failed to load pending project invites:', error);
      return [];
    }
  }

  getPendingOrganisationInvites(organisationId: string): PendingInvite[] {
    try {
      const storageKey = `agari_pending_org_invites_${organisationId}`;
      const saved = localStorage.getItem(storageKey);
      
      if (!saved) return [];
      
      const parsed = JSON.parse(saved);
      const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
      
      const validInvites = parsed.filter((invite: any) => 
        invite.invitedAt > thirtyDaysAgo
      ).map((invite: any) => {
        let emailStr = '';
        let roleStr = '';
        
        if (typeof invite.email === 'string') {
          emailStr = invite.email;
        } else if (invite.email && typeof invite.email === 'object' && invite.email.email) {
          emailStr = invite.email.email;
          roleStr = invite.email.role || invite.role || 'Viewer';
        }
        
        if (typeof invite.role === 'string') {
          roleStr = invite.role;
        }
        
        if (!roleStr) {
          roleStr = 'Viewer';
        }
        
        return {
          id: `org_${organisationId}_${emailStr}`,
          email: emailStr,
          role: roleStr,
          type: 'organisation' as const,
          organisation_id: organisationId,
          invited_at: new Date(invite.invitedAt).toISOString(),
          expires_at: new Date(invite.invitedAt + (30 * 24 * 60 * 60 * 1000)).toISOString(),
          status: 'pending' as const
        };
      });
      
      if (validInvites.length !== parsed.length || validInvites.length > 0) {
        localStorage.setItem(storageKey, JSON.stringify(
          validInvites.map((inv: PendingInvite) => ({
            email: inv.email,
            role: inv.role,
            invitedAt: new Date(inv.invited_at).getTime()
          }))
        ));
      }
      
      return validInvites;
    } catch (error) {
      console.error('Failed to load pending organisation invites:', error);
      return [];
    }
  }

  removePendingInvite(type: 'project' | 'organisation', id: string, email: string): void {
    try {
      const storageKey = type === 'project' 
        ? `agari_pending_project_invites_${id}`
        : `agari_pending_org_invites_${id}`;
        
      const saved = localStorage.getItem(storageKey);
      if (!saved) return;
      
      const parsed = JSON.parse(saved);
      const updated = parsed.filter((invite: any) => invite.email !== email);
      
      if (updated.length === 0) {
        localStorage.removeItem(storageKey);
      } else {
        localStorage.setItem(storageKey, JSON.stringify(updated));
      }
    } catch (error) {
      console.error('Failed to remove pending invite:', error);
    }
  }

  cleanupAcceptedInvites(type: 'project' | 'organisation', id: string, memberEmails: string[]): void {
    try {
      const storageKey = type === 'project' 
        ? `agari_pending_project_invites_${id}`
        : `agari_pending_org_invites_${id}`;
        
      const saved = localStorage.getItem(storageKey);
      if (!saved) return;
      
      const parsed = JSON.parse(saved);
      const emailSet = new Set(memberEmails.map(email => email.toLowerCase()));
      
      const stillPending = parsed.filter((invite: any) => 
        !emailSet.has(invite.email.toLowerCase())
      );
      
      if (stillPending.length === 0) {
        localStorage.removeItem(storageKey);
      } else if (stillPending.length !== parsed.length) {
        localStorage.setItem(storageKey, JSON.stringify(stillPending));
      }
    } catch (error) {
      console.error('Failed to cleanup accepted invites:', error);
    }
  }

  private mapToBackendProjectRole(role: string): string {
    const roleMap: Record<string, string> = {
      'Admin': 'project-admin',
      'Contributor': 'project-contributor', 
      'Viewer': 'project-viewer'
    };
    
    return roleMap[role] || role;
  }

  private mapToBackendOrgRole(role: string): string {
    const roleMap: Record<string, string> = {
      'Owner': 'org-owner',
      'Organisation Admin': 'org-admin',
      'Organisation Contributor': 'org-contributor',
      'Organisation Viewer': 'org-viewer',
      'Organisation Partial': 'agari-org-partial',
      'Admin': 'org-admin',
      'Contributor': 'org-contributor',
      'Viewer': 'org-viewer',
      'Partial': 'agari-org-partial'
    };
    
    return roleMap[role] || role.toLowerCase();
  }

  mapToDisplayRole(backendRole: string): string {
    const roleMap: Record<string, string> = {
      'org-owner': 'Owner',
      'org-admin': 'Organisation Admin',
      'org-contributor': 'Organisation Contributor',
      'org-viewer': 'Organisation Viewer',
      'agari-org-partial': 'Organisation Partial',
      'project-admin': 'Admin',
      'project-contributor': 'Contributor',
      'project-viewer': 'Viewer'
    };
    
    return roleMap[backendRole] || backendRole;
  }

  isOrgPartialRole(role: string): boolean {
    return role === 'agari-org-partial' || role === 'Organisation Partial' || role === 'Partial';
  }

  getOrgPartialPermissions(): {
    canViewProjects: boolean;
    canContributeToProjects: boolean;
    canManageMembers: boolean;
    canCreateProjects: boolean;
  } {
    return {
      canViewProjects: true,
      canContributeToProjects: true,
      canManageMembers: false,
      canCreateProjects: false
    };
  }

  private storePendingInviteLocally(
    type: 'project' | 'organisation',
    id: string,
    email: string,
    role: string
  ): void {
    try {
      const storageKey = type === 'project' 
        ? `agari_pending_project_invites_${id}`
        : `agari_pending_org_invites_${id}`;
        
      const saved = localStorage.getItem(storageKey);
      const existing = saved ? JSON.parse(saved) : [];
      
      const isExisting = existing.some((invite: any) => invite.email === email);
      if (isExisting) return;
      
      const newInvite = {
        email,
        role,
        invitedAt: Date.now()
      };
      
      existing.push(newInvite);
      localStorage.setItem(storageKey, JSON.stringify(existing));
    } catch (error) {
      console.error('Failed to store pending invite locally:', error);
    }
  }

  private cleanupLocalInviteByToken(token: string): void {
    try {
      const pendingInviteKey = localStorage.getItem('agari_pending_invite');
      if (pendingInviteKey) {
        const stored = JSON.parse(pendingInviteKey);
        if (stored.token === token) {
          localStorage.removeItem('agari_pending_invite');
        }
      }
    } catch (error) {
      console.error('Failed to cleanup local invite by token:', error);
    }
  }
}

export const inviteService = new InviteService();
