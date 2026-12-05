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

export const getSchemaForPathogenName = (pathogenName?: string, malariaSchemaType?: 'human' | 'vector'): { name: string; version: number } => {
  if (!pathogenName) {
    return { name: 'cholera_schema', version: 1 }
  }
  
  const normalizedName = pathogenName.toLowerCase().trim()
  
  if (normalizedName.includes('mpox') || normalizedName.includes('monkeypox')) {
    return { name: 'mpox_schema', version: 1 }
  }
  
  if (normalizedName.includes('cholera') || normalizedName.includes('vibrio cholerae')) {
    return { name: 'cholera_schema', version: 1 }
  }
  
  if (normalizedName.includes('klebsiella')) {
    return { name: 'klebsiella_schema', version: 1 }
  }

  if (normalizedName.includes('covid') || normalizedName.includes('sars-cov-2')) {
    return { name: 'sars_cov_schema', version: 1 }
  }

  if (normalizedName.includes('malaria') || normalizedName.includes('plasmodium')) {
    if (!malariaSchemaType) {
      throw new Error('malariaSchemaType is required for malaria. Please pass "human" or "vector".')
    }
    return { name: `malaria_${malariaSchemaType}_schema`, version: 1 }
  }

  return { name: 'cholera_schema', version: 1 }
}

export interface UploadedFile {
  id: string;
  filename: string;
  file_size: number;
  file_type: string;
  created_at?: string;
  object_id?: string;
  md5_hash?: string;
  submission_id?: string;
  is_split?: boolean;
  isolate_id?: string | null;
  parent_file_id?: string | null;
  file_id?: string;
  file_name?: string;
  name?: string;
  size?: number;
  type?: string;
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
      return undefined
    }
  }

  async listAnalyses(studyId: string) {
    try {
      const response = await songApi.getAnalyses(studyId, 'analysisStates=PUBLISHED,UNPUBLISHED');
      
      if (response.ok) {
        const data = await response.json();
        return Array.isArray(data) ? data : data.analyses || [];
      }
      
      return [];
    } catch (error) {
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
    
    return null;
  }

  async publishAnalysis(studyId: string, analysisId: string) {
    const response = await folioApi.publishSubmission2(studyId, analysisId);
    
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
    const response = await folioApi.unpublishSubmission2(studyId, analysisId);
    
    if (!response.ok) {
      let errorMessage = `Failed to unpublish analysis: ${response.status} ${response.statusText}`;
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

  async deleteSubmissionFile(projectId: string, submissionId: string, fileId: string): Promise<void> {
    try {
      const response = await folioApi.deleteSubmission2File(projectId, submissionId, fileId);
      
      if (!response.ok) {
        if (response.status === 404) {
          console.log(`File ${fileId} not found - already deleted or doesn't exist`);
          return;
        }
        
        const errorText = await response.text();
        throw new Error(`Failed to delete file: ${response.status} - ${errorText}`);
      }
    } catch (error) {
      if (error instanceof Error) {
        if (error.message.includes('404') || error.message.includes('Not Found')) {
          console.log(`File ${fileId} not found during deletion - treating as already deleted`);
          return;
        }
        throw new Error(`Delete file failed: ${error.message}`);
      }
      throw new Error('Delete file failed: Unknown error');
    }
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
      
      onProgress?.(20, 'Creating submission...');

      const submissionResponse = await folioApi.createSubmission2(projectId, {
        submission_name: data.name
      });

      if (!submissionResponse.ok) {
        const errorText = await submissionResponse.text();
        throw new Error(`Failed to create submission: ${submissionResponse.status} - ${errorText}`);
      }

      const submissionResult = await submissionResponse.json();
      
      const submissionId = submissionResult.submission?.id || submissionResult.id || submissionResult.submission_id || submissionResult.submissionId;

      if (!submissionId) {
        throw new Error('No submission ID received from server');
      }

      onProgress?.(30, 'Uploading files...');

      const filesArray = Array.from(data.files);
      const totalFiles = filesArray.length;

      try {
        for (let i = 0; i < filesArray.length; i++) {
          const file = filesArray[i];
          const progress = 30 + ((i / totalFiles) * 60);
          onProgress?.(progress, `Uploading ${file.name}...`);

          const formData = new FormData();
          formData.append('file', file);

          let uploadResponse: Response;
          try {
            uploadResponse = await folioApi.uploadFileToSubmission2(
              projectId,
              submissionId,
              formData
            );
          } catch (networkError) {
            throw new UploadFailure('network', `Upload of ${file.name} was interrupted`, networkError);
          }

          if (!uploadResponse.ok) {
            const errorText = await uploadResponse.text();
            throw new UploadFailure(
              uploadResponse.status === 403 ? 'forbidden' : 'server',
              `Failed to upload ${file.name}: ${uploadResponse.status} - ${errorText}`
            );
          }
        }
      } catch (uploadError) {
        // Roll back: a draft whose files never all arrived must not be left
        // behind looking like a real submission (UAT FAIL-06). Best effort —
        // if the connection is down this fails too and the empty draft stays.
        try {
          await folioApi.deleteSubmission2(projectId, submissionId);
        } catch (rollbackError) {
          console.warn('Could not remove the incomplete submission:', rollbackError);
        }
        throw uploadError;
      }

      onProgress?.(100, 'Upload complete!');

      return { 
        analysisId: submissionId,
        submissionId: submissionId,
        studyId: projectId
      };

    } catch (error) {
      throw error;
    }
  }
}

export const analysisService = new AnalysisService();

/** Why creating a submission failed part-way through its uploads. */
export class UploadFailure extends Error {
  constructor(
    public readonly kind: 'network' | 'forbidden' | 'server',
    message: string,
    public readonly cause?: unknown
  ) {
    super(message);
    this.name = 'UploadFailure';
  }
}

/** Toast copy for a failed submission upload (UAT FAIL-06). */
export function describeUploadFailure(error: unknown): { title: string; description: string } {
  if (error instanceof UploadFailure && error.kind === 'forbidden') {
    return {
      title: 'Permission denied',
      description: 'You no longer have permission to upload to this project. Nothing was saved.',
    };
  }
  if (
    (error instanceof UploadFailure && error.kind === 'network') ||
    (error instanceof TypeError && /fetch|network/i.test(error.message))
  ) {
    return {
      title: 'Upload interrupted',
      description:
        'The connection was lost before your files finished uploading. Nothing was saved. Select Create Submission to retry.',
    };
  }
  return {
    title: 'Upload Failed',
    description: 'There was an error with your submission. Please try again later.',
  };
}
