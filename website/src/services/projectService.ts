import { folioApi } from '@/utils/apiClient';

export interface ProjectRequest {
  name: string;
  description: string;
  pathogen?: string;
  region?: string;
  sharingPolicy?: string;
  organization?: string;
}

export interface ProjectResponse {
  id: string;
  name: string;
  description: string;
  pathogen?: string;
  region?: string;
  sharingPolicy?: string;
  organization?: string;
  createdAt?: string;
  updatedAt?: string;
  status?: string;
}

class ProjectService {
  async getProject(projectId: string): Promise<ProjectResponse> {
    try {
      const response = await folioApi.getProject(projectId);
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Failed to get project:', error);
      throw error;
    }
  }

  async updateProject(projectId: string, updateData: {
    name?: string;
    description?: string;
    pathogen?: string;
    region?: string;
    sharingPolicy?: string;
    organization?: string;
  }): Promise<ProjectResponse> {
    try {
      const response = await folioApi.updateProject(projectId, updateData);
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Failed to update project:', error);
      throw error;
    }
  }

  async createProject(projectData: ProjectRequest): Promise<ProjectResponse> {
    try {
      const response = await folioApi.createProject(projectData);
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Failed to create project:', error);
      throw error;
    }
  }

  async listProjects(): Promise<ProjectResponse[]> {
    try {
      const response = await folioApi.listProjects();
      const data = await response.json();
      return Array.isArray(data) ? data : data.projects || [];
    } catch (error) {
      console.error('Failed to list projects:', error);
      throw error;
    }
  }
}

export const projectService = new ProjectService();
