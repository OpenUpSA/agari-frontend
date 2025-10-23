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
  username?: string;
  role?: string;
  joined_at?: string;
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
      return Array.isArray(data) ? data : data.members || data.users || [];
    } catch (error) {
      console.error('Error listing organisation members:', error);
      return [];
    }
  }
}

export const organisationService = new OrganisationService();