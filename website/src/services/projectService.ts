import { folioApi } from '@/utils/apiClient';
import { analysisService } from './analysisService';

const generateProjectId = (pathogen: string): string => {
  const cleanPathogen = pathogen.toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .substring(0, 8);
  const randomNum = Math.floor(Math.random() * 900) + 100;
  return `${cleanPathogen}-${randomNum}`;
};

export interface ProjectRequest {
  name: string;
  description: string;
  pathogen?: string;
  region?: string;
  privacy?: string;
  organization?: string;
}

export interface ProjectResponse {
  id: string;
  name: string;
  description: string;
  pathogen?: string;
  region?: string;
  privacy?: string;
  organization?: string;
  createdAt?: string;
  updatedAt?: string;
  status?: string;
  info?: {
    projectType: string;
    region: string;
    pathogen?: string;
    pathogenId?: string;
    privacy?: string;
    [key: string]: any;
  };
}

export interface AnalysisResponse {
  analysisId: string;
  name: string;
  technology?: string;
  genomicFormat?: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
  files?: Array<{ fileId: string; fileName: string; fileSize?: number }>;
}

export interface UserResponse {
  email?: string;
  [key: string]: unknown;
}

class ProjectService {
  private generateStudyId(projectId: string): string {
    const projectPrefix = projectId.split('-')[0].substring(0, 8);
    const timestamp = Date.now().toString().slice(-6);
    return `${projectPrefix}-${timestamp}`;
  }

  async createProject(projectData: {
    name: string;
    description: string;
    pathogen?: string;
    region?: string;
    privacy?: string;
  }): Promise<ProjectResponse> {
    
    if (!projectData.pathogen) {
      throw new Error('Pathogen is required');
    }
  
    const requestData = {
      name: projectData.name,
      description: projectData.description,
      pathogen_id: projectData.pathogen,
      privacy: projectData.privacy,
    };
  
    try {
      const response = await folioApi.createProject(requestData);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to create project: ${response.status} ${errorText}`);
      }
      
      const data = await response.json();
      
      const project = data.project;
      
      if (!project || !project.id) {
        throw new Error('Invalid response from Folio - no project ID returned');
      }
      
      let pathogenName = 'Unknown Pathogen';
      if (project.pathogen_id) {
        try {
          const pathogenData = await folioApi.getPathogen(project.pathogen_id);
          pathogenName = pathogenData?.name || 'Unknown Pathogen';
        } catch (error) {
          pathogenName = 'Unknown Pathogen';
        }
      }
      
      return {
        id: project.id,
        name: project.name,
        description: project.description,
        organization: project.organisation_id || 'NICD South Africa',
        pathogen: pathogenName,
        region: projectData.region || "South Africa",
        privacy: project.privacy || projectData.privacy,
        createdAt: project.created_at || new Date().toISOString(),
        status: 'active',
        info: {
          projectType: "genomics",
          region: projectData.region || "South Africa",
          pathogen: pathogenName,
          pathogenId: project.pathogen_id,
          privacy: project.privacy || projectData.privacy
        }
      };
    } catch (error) {
      throw error;
    }
  }

  async getProject(projectId: string): Promise<ProjectResponse> {
    try {
      const response = await folioApi.getProject(projectId);
      
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error(`Project '${projectId}' not found`);
        }
        if (response.status === 403) {
          throw new Error(`Access denied to project '${projectId}'`);
        }
        const errorText = await response.text();
        throw new Error(`Failed to fetch project: ${response.status} ${errorText}`);
      }
      
      const data = await response.json();
      
      let pathogenName = 'Unknown Pathogen';
      if (data.pathogen_id) {
        try {
          const pathogenData = await folioApi.getPathogen(data.pathogen_id);
          pathogenName = pathogenData?.name || 'Unknown Pathogen';
        } catch (error) {
          pathogenName = 'Unknown Pathogen';
        }
      }
      
      return {
        id: data.id || projectId,
        name: data.name || 'Untitled Project',
        description: data.description || '',
        organization: data.organisation_id === 'system' ? 'NICD South Africa' : (data.organisation_id || 'Unknown'),
        pathogen: pathogenName,
        region: "South Africa",
        privacy: data.privacy,
        createdAt: data.created_at,
        status: data.deleted_at ? 'deleted' : 'active',
        info: {
          projectType: "genomics",
          region: "South Africa",
          pathogen: pathogenName,
          pathogenId: data.pathogen_id,
          privacy: data.privacy
        }
      };
    } catch (error) {
      throw error;
    }
  }

  async listProjects(): Promise<ProjectResponse[]> {
    try {
      const response = await folioApi.listProjects();
      
      if (!response.ok) {
        const errorText = await response.text();
        return [];
      }
      
      const data = await response.json();
      
      const projects = Array.isArray(data) ? data : data.projects || data.data || [];
      
      if (projects.length === 0) {
        return [];
      }
      
      const pathogenIds = [...new Set(projects.map((p: any) => p.pathogen_id).filter(Boolean))];
      
      const pathogenMap = new Map();
      
      for (const pathogenId of pathogenIds) {
        try {
          const pathogenData = await folioApi.getPathogen(pathogenId as string);
          const pathogenName = pathogenData?.name || 'Unknown Pathogen';
          pathogenMap.set(pathogenId, pathogenName);
        } catch (error) {
          pathogenMap.set(pathogenId, 'Unknown Pathogen');
        }
      }
      
      return projects.map((project: any) => {
        const pathogenName = pathogenMap.get(project.pathogen_id) || 'Unknown Pathogen';
        
        return {
          id: project.id,
          name: project.name || 'Untitled Project',
          description: project.description || '',
          organization: project.organisation_id === 'system' ? 'NICD South Africa' : (project.organisation_id || 'Unknown'),
          pathogen: pathogenName,
          region: "South Africa",
          privacy: project.privacy,
          createdAt: project.created_at,
          status: project.deleted_at ? 'deleted' : 'active',
          info: {
            projectType: "genomics",
            region: "South Africa",
            pathogen: pathogenName,
            pathogenId: project.pathogen_id,
            privacy: project.privacy
          }
        };
      });
    } catch (error) {
      return [];
    }
  }

  async updateProject(projectId: string, updateData: {
    name?: string;
    description?: string;
    pathogen?: string;
    region?: string;
    privacy?: string;
    organization?: string;
  }): Promise<ProjectResponse> {
    try {
      const currentProject = await this.getProject(projectId);
      
      const requestData: any = {
        name: updateData.name || currentProject.name,
        description: updateData.description || currentProject.description,
      };

      if (updateData.privacy) {
        requestData.privacy = updateData.privacy;
      }

      const response = await folioApi.updateProject(projectId, requestData);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to update project: ${response.status} ${errorText}`);
      }
      
