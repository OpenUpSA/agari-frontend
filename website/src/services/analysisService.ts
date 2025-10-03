import { folioApi, songApi } from '@/utils/apiClient';
import { md5 } from 'js-md5';

export interface AnalysisFile {
  fileName: string;
  fileType: string;
  fileSize: number;
  fileAccess: string;
  dataType: string;
  fileMd5sum: string;
}

interface FolioAnalysisResponse {
  analysisId: string;
  files: Array<{ fileId: string; fileName: string; objectId?: string }>;
}

interface FolioFileUploadResponse {
  fileId: string;
  uploadUrl: string;
  uploadId?: string;
  objectId?: string;
}

class AnalysisService {
  private determineFileType(fileName: string): string {
    const name = fileName.toLowerCase();
    if (name.endsWith('.tsv')) return 'TSV';
    if (name.endsWith('.csv')) return 'CSV';
    if (name.endsWith('.fasta') || name.endsWith('.fa')) return 'FASTA';
    if (name.endsWith('.fastq') || name.endsWith('.fq')) return 'FASTQ';
    return 'TXT';
  }

  async listAnalyses(studyId: string) {
    try {
      const response = await songApi.getAnalyses(studyId);
      if (response.ok) {
        const data = await response.json();
        return Array.isArray(data) ? data : data.analyses || [];
      }
      
      const folioResponse = await folioApi.getStudyAnalyses(studyId);
      const folioData = await folioResponse.json();
      return Array.isArray(folioData) ? folioData : folioData.analyses || [];
    } catch (error) {
      throw error;
    }
  }

  async getAnalysis(studyId: string, analysisId: string) {
    try {
      const response = await songApi.getAnalysis(studyId, analysisId);
      if (response.ok) return await response.json();
      if (response.status === 404) return null;
    } catch (error) {
    }
    
    try {
      const response = await folioApi.getStudyAnalyses(studyId);
      if (!response.ok) {
        if (response.status === 404) return null;
        throw new Error(`Failed to get analyses: ${response.status}`);
      }
      
      const data = await response.json();
      const analyses = Array.isArray(data) ? data : data.analyses || [];
      return analyses.find((a: any) => a.analysisId === analysisId || a.id === analysisId) || null;
    } catch (error) {
      throw error;
    }
  }

  async publishAnalysis(studyId: string, analysisId: string) {
    const response = await folioApi.publishStudyAnalysis(studyId, analysisId);
    
    if (!response.ok) {
      let errorMessage = `Failed to publish analysis: ${response.status} ${response.statusText}`;
      try {
        const errorData = await response.json();
        if (errorData.message || errorData.error) {
          errorMessage = errorData.message || errorData.error;
        }
      } catch (parseError) {}
      
      const error = new Error(errorMessage);
      (error as any).status = response.status;
      throw error;
    }
    
    return await response.json();
  }

  async unpublishAnalysis(studyId: string, analysisId: string) {
    const response = await folioApi.unpublishStudyAnalysis(studyId, analysisId);
    return await response.json();
  }

