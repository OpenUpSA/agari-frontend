import { folioApi } from '@/utils/apiClient';
import { analysisService } from './analysisService';
import { authService } from './authService';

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
  owner?: string;
  info?: {
    projectType: string;
    region?: string;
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

export interface PaginationResponse {
  page: number;
  limit: number;
  total_count: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
}

class ProjectService {
  private generateStudyId(projectId: string): string {
    return projectId;
  }

  private async getUserAssignedProjectIds(): Promise<Set<string>> {
    try {
      const response = await folioApi.getUserInfo();
      if (!response.ok) {
        console.warn('Failed to fetch user info for assigned projects');
        return new Set();
      }
      
      const userInfo = await response.json();
      const attributes = userInfo.attributes || {};
      const projectIds = new Set<string>();
      
      ['project-admin', 'project-contributor', 'project-viewer'].forEach(role => {
        const roleProjects = attributes[role];
        if (Array.isArray(roleProjects)) {
          roleProjects.forEach(id => projectIds.add(id));
        }
      });
      
      return projectIds;
    } catch (error) {
      console.error('Failed to get user assigned projects:', error);
      return new Set();
    }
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

      let organizationName = 'Unknown';
      if (project.organisation_id) {
        try {
          const orgResponse = await folioApi.getOrganisation(project.organisation_id);
          if (orgResponse.ok) {
            const orgData = await orgResponse.json();
            organizationName = orgData.abbreviation || orgData.name || 'Unknown';
          }
        } catch (error) {
          console.warn('Could not get organization name:', error);
          organizationName = 'Unknown';
        }
      }

      let currentUserId = 'Unknown';
      try {
        const userInfoResponse = await folioApi.getUserInfo();
        if (userInfoResponse.ok) {
          const userInfo = await userInfoResponse.json();
          currentUserId = userInfo.user_id || userInfo.id || 'Unknown';
        }
      } catch (error) {
        console.warn('Could not get current user ID:', error);
      }

      const projectResponse = {
        id: project.id,
        name: project.name,
        description: project.description,
        organization: organizationName,
        pathogen: pathogenName,
        region: project.region || projectData.region,
        privacy: project.privacy || projectData.privacy,
        createdAt: project.created_at || new Date().toISOString(),
        status: 'active',
        owner: currentUserId,
        info: {
          projectType: "genomics",
          region: project.region || projectData.region,
          pathogen: pathogenName,
          pathogenId: project.pathogen_id,
          privacy: project.privacy || projectData.privacy
        }
      };

      if (typeof window !== 'undefined' && window.location) {
        setTimeout(() => {
          try {
            const event = new CustomEvent('invalidate-user-info', { 
              detail: { projectId: project.id, userId: currentUserId } 
            });
            window.dispatchEvent(event);
          } catch (error) {
            console.warn('Failed to invalidate user info cache:', error);
          }
        }, 100);
      }
      
      return projectResponse;
    } catch (error) {
      throw error;
    }
  }

  async getProject(projectId: string): Promise<ProjectResponse> {
    try {
      const response = await folioApi.getProject(projectId);
      
      if (!response.ok) {
        if (response.status === 404 || response.status === 403) {
          
          try {
            const assignedProjectIds = await this.getUserAssignedProjectIds();

            if (assignedProjectIds.has(projectId)) {

              const listResponse = await folioApi.listProjects({ limit: 1000 });
              
              if (listResponse.ok) {
                const listData = await listResponse.json();
                const projects = listData.projects || [];
                const project = projects.find((p: any) => p.id === projectId);
                
                if (project) {
                  return await this.enrichProjectData(project, projectId);
                }
              }
              
              throw new Error(
                `You have permission to access this project, but it's not being returned. `
              );
            }
          } catch (fallbackError) {
            console.error('Fallback failed:', fallbackError);
          }
          
          if (response.status === 404) {
            throw new Error(`Project '${projectId}' not found`);
          }
          if (response.status === 403) {
            throw new Error(`Access denied to project '${projectId}'`);
          }
        }
        
        const errorText = await response.text();
        throw new Error(`Failed to fetch project: ${response.status} ${errorText}`);
      }
      
      const data = await response.json();
      return await this.enrichProjectData(data, projectId);
      
    } catch (error) {
      throw error;
    }
  }

  private async enrichProjectData(project: any, projectId: string): Promise<ProjectResponse> {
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
      id: project.id || projectId,
      name: project.name || 'Untitled Project',
      description: project.description || '',
      organization: project.organisation_id || '',
      pathogen: pathogenName,
      region: project.region,
      privacy: project.privacy,
      createdAt: project.created_at,
      status: project.deleted_at ? 'deleted' : 'active',
      owner: project.user_id || project.owner || project.created_by || project.creator || 'Unknown',
      info: {
        projectType: "genomics",
        region: project.region,
        pathogen: pathogenName,
        pathogenId: project.pathogen_id,
        privacy: project.privacy
      }
    };
  }

  async listProjects(params?: {
    page?: number;
    limit?: number;
    search?: string;
    organisation_id?: string;
    pathogen_id?: string;
  }): Promise<{
    projects: ProjectResponse[];
    pagination: PaginationResponse;
    pathogenMap?: Map<string, string>;
    organizationMap?: Map<string, string>;
  }> {
    try {
      const [projectsResponse, assignedProjectIds] = await Promise.all([
        folioApi.listProjects(params),
        this.getUserAssignedProjectIds()
      ]);
      
      if (!projectsResponse.ok) {
        return {
          projects: [],
          pagination: {
            page: 1,
            limit: 20,
            total_count: 0,
            total_pages: 0,
            has_next: false,
            has_prev: false
          }
        };
      }
      
      const data = await projectsResponse.json();
      let projects = data.projects || [];
      const pagination = data.pagination || {
        page: 1,
        limit: 20,
        total_count: projects.length,
        total_pages: 1,
        has_next: false,
        has_prev: false
      };
      
      const backendProjectIds = new Set(projects.map((p: any) => p.id));
      const missingProjectIds = [...assignedProjectIds].filter(id => !backendProjectIds.has(id));
      
      if (missingProjectIds.length > 0) {
        const missingProjectPromises = missingProjectIds.map(async (projectId) => {
          try {
            const projectResponse = await folioApi.getProject(projectId);
            if (projectResponse.ok) {
              return await projectResponse.json();
            }
          } catch (error) {
            console.warn(`Failed to fetch project ${projectId}:`, error);
          }
          return null;
        });
        
        const missingProjects = (await Promise.all(missingProjectPromises)).filter(Boolean);
        projects = [...projects, ...missingProjects];
      }
      
      if (projects.length === 0) {
        return { projects: [], pagination };
      }
      
      const pathogenIds = [...new Set(projects.map((p: any) => p.pathogen_id).filter(Boolean))] as string[];
      const organisationIds = [...new Set(projects.map((p: any) => p.organisation_id).filter(Boolean))] as string[];
      

      const [pathogenMap, organizationMap] = await Promise.all([
        this.batchFetchPathogens(pathogenIds),
        this.batchFetchOrganizations(organisationIds)
      ]);
      
      const enrichedProjects = projects.map((project: any) => {
        const pathogenName = pathogenMap.get(project.pathogen_id) || 'Unknown Pathogen';
        const organisationName = organizationMap.get(project.organisation_id) || 'Unknown';
        
        return {
          id: project.id,
          name: project.name || 'Untitled Project',
          description: project.description || '',
          organization: organisationName,
          pathogen: pathogenName,
          region: project.region,
          privacy: project.privacy,
          createdAt: project.created_at,
          status: project.deleted_at ? 'deleted' : 'active',
          owner: project.user_id || project.owner || project.created_by || project.creator || 'Unknown',
          info: {
            projectType: "genomics",
            region: project.region,
            pathogen: pathogenName,
            pathogenId: project.pathogen_id,
            privacy: project.privacy
          }
        };
      });
      
      return {
        projects: enrichedProjects,
        pagination,
        pathogenMap,
        organizationMap
      };
    } catch (error) {
      return {
        projects: [],
        pagination: {
          page: 1,
          limit: 20,
          total_count: 0,
          total_pages: 0,
          has_next: false,
          has_prev: false
        }
      };
    }
  }

  private async batchFetchPathogens(pathogenIds: string[]): Promise<Map<string, string>> {
    const pathogenMap = new Map<string, string>();
    
    if (pathogenIds.length === 0) return pathogenMap;
    
    const pathogenPromises = pathogenIds.map(async (pathogenId) => {
      try {
        const pathogenData = await folioApi.getPathogen(pathogenId);
        return {
          id: pathogenId,
          name: pathogenData?.name || 'Unknown Pathogen'
        };
      } catch (error) {
        return {
          id: pathogenId,
          name: 'Unknown Pathogen'
        };
      }
    });
    
    const pathogens = await Promise.all(pathogenPromises);
    pathogens.forEach(({ id, name }) => {
      pathogenMap.set(id, name);
    });
    
    return pathogenMap;
  }

  private async batchFetchOrganizations(organizationIds: string[]): Promise<Map<string, string>> {
    const organizationMap = new Map<string, string>();
    
    if (organizationIds.length === 0) return organizationMap;
    
    const organizationPromises = organizationIds.map(async (orgId) => {
      if (!orgId || orgId === 'null') {
        return { id: orgId, name: 'Unknown' };
      }
      
      try {
        const orgResponse = await folioApi.getOrganisation(orgId);
        if (orgResponse.ok) {
          const orgData = await orgResponse.json();
          return {
            id: orgId,
            name: orgData.abbreviation || orgData.name || 'Unknown'
          };
        }
      } catch (error) {
      }
      
      return { id: orgId, name: 'Unknown' };
    });
    
    const organizations = await Promise.all(organizationPromises);
    organizations.forEach(({ id, name }) => {
      organizationMap.set(id, name);
    });
    
    return organizationMap;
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
        region: data.region || currentProject.region,
        privacy: data.privacy || updateData.privacy || currentProject.privacy,
        createdAt: data.created_at || currentProject.createdAt,
        status: data.deleted_at ? 'deleted' : 'active',
        owner: data.user_id || data.owner || currentProject.owner,
        info: {
          projectType: currentProject.info?.projectType || "genomics",
          region: data.region || currentProject.info?.region,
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

  async addUserToProject(projectId: string, userId: string, role: string): Promise<any> {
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

  async getProjectUser(projectId: string, userId: string): Promise<any> {
    try {
      const response = await folioApi.getProjectUser(projectId, userId);
      
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error(`User not found in project`);
        }
        if (response.status === 403) {
          throw new Error(`Access denied`);
        }
        
        const errorText = await response.text();
        throw new Error(`Failed to fetch project user: ${response.status} ${errorText}`);
      }
      
      return await response.json();
    } catch (error) {
      throw error;
    }
  }

  async changeUserRole(projectId: string, userId: string, role: string, forceRole: boolean = true): Promise<void> {
    try {
      const getRedirectUri = (): string => {
        if (typeof window === 'undefined') {
          return 'http://localhost:3000';
        }
        return window.location.origin;
      };

      const response = await folioApi.updateProjectUserRole(projectId, {
        user_id: userId,
        role: role,
        redirect_uri: getRedirectUri(),
        force_role: forceRole
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to change user role: ${response.status} ${errorText}`);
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
    try {
      const response = await folioApi.getUserInfo();

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to fetch user info: ${response.status} ${errorText}`);
      }

      const data = await response.json();

      if (!data || typeof data !== 'object') {
        throw new Error('Invalid user info payload received');
      }

      return data;
    } catch (error) {
      console.error('Error fetching user info from Keycloak:', error);
      throw error;
    }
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
    };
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

  async publishProjectAnalysis(studyId: string, analysisId: string): Promise<any> {
    return await analysisService.publishAnalysis(studyId, analysisId);
  }

  async unpublishProjectAnalysis(studyId: string, analysisId: string): Promise<any> {
    return await analysisService.unpublishAnalysis(studyId, analysisId);
  }

  async getAllPublishedSamplesByPathogen(pathogenId: string): Promise<any[]> {
    // console.log('getting all for pathogen', pathogenId)
    try {

      const projectsResponse = await this.listProjects({ 
        pathogen_id: pathogenId,
        limit: 1000
      });
      
      if (projectsResponse.projects.length === 0) {
        return [];
      }
      
      const validProjects = projectsResponse.projects.filter(project => {
        const projectPathogenId = project.info?.pathogenId;
        return (projectPathogenId === pathogenId) && (project?.privacy === 'public');
      });
      
      const allCases: any[] = [];
      
      const batchSize = 3;
      for (let i = 0; i < validProjects.length; i += batchSize) {
        const batch = validProjects.slice(i, i + batchSize);
        
        const batchPromises = batch.map(async (project) => {
          try {
            const studies = await this.listStudiesForProject(project.id);
            if (studies.length === 0) return [];
            
            const projectCases: any[] = [];
            
            for (const study of studies) {              
              try {
                const studyId = study.study_id || study.studyId;
                const analyses = await this.getStudyAnalyses(studyId);
                
                for (const analysis of analyses) {
                  const analysisState = analysis.analysisState || analysis.state || analysis.status;
                  
                  const normalizedState = typeof analysisState === 'string' ? analysisState.toUpperCase() : '';
                  // console.log(studyId, study.status, normalizedState)

                  if (normalizedState !== 'PUBLISHED') {
                    continue;
                  }
                  
                  if (analysis.samples && Array.isArray(analysis.samples) && analysis.samples.length > 0) {
                    analysis.samples.forEach((sample: any, index: number) => {
                      const caseRow = {
                        id: `${analysis.analysisId || analysis.id}-${sample.isolate_id || index}`,
                        isolate_id: sample.isolate_id || sample.specimen_collector_sample_id || 'Unknown',
                        study_id: sample.studyId || sample.study_id || studyId || 'Unknown',
                        project_id: project.id,
                        project_name: project.name,
                        sample_collection_date: sample.sample_collection_date || '',
                        geo_loc_name_country: (sample.geo_loc_name_country || 'Unknown').replace(/_/g, ' '),
                        lineage_clade_name: sample.lineage_clade_name || sample.lineage_name || sample.lineage || 'Unknown',
                        subject_age_at_time_of_specimen_collection: sample.host_age || sample.subject_age_at_time_of_specimen_collection || 0,
                        
                        pathogen_id: pathogenId,
                        pathogen_name: project.pathogen,
                        
                        ...sample,
                      };
                      projectCases.push(caseRow);
                    });
                  }
                }
              } catch (studyError) {
                console.error(`Error processing study ${study.study_id || study.studyId}:`, studyError);
              }
            }
            
            return projectCases;
          } catch (projectError) {
            console.error(`Error processing project ${project.id}:`, projectError);
            return [];
          }
        });
        
        const batchResults = await Promise.all(batchPromises);
        batchResults.forEach(projectCases => {
          allCases.push(...projectCases);
        });
        
        if (i + batchSize < validProjects.length) {
          await new Promise(resolve => setTimeout(resolve, 50));
        }
      }
      
      return allCases;
    } catch (error) {
      console.error('Error fetching published samples by pathogen:', error);
      return [];
    }
  }
}

export const projectService = new ProjectService();