      const data = await response.json();
      
      return {
        id: data.id || projectId,
        name: data.name || requestData.name,
        description: data.description || requestData.description,
        organization: data.organisation_id || currentProject.organization,
        pathogen: currentProject.pathogen,
        region: currentProject.region,
        privacy: data.privacy || updateData.privacy || currentProject.privacy,
        createdAt: data.created_at || currentProject.createdAt,
        status: data.deleted_at ? 'deleted' : 'active',
        info: {
          projectType: currentProject.info?.projectType || "genomics",
          region: currentProject.info?.region || "South Africa",
          pathogen: currentProject.info?.pathogen,
          pathogenId: currentProject.info?.pathogenId,
          privacy: data.privacy || updateData.privacy || currentProject.privacy
        }
      };
    } catch (error) {
      throw error;
    }
  }

  async deleteProject(projectId: string): Promise<void> {
    try {
      const response = await folioApi.deleteProject(projectId);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to delete project: ${response.status} ${errorText}`);
      }
    } catch (error) {
      throw error;
    }
  }

  async restoreProject(projectId: string): Promise<void> {
    try {
      const response = await folioApi.restoreProject(projectId);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to restore project: ${response.status} ${errorText}`);
      }
    } catch (error) {
      throw error;
    }
  }

  async addUserToProject(projectId: string, userId: string, role: string): Promise<void> {
    try {
      const response = await folioApi.addUserToProject(projectId, { user_id: userId, role });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to add user to project: ${response.status} ${errorText}`);
      }
    } catch (error) {
      throw error;
    }
  }

  async listProjectUsers(projectId: string): Promise<any[]> {
    try {
      const response = await folioApi.listProjectUsers(projectId);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to list project users: ${response.status} ${errorText}`);
      }
      
      const data = await response.json();
      return Array.isArray(data) ? data : data.users || [];
    } catch (error) {
      return [];
    }
  }

  async removeUserFromProject(projectId: string, userId: string): Promise<void> {
    try {
      const response = await folioApi.removeUserFromProject(projectId, userId);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to remove user from project: ${response.status} ${errorText}`);
      }
    } catch (error) {
      throw error;
    }
  }

  async createProjectInvitation(projectId: string, invitation: {
    email: string;
    role: string;
  }): Promise<any> {
    try {
      const response = await folioApi.createProjectInvitation(projectId, {
        email: invitation.email,
        role: invitation.role,
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to create invitation: ${response.status} ${errorText}`);
      }
      
      const data = await response.json();
      return data;
    } catch (error) {
      throw error;
    }
  }

  async listProjectInvitations(projectId: string): Promise<any[]> {
    try {
      const response = await folioApi.listProjectInvitations(projectId);
      
      if (!response.ok) {
        if (response.status === 404) {
          return [];
        }
        const errorText = await response.text();
        throw new Error(`Failed to list project invitations: ${response.status} ${errorText}`);
      }
      
      const data = await response.json();
      return Array.isArray(data) ? data : data.invitations || [];
    } catch (error) {
      return [];
    }
  }

  async getProjectMembersWithInvitations(projectId: string): Promise<{
    members: any[];
    invitations: any[];
  }> {
    try {
      const [members, invitations] = await Promise.all([
        this.listProjectUsers(projectId),
        this.listProjectInvitations(projectId)
      ]);

      return {
        members: members || [],
        invitations: invitations || []
      };
    } catch (error) {
      return {
        members: [],
        invitations: []
      };
    }
  }

  async cancelProjectInvitation(projectId: string, invitationId: string): Promise<void> {
    try {
      const response = await folioApi.cancelProjectInvitation(projectId, invitationId);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to cancel invitation: ${response.status} ${errorText}`);
      }
    } catch (error) {
      throw error;
    }
  }

  async getUser(): Promise<UserResponse> {
    try {
      const response = await folioApi.getUserInfo();

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to fetch user: ${response.status} ${errorText}`);
      }

      const data = await response.json();

      if (!data || typeof data !== 'object') {
        throw new Error('Invalid user payload received from Folio');
      }

      return data as UserResponse;
    } catch (error) {
      throw error;
    }
  }

  async getUserInfo(): Promise<any> {
    const userInfo = {
      username: 'current-user',
      organisation_id: ['system'],
      email: 'user@nicd.ac.za',
      roles: ['user']
    };
    
    return userInfo;
  }

  async getProjectAnalyses(projectId: string): Promise<any[]> {
    try {
      return [];
    } catch (error) {
      return [];
    }
  }

  async createStudyForProject(projectId: string, studyData: {
    name: string;
    description: string;
  }): Promise<any> {
    const proposedStudyId = this.generateStudyId(projectId);

    const project = await this.getProject(projectId);
    
    const response = await folioApi.createStudy({
      studyId: proposedStudyId,
      projectId: projectId,
      pathogenId: project.info?.pathogenId,
      name: studyData.name,
      description: studyData.description,
      study_type: 'genomics'
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to create study: ${response.status} ${errorText}`);
    }
    
    const data = await response.json();
    
    const study = data.study || data;
    
    const backendStudyId = study.studyId || study.study_id || study.id;
    
    if (!backendStudyId) {
      throw new Error('Backend did not return a valid study ID');
    }
    
    return {
      study_id: backendStudyId,
      name: study.name || studyData.name,
      description: study.description || studyData.description,
      project_id: projectId,
      created_at: study.created_at || new Date().toISOString()
    }
  }

  async listStudiesForProject(projectId: string): Promise<any[]> {
    try {
      const response = await folioApi.listStudies();
      
      if (!response.ok) {
        return [];
      }
      
      const data = await response.json();
      const allStudies = Array.isArray(data) ? data : data.studies || [];
      
      const projectStudies = allStudies.filter((study: any) => 
        study.project_id === projectId || study.projectId === projectId
      );
      
      return projectStudies;
    } catch (error) {
      return [];
    }
  }

  async getStudyAnalyses(studyId: string): Promise<any[]> {
    try {
      return await analysisService.listAnalyses(studyId);
    } catch (error) {
      return [];
    }
  }

  async getStudyAnalysis(studyId: string, analysisId: string): Promise<any> {
    return await analysisService.getAnalysis(studyId, analysisId);
  }

  async getProjectAnalysis(studyId: string, analysisId: string): Promise<any> {
    return await analysisService.getAnalysis(studyId, analysisId);
  }
  async publishProjectAnalysis(studyId: string, analysisId: string) {
    return await analysisService.publishAnalysis(studyId, analysisId);
  }

  async unpublishProjectAnalysis(studyId: string, analysisId: string) {
    return await analysisService.unpublishAnalysis(studyId, analysisId);
  }
}

export const projectService = new ProjectService();
