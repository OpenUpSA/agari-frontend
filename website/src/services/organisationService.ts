import { folioApi } from '@/utils/apiClient';

export interface OrganisationRequest {
  name: string;
  abbreviation?: string;
  description?: string;
  country?: string;
  city?: string;
  address?: string;
  website?: string;
  contact_email?: string;
}

export interface OrganisationResponse {
  id: string;
  name: string;
  abbreviation?: string;
  description?: string;
  country?: string;
  city?: string;
  address?: string;
  website?: string;
  contact_email?: string;
  created_at?: string;
  updated_at?: string;
}

export interface OrganisationMember {
  user_id: string;
  email: string;
  name?: string;
  surname?: string;
  username?: string;
  role?: string;
  joined_at?: string;
  projectCount?: number;
  isMixed?: boolean;
}

class OrganisationService {
  async listOrganisations(): Promise<OrganisationResponse[]> {
    try {
      const response = await folioApi.listOrganisations();
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Failed to list organisations:', errorText);
        return [];
      }
      
      const data = await response.json();
      return Array.isArray(data) ? data : data.organisations || data.data || [];
    } catch (error) {
      console.error('Error listing organisations:', error);
      return [];
    }
  }

  async createOrganisation(orgData: OrganisationRequest): Promise<OrganisationResponse> {
    try {
      const response = await folioApi.createOrganisation(orgData);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to create organisation: ${response.status} ${errorText}`);
      }
      
      const data = await response.json();
      return data.organisation || data;
    } catch (error) {
      console.error('Error creating organisation:', error);
      throw error;
    }
  }

  async getOrganisation(orgId: string): Promise<OrganisationResponse> {
    try {
      const response = await folioApi.getOrganisation(orgId);
      
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error(`Organisation '${orgId}' not found`);
        }
        if (response.status === 403) {
          throw new Error(`Access denied to organisation '${orgId}'`);
        }
        const errorText = await response.text();
        throw new Error(`Failed to fetch organisation: ${response.status} ${errorText}`);
      }
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching organisation:', error);
      throw error;
    }
  }

  async updateOrganisation(
    orgId: string,
    updateData: Partial<OrganisationRequest>
  ): Promise<OrganisationResponse> {
    try {
      const response = await folioApi.updateOrganisation(orgId, updateData);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to update organisation: ${response.status} ${errorText}`);
      }
      
      const data = await response.json();
      return data.organisation || data;
    } catch (error) {
      console.error('Error updating organisation:', error);
      throw error;
    }
  }

  async deleteOrganisation(orgId: string): Promise<void> {
    try {
      const response = await folioApi.deleteOrganisation(orgId);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to delete organisation: ${response.status} ${errorText}`);
      }
    } catch (error) {
      console.error('Error deleting organisation:', error);
      throw error;
    }
  }

  async listOrganisationMembers(orgId: string): Promise<OrganisationMember[]> {
    try {
      const response = await folioApi.listOrganisationMembers(orgId);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Failed to list organisation members:', errorText);
        return [];
      }
      
      const data = await response.json();
      const rawMembers = Array.isArray(data) ? data : data.members || data.users || [];
      
      const mappedMembers = rawMembers.map((member: any) => {
        const orgRole = member.roles?.find((role: string) => 
          role.startsWith('agari-org-')
        );
        
        const projectAdminIds = member.attributes?.['project-admin'] || [];
        const projectContributorIds = member.attributes?.['project-contributor'] || [];
        
        if (orgRole && projectAdminIds.length === 0 && projectContributorIds.length === 0) {
          const roleMap: { [key: string]: string } = {
            'agari-org-owner': 'Owner',
            'agari-org-admin': 'Organisation Admin',
            'agari-org-contributor': 'Organisation Contributor',
            'agari-org-viewer': 'Organisation Viewer'
          };
          
          return {
            user_id: member.user_id,
            email: member.email,
            name: member.attributes?.name?.[0],
            surname: member.attributes?.surname?.[0],
            role: roleMap[orgRole] || orgRole,
            username: member.username,
            joined_at: member.joined_at,
            projectCount: 0,
            isMixed: false
          };
        }
        
        if (orgRole === 'agari-org-owner') {
          return {
            user_id: member.user_id,
            email: member.email,
            name: member.attributes?.name?.[0],
            surname: member.attributes?.surname?.[0],
            role: 'Owner',
            username: member.username,
            joined_at: member.joined_at,
            projectCount: 0,
            isMixed: false
          };
        }
        
        const allProjectIds = new Set([...projectAdminIds, ...projectContributorIds]);
        const projectCount = allProjectIds.size;
        
        let role: string;
        let isMixed = false;
        
        if (orgRole && projectCount > 0) {
          role = 'Mixed';
          isMixed = true;
        } else if (projectAdminIds.length > 0 && projectContributorIds.length > 0) {
          role = 'Mixed';
          isMixed = true;
        } else if (projectAdminIds.length > 0) {
          role = 'Project Admin';
          isMixed = false;
        } else if (projectContributorIds.length > 0) {
          role = 'Project Contributor';
          isMixed = false;
        } else {
          role = 'No Role';
          isMixed = false;
        }
        
        return {
          user_id: member.user_id,
          email: member.email,
          name: member.attributes?.name?.[0],
          surname: member.attributes?.surname?.[0],
          role: role,
          username: member.username,
          joined_at: member.joined_at,
          projectCount: projectCount,
          isMixed: isMixed
        };
      });
      
      return mappedMembers;
    } catch (error) {
      console.error('Error listing organisation members:', error);
      return [];
    }
  }

  async inviteOrganisationMember(
    orgId: string, 
    email: string, 
    role: 'org-owner' | 'org-admin' | 'org-contributor' | 'org-viewer'
  ): Promise<void> {
    try {
      const createUserResponse = await folioApi.createUser({
        email,
        redirect_uri: window.location.origin,
        send_email: false
      });

      if (!createUserResponse.ok) {
        const errorText = await createUserResponse.text();
        throw new Error(`Failed to create user: ${errorText}`);
      }

      const userData = await createUserResponse.json();
      const userId = userData.user_id;

      const addMemberResponse = await folioApi.addMemberToOrganisation(orgId, {
        user_id: userId,
        email: email,
        role: role,
        redirect_uri: window.location.origin,
        send_email: true
      });

      if (!addMemberResponse.ok) {
        const errorText = await addMemberResponse.text();
        throw new Error(`Failed to invite member: ${errorText}`);
      }
    } catch (error) {
      console.error('Error inviting organisation member:', error);
      throw error;
    }
  }

  async updateOrganisationMemberRole(
    orgId: string, 
    userId: string, 
    role: 'org-admin' | 'org-contributor' | 'org-viewer'
  ): Promise<void> {
    try {
      const getRedirectUri = (): string => {
        if (typeof window === 'undefined') {
          return 'http://localhost:3000';
        }
        return window.location.origin;
      };

      const response = await folioApi.updateOrganisationUserRole(orgId, {
        user_id: userId,
        role: role,
        redirect_uri: getRedirectUri(),
        force_role: true
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to update member role: ${response.status} ${errorText}`);
      }
    } catch (error) {
      console.error('Error updating organisation member role:', error);
      throw error;
    }
  }

  async changeOrganisationOwnership(
    orgId: string,
    currentOwnerId: string,
    newOwnerId: string
  ): Promise<void> {
    try {
      const getRedirectUri = (): string => {
        if (typeof window === 'undefined') {
          return 'http://localhost:3000';
        }
        return window.location.origin;
      };

      const response = await folioApi.changeOrganisationOwner(orgId, {
        current_owner_id: currentOwnerId,
        new_owner_id: newOwnerId,
        redirect_uri: getRedirectUri()
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to change organisation ownership: ${response.status} ${errorText}`);
      }
    } catch (error) {
      console.error('Error changing organisation ownership:', error);
      throw error;
    }
  }

  async removeOrganisationMember(orgId: string, userId: string): Promise<void> {
    try {
      const response = await folioApi.removeMemberFromOrganisation(orgId, { user_id: userId });
      
      if (!response.ok) {
        const errorText = await response.text();
        
        if (response.status === 404 && errorText.includes('User not found in Keycloak')) {
          throw new Error(
            'This user no longer exists in the authentication system. ' +
            'Please contact support to clean up this member record.'
          );
        }
        
        throw new Error(`Failed to remove member: ${response.status} ${errorText}`);
      }
    } catch (error) {
      console.error('Error removing organisation member:', error);
      throw error;
    }
  }
}

export const organisationService = new OrganisationService();
