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

interface SubmissionResponse {
  submissionId?: string;
  submission_id?: string;
  analysisId: string;
  status?: string;
  files?: Array<{ fileId: string; fileName: string; objectId?: string }>;
}

export class ValidationError extends Error {
  public fieldErrors: Array<{ field: string; message: string }>;
  public errorId: string;
  public httpStatusCode: number;
  
  constructor(message: string, errorId: string, httpStatusCode: number, fieldErrors: Array<{ field: string; message: string }>) {
    super(message);
    this.name = 'ValidationError';
    this.errorId = errorId;
    this.httpStatusCode = httpStatusCode;
    this.fieldErrors = fieldErrors;
  }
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

  private parseSONGValidationErrors(errorResponse: any): Array<{ field: string; message: string }> {
    if (!errorResponse.message) return [];
    
    const parts = errorResponse.message.split(' - ');
    if (parts.length < 2) return [];
    
    const validationPart = parts[1];
    
    const errors = validationPart.split(',#/').map((err: string, index: number) => {
      const fullError = index === 0 ? err : '#/' + err;
      
      const colonIndex = fullError.indexOf(': ');
      if (colonIndex === -1) return null;
      
      const field = fullError.substring(0, colonIndex).replace('#/', '').trim();
      const message = fullError.substring(colonIndex + 2).trim();
      
      return { field, message };
    }).filter(Boolean);
    
    return errors as Array<{ field: string; message: string }>;
  }

  private async getPathogenData(pathogenId?: string): Promise<{ name?: string; scientific_name?: string } | undefined> {
    if (!pathogenId) return undefined
    
    try {
      const pathogenData = await folioApi.getPathogen(pathogenId)
      return pathogenData
    } catch (error) {
      console.error('Failed to fetch pathogen:', error)
      return undefined
    }
  }

  private getSchemaForPathogenName(pathogenName?: string, malariaSchemaType?: 'human' | 'vector'): { name: string; version: number } {
    if (!pathogenName) {
      throw new Error('Pathogen name is required to determine schema')
    }
    
    const normalizedName = pathogenName.toLowerCase().trim()
    
    if (normalizedName.includes('mpox') || normalizedName.includes('monkeypox')) {
      return { name: 'mpox_schema', version: 3 }
    }
    
    if (normalizedName.includes('cholera') || normalizedName.includes('vibrio cholerae')) {
      return { name: 'cholera_schema', version: 3 }
    }
    
    if (normalizedName.includes('klebsiella')) {
      return { name: 'klebsiella_schema', version: 3 }
    }
  
    if (normalizedName.includes('covid') || normalizedName.includes('sars-cov-2')) {
      return { name: 'sars_cov_schema', version: 3 }
    }
  
    if (normalizedName.includes('malaria') || normalizedName.includes('plasmodium')) {
      const schemaType = malariaSchemaType || 'human';
      return { name: `malaria_${schemaType}_schema`, version: 3 }
    }

    throw new Error(`No schema found for pathogen: ${pathogenName}. Please ensure a schema exists for this pathogen.`)
  }

  async listAnalyses(studyId: string) {
    try {
      const response = await songApi.getAnalyses(studyId, 'analysisStates=PUBLISHED,UNPUBLISHED');
      
      if (response.ok) {
        const data = await response.json();
        return Array.isArray(data) ? data : data.analyses || [];
      }
      
      try {
        const folioResponse = await folioApi.getStudyAnalyses(studyId);
        if (folioResponse.ok) {
          const folioData = await folioResponse.json();
          return Array.isArray(folioData) ? folioData : folioData.analyses || [];
        }
      } catch (folioError) {
        console.error('Folio fallback failed:', folioError);
      }
      
      return [];
    } catch (error) {
      console.error('Failed to list analyses:', error);
      return [];
    }
  }

