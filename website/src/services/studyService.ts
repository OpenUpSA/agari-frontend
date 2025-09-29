import { songApi } from '@/utils/apiClient';

const generateStudyId = (pathogen: string): string => {
  const cleanPathogen = pathogen.toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .substring(0, 8);
  const randomNum = Math.floor(Math.random() * 900) + 100;
  return `${cleanPathogen}-${randomNum}`;
};

export interface CreateStudyRequest {
  studyId: string;
  name: string;
  description: string;
  organization?: string;
  info: {
    projectType: string;
    region: string;
    [key: string]: any;
  };
}

export interface StudyResponse {
  studyId: string;
  name: string;
  description: string;
  organization?: string;
  info: {
    projectType: string;
    region: string;
    [key: string]: any;
  };
  createdAt?: string;
  status?: string;
}

export interface AnalysisResponse {
  analysisId: string;
  studyId: string;
  analysisType: {
    name: string;
    version: number;
  };
  analysisState: string;
  files?: Array<{
    fileName: string;
    fileType: string;
    fileSize: number;
    fileMd5sum: string;
    objectId?: string;
  }>;
  info?: {
    submissionName?: string;
    technology?: string;
    submittedBy?: string;
  };
  createdAt: string;
}

class StudyService {
  async createStudy(studyData: {
    name: string;
    description: string;
    pathogen?: string;
    region?: string;
    sharingPolicy?: string;
  }): Promise<StudyResponse> {
    const pathogen = studyData.pathogen || "Other";
    const studyId = generateStudyId(pathogen);
    
    const requestData: CreateStudyRequest = {
      studyId: studyId,
      name: studyData.name,
      description: studyData.description,
      organization: 'NICD South Africa',
      info: {
        projectType: "genomics",
        region: studyData.region || "South Africa",
        pathogen: pathogen,
        sharingPolicy: studyData.sharingPolicy || "public"
      }
    };

    try {
      const response = await songApi.createStudy(requestData);
      const data = await response.json();
      
      const result = {
        studyId: studyId,
        name: studyData.name,
        description: studyData.description,
        organization: 'NICD South Africa',
        info: requestData.info,
        createdAt: data?.createdAt || new Date().toISOString(),
        status: 'active'
      };
      
      return result;
    } catch (error) {
      throw error;
    }
  }

  async getStudy(studyId: string): Promise<StudyResponse> {
    try {
      const response = await songApi.getStudy(studyId);
      const data = await response.json();
      return data;
    } catch (error) {
      throw error;
    }
  }

  async listAllStudies(): Promise<StudyResponse[]> {
    try {
      const response = await songApi.getStudies();
      const data = await response.json();
      const studyIds = Array.isArray(data) ? data : [];
      
      if (studyIds.length === 0) {
        return [];
      }
    
      const studyDetailsPromises = studyIds.map(async (studyId: string, index: number) => {
        try {
          const studyResponse = await songApi.getStudy(studyId);
          const studyData = await studyResponse.json();
          return studyData;
        } catch (error) {
          return null;
        }
      });
      
      const studyDetails = await Promise.all(studyDetailsPromises);
      const validStudies = studyDetails.filter((study): study is NonNullable<typeof study> => study !== null);
      
      const transformedStudies = validStudies.map((study: any) => ({
        studyId: study.studyId || study.id,
        name: study.name || study.studyId,
        description: study.description || '',
        organization: study.organization || 'Unknown',
        info: study.info || {},
        createdAt: study.createdAt,
        status: 'active'
      }));
      
      return transformedStudies;
    } catch (error) {
      return [];
    }
  }

  async updateStudy(studyId: string, updateData: {
    name?: string;
    description?: string;
    pathogen?: string;
    region?: string;
    sharingPolicy?: string;
  }): Promise<StudyResponse> {
    try {
      const currentStudy = await this.getStudy(studyId);
      
      const requestData = {
        studyId: studyId,
        name: updateData.name || currentStudy.name,
        description: updateData.description || currentStudy.description,
        organization: currentStudy.organization,
        info: {
          ...currentStudy.info,
          ...(updateData.pathogen && { pathogen: updateData.pathogen }),
          ...(updateData.region && { region: updateData.region }),
          ...(updateData.sharingPolicy && { sharingPolicy: updateData.sharingPolicy })
        }
      };

      const response = await songApi.updateStudy(studyId, requestData);
      const data = await response.json();
      return data;
    } catch (error) {
      throw error;
    }
  }