  private async calculateMD5(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const buffer = event.target?.result as ArrayBuffer;
          resolve(md5(buffer));
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error('File read failed'));
      reader.readAsArrayBuffer(file);
    });
  }

  async submitAnalysisMetadata(data: {
    studyId: string;
    name: string;
    files: FileList;
    technology: string;
    genomicFormat: 'single' | 'multi';
    onProgress?: (progress: number, step: string) => void;
  }) {
    const { onProgress } = data;
    onProgress?.(5, 'Finding or creating study...');

    const projectId = data.studyId;
    const { projectService } = await import('@/services/projectService');
    
    const studies = await projectService.listStudiesForProject(projectId);
    
    let actualStudyId: string;
    if (studies.length > 0) {
      actualStudyId = studies[0].study_id;
    } else {
      const newStudy = await projectService.createStudyForProject(projectId, {
        name: `Study for ${data.name}`,
        description: `Auto-created study for analysis: ${data.name}`
      });
      actualStudyId = newStudy.study_id;
    }
    
    data.studyId = actualStudyId;

    onProgress?.(15, 'Calculating checksums...');

    const filesPayload: AnalysisFile[] = [];
    for (let i = 0; i < data.files.length; i++) {
      const file = data.files[i];
      const hash = await this.calculateMD5(file);
      filesPayload.push({
        fileName: file.name,
        fileType: this.determineFileType(file.name),
        fileSize: file.size,
        fileAccess: 'open',
        dataType: 'Sequencing Reads',
        fileMd5sum: hash,
      });
    }

    onProgress?.(40, 'Submitting metadata...');

    const analysisPayload = {
      studyId: data.studyId,
      analysisType: { name: 'sequencingRead', version: 1 },
      samples: [],
      files: filesPayload,
      experiment: { libraryStrategy: 'WGS', pairedEnd: false, aligned: false },
      info: { submittedBy: data.name || 'web-upload', technology: data.technology, genomicFormat: data.genomicFormat },
    };

    const submissionResponse = await folioApi.submitAnalysis(data.studyId, analysisPayload);
    
    if (submissionResponse.status === 409) {
      throw new Error(`This file has already been uploaded to this project. Duplicate files are not allowed.`);
    }
    
    if (!submissionResponse.ok) {
      const errorText = await submissionResponse.text();
      throw new Error(`Analysis submission failed: ${submissionResponse.status} - ${errorText}`);
    }
    
    const submissionResult: FolioAnalysisResponse = await submissionResponse.json();
    if (!submissionResult?.analysisId) {
      throw new Error('No analysis ID received from server');
    }

    onProgress?.(50, 'Retrieving file information...');

    let analysisDetails: any = null;
    const maxRetries = 8;
    const retryDelay = 3000;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      analysisDetails = await this.getAnalysis(data.studyId, submissionResult.analysisId);
      
      if (analysisDetails?.files?.length > 0 && analysisDetails.files.every((f: any) => f.objectId)) {
        break;
      }
      
      if (attempt < maxRetries) {
        await new Promise(resolve => setTimeout(resolve, retryDelay));
      }
    }
    
    if (!analysisDetails?.files?.length) {
      throw new Error(`Could not retrieve file information after ${maxRetries} attempts. The analysis was created but files cannot be uploaded.`);
    }

    const filesWithoutObjectIds = analysisDetails.files.filter((file: any) => !file.objectId);
    if (filesWithoutObjectIds.length > 0) {
      throw new Error(`Files are missing objectIds needed for upload.`);
    }

    onProgress?.(60, 'Uploading files to storage...');

    for (let i = 0; i < data.files.length; i++) {
      const file = data.files[i];
      const fileInfo = analysisDetails.files[i];
      
      if (!fileInfo?.objectId) {
        throw new Error(`No objectId found for file ${file.name}`);
      }
      
      const progress = 55 + (i / data.files.length) * 45;
      onProgress?.(progress, `Uploading ${file.name}...`);
      
      const formData = new FormData();
      formData.append('file', file);
      formData.append('object_id', fileInfo.objectId);
      
      const uploadResponse = await folioApi.uploadAnalysisFileWithFormData(
        data.studyId,
        submissionResult.analysisId,
        formData
      );
      
      if (!uploadResponse.ok) {
        const errorText = await uploadResponse.text();
        throw new Error(`File upload failed for ${file.name}: ${uploadResponse.status} - ${errorText}`);
      }
    }

    onProgress?.(95, 'Publishing analysis...');

    try {
      await this.publishAnalysis(data.studyId, submissionResult.analysisId);
    } catch (publishError) {
    }

    onProgress?.(100, 'Upload complete!');

    return { 
      analysisId: submissionResult.analysisId, 
      studyId: data.studyId
    };
  }
}

export const analysisService = new AnalysisService();