  async getAnalysis(studyId: string, analysisId: string) {
    try {
      const response = await songApi.getAnalysis(studyId, analysisId);
      if (response.ok) {
        const analysis = await response.json();
        return analysis;
      }
      if (response.status === 404) {
        return null;
      }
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
    malariaSchemaType?: 'human' | 'vector';
    skipPublish?: boolean;
    onProgress?: (progress: number, step: string) => void;
  }) {
    const { onProgress } = data;
    
    try {
      onProgress?.(5, 'Preparing submission...');

      const projectId = data.studyId;
      const { projectService } = await import('@/services/projectService');
      const project = await projectService.getProject(projectId);
      
      onProgress?.(10, 'Verifying project study...');
      let studies = await projectService.listStudiesForProject(projectId);
      
      let actualStudyId: string;
      
      if (studies.length === 0) {;
        
        try {
          const newStudy = await projectService.createStudyForProject(projectId, {
            name: `${project.name} Study`,
            description: `Study for project ${project.name}`
          });
          actualStudyId = newStudy.study_id;
        } catch (error) {
          console.error('Failed to create study:', error);
          throw new Error(`Failed to create study for project. Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      } else {
        actualStudyId = studies[0].study_id;
      }
  
      onProgress?.(15, 'Calculating checksums...');

      const filesArray = Array.from(data.files);
      const tsvFile = filesArray.find(f => f.name.toLowerCase().endsWith('.tsv'));
      const fastaFiles = filesArray.filter(f => {
        const name = f.name.toLowerCase();
        return name.endsWith('.fasta') || name.endsWith('.fa');
      });

      if (!tsvFile) {
        throw new Error('TSV file is required');
      }

      if (fastaFiles.length === 0) {
        throw new Error('At least one FASTA file is required');
      }

      const fastaFilesWithMd5: Array<AnalysisFile> = [];
      for (const file of fastaFiles) {
        const hash = await this.calculateMD5(file);
        fastaFilesWithMd5.push({
          fileName: file.name,
          fileType: this.determineFileType(file.name),
          fileSize: file.size,
          fileAccess: 'open',
          dataType: 'Sequencing Reads',
          fileMd5sum: hash,
        });
      }

      onProgress?.(40, 'Creating submission...');

      const pathogenData = await this.getPathogenData(project.info?.pathogenId);
const pathogenName = pathogenData?.name;
const schemaInfo = this.getSchemaForPathogenName(pathogenName, data.malariaSchemaType);

const metadataObject = {
  studyId: actualStudyId,
  submissionName: data.name,
  analysisType: {
    name: schemaInfo.name,
    version: schemaInfo.version
  },
  files: fastaFilesWithMd5
};

const formData = new FormData();
formData.append('submissionName', data.name);
formData.append('studyId', actualStudyId);
formData.append('metadata', JSON.stringify(metadataObject));
formData.append('file', tsvFile);

      const submissionResponse = await folioApi.createSubmission(projectId, formData);

      if (submissionResponse.status === 409) {
        throw new Error(`This file has already been uploaded to this project. Duplicate files are not allowed.`);
      }

      if (!submissionResponse.ok) {
        const errorText = await submissionResponse.text();
        console.error('Submission failed with error text:', errorText);
        
        try {
          const errorJson = JSON.parse(errorText);
          
          if (errorJson.errorId === 'schema.violation' && errorJson.message) {
            const fieldErrors = this.parseSONGValidationErrors(errorJson);
            
            if (fieldErrors.length > 0) {
              throw new ValidationError(
                errorJson.message,
                errorJson.errorId,
                errorJson.httpStatusCode,
                fieldErrors
              );
            }
          }
        } catch (error) {
          if (error instanceof ValidationError) {
            throw error;
          }
        }
        
        throw new Error(`Submission failed: ${submissionResponse.status} - ${errorText}`);
      }

      const responseText = await submissionResponse.text();

      let submissionResult: any;
      try {
        submissionResult = JSON.parse(responseText);
      } catch (error) {
        console.error('Failed to parse submission response:', error);
        throw new Error('Invalid response from server');
      }

      const submissionId = submissionResult.submissionId || submissionResult.submission_id;
      const analysisId = submissionResult.analysisId;

      if (!submissionId) {
        console.error('Response missing submission ID:', submissionResult);
        throw new Error('No submission ID received from server');
      }

      onProgress?.(50, 'Retrieving file information...');

      let submissionDetails: any = null;
      const maxRetries = 12;
      const retryDelay = 2000;

      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        
        const detailsResponse = await folioApi.getSubmission(projectId, submissionId);
        
        if (detailsResponse.ok) {
          submissionDetails = await detailsResponse.json();
          
          const filesArray = submissionDetails?.analysis?.files || submissionDetails?.files || [];
          
          if (filesArray.length > 0) {
            
            const allHaveObjectIds = filesArray.every((f: any) => 
              f.objectId || f.object_id
            );
            
            if (allHaveObjectIds) {
              submissionDetails.files = filesArray.map((f: any) => ({
                ...f,
                objectId: f.objectId || f.object_id,
                fileName: f.fileName || f.file_name,
                fileId: f.fileId || f.file_id
              }));
              break;
            } else {
            }
          } else {
          }
        } else {
          const errorText = await detailsResponse.text();
          console.error(`Attempt ${attempt}: FAILED - Could not fetch submission:`, detailsResponse.status, errorText);
        }
        
        if (attempt < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, retryDelay));
        }
      }
      
      if (!submissionDetails?.files?.length) {
        console.error('Final submission details:', submissionDetails);
        throw new Error(`Could not retrieve file information after ${maxRetries} attempts. The submission was created but files cannot be uploaded.`);
      }

      const filesWithoutObjectIds = submissionDetails.files.filter((file: any) => 
        !file.objectId && !file.object_id
      );

      if (filesWithoutObjectIds.length > 0) {
        console.error('Files without objectIds:', filesWithoutObjectIds);
        throw new Error(`Files are missing objectIds needed for upload: ${filesWithoutObjectIds.map((f: any) => f.fileName || f.file_name).join(', ')}`);
      }

      onProgress?.(60, 'Uploading FASTA files...');

      for (let i = 0; i < fastaFiles.length; i++) {
        const file = fastaFiles[i];
        const fileInfo = submissionDetails.files.find((f: any) => f.fileName === file.name);
        
        if (!fileInfo?.objectId) {
          throw new Error(`No objectId found for file ${file.name}`);
        }
        
        const progress = 60 + (i / fastaFiles.length) * 35;
        onProgress?.(progress, `Uploading ${file.name}...`);
        
        const fileMd5 = fastaFilesWithMd5.find(f => f.fileName === file.name)?.fileMd5sum;
        if (!fileMd5) {
          throw new Error(`MD5 not found for file ${file.name}`);
        }

        const initResponse = await folioApi.initSubmissionUpload(projectId, submissionId, {
          object_id: fileInfo.objectId,
          overwrite: true,
          fileSize: file.size,
          md5: fileMd5
        });
        
        if (!initResponse.ok) {
          const errorText = await initResponse.text();
          throw new Error(`Failed to initialize upload for ${file.name}: ${initResponse.status} - ${errorText}`);
        }
        
        const initData = await initResponse.json();
        const uploadUrl = initData.parts?.[0]?.url || initData.uploadUrl || initData.upload_url || initData.url;
        const uploadId = initData.uploadId || initData.upload_id || initData.id;
        
        if (!uploadUrl || !uploadId) {
          console.error('Full init response:', JSON.stringify(initData, null, 2));
          throw new Error(`Missing uploadUrl or uploadId for ${file.name}`);
        }

        const uploadResponse = await fetch(uploadUrl, {
          method: 'PUT',
          body: file,
          headers: {
            'Content-Type': 'application/octet-stream'
          }
        });
        
        if (!uploadResponse.ok) {
          throw new Error(`Failed to upload ${file.name} to storage: ${uploadResponse.status}`);
        }
        
        const etag = uploadResponse.headers.get('ETag')?.replace(/"/g, '');
        if (!etag) {
          throw new Error(`No ETag received for ${file.name}`);
        }

        const finalizePartResponse = await folioApi.finalizeSubmissionPartUpload(
          projectId,
          submissionId,
          {
            object_id: fileInfo.objectId,
            upload_id: uploadId,
            etag: etag,
            part_number: 1,
            md5: fileMd5
          }
        );
        
        if (!finalizePartResponse.ok) {
          const errorText = await finalizePartResponse.text();
          console.error('Finalize part failed:', errorText);
          throw new Error(`Failed to finalize part for ${file.name}: ${finalizePartResponse.status} - ${errorText}`);
        }
        
        const finalizeResponse = await folioApi.finalizeSubmissionUpload(
          projectId,
          submissionId,
          {
            object_id: fileInfo.objectId,
            upload_id: uploadId,
            parts: [{ part_number: 1, etag: etag }]
          }
        );
        
        if (!finalizeResponse.ok) {
          const errorText = await finalizeResponse.text();
          throw new Error(`Failed to finalize upload for ${file.name}: ${finalizeResponse.status} - ${errorText}`);
        }

      }

      onProgress?.(100, 'Upload complete!');

      return { 
        analysisId: analysisId,
        submissionId: submissionId,
        studyId: actualStudyId
      };

    } catch (error) {
      console.error('Submission error:', error);
      throw error;
    }
  }
}

export const analysisService = new AnalysisService();