  async submitAnalysis(studyId: string, analysisData: any): Promise<any> {
    try {
      const response = await songApi.submitAnalysis(studyId, analysisData);
      const data = await response.json();
      return data;
    } catch (error) {
      throw error;
    }
  }

  async getStudyAnalyses(studyId: string): Promise<AnalysisResponse[]> {
    try {
      try {
        await this.getStudy(studyId);
      } catch (studyError) {
        throw new Error(`Study '${studyId}' not found or you don't have permission to access it. Please check the study ID and your permissions.`);
      }
      
      const response = await songApi.getAnalyses(studyId);
      const data = await response.json();
      
      const analyses = Array.isArray(data) ? data : 
                      data?.analyses || [];
      
      const transformedAnalyses = analyses.map((analysis: any) => ({
        analysisId: analysis.analysisId || analysis.id || 'unknown',
        studyId: analysis.studyId || studyId,
        analysisType: analysis.analysisType || { name: 'unknown', version: 1 },
        analysisState: analysis.analysisState || analysis.state || 'UNPUBLISHED',
        files: analysis.files || [],
        info: {
          submissionName: analysis.info?.submissionName || analysis.name || 'Untitled Analysis',
          technology: analysis.info?.technology || 'Unknown',
          submittedBy: analysis.info?.submittedBy || 'Unknown',
          ...analysis.info
        },
        createdAt: analysis.createdAt || new Date().toISOString()
      }));
      
      return transformedAnalyses;
    } catch (error) {
      if (error instanceof Error) {
        if (error.message.includes('not found or you don\'t have permission')) {
          throw error;
        }
        
        if (error.message.includes('401')) {
          throw new Error('Authentication failed. Please login again.');
        } else if (error.message.includes('403')) {
          throw new Error(`Access denied to study '${studyId}'. You may not have permission to view this study.`);
        } else if (error.message.includes('404')) {
          throw new Error(`Study '${studyId}' not found. Please check the study ID.`);
        } else if (error.message.includes('500')) {
          throw new Error(`Server error when fetching analyses for study '${studyId}'. This may be due to an invalid study ID format or a backend issue. Please try again or contact support.`);
        }
      }
      
      return [];
    }
  }

  async publishAnalysis(studyId: string, analysisId: string): Promise<any> {
    try {
      const response = await songApi.publishAnalysis(studyId, analysisId);
      const data = await response.json();
      return data;
    } catch (error) {
      throw error;
    }
  }

  async unpublishAnalysis(studyId: string, analysisId: string): Promise<any> {
    try {
      const response = await songApi.unpublishAnalysis(studyId, analysisId);
      const data = await response.json();
      return data;
    } catch (error) {
      throw error;
    }
  }

  async getUserInfo(): Promise<any> {
    const userInfo = {
      username: 'current-user',
      organisation_id: ['NICD South Africa'],
      email: 'user@nicd.ac.za',
      roles: ['user']
    };
    
    return userInfo;
  }

  async getAnalysis(studyId: string, analysisId: string) {
    return await songApi.getAnalysis(studyId, analysisId)
  }
  
  async getAnalysisFiles(studyId: string, analysisId: string) {
    const analysis = await songApi.getAnalysis(studyId, analysisId)
    const data = await analysis.json()
    return { analysisId, files: data.files }
  }
  
  async getPublishedAnalysis(studyId: string, analysisId: string) {
    const analysis = await songApi.getAnalysis(studyId, analysisId)
    const data = await analysis.json()
    return { analysisId, publishedFiles: data.files }
  }

  async createProject(projectData: {
    name: string;
    description: string;
    pathogen?: string;
    region?: string;
    sharingPolicy?: string;
  }): Promise<StudyResponse> {
    return this.createStudy(projectData);
  }

  async listAllProjects(): Promise<StudyResponse[]> {
    return this.listAllStudies();
  }

  async getProject(projectId: string): Promise<StudyResponse> {
    return this.getStudy(projectId);
  }
}

export const studyService = new StudyService();
