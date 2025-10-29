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

  private async parseTSVFile(file: File): Promise<Record<string, any>[]> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const text = event.target?.result as string;
          const lines = text.trim().split('\n');
          
          if (lines.length < 2) {
            reject(new Error('TSV file must have at least a header row and one data row'));
            return;
          }
          
          const headers = lines[0].split('\t').map(h => h.trim());
          
          const records = [];
          for (let i = 1; i < lines.length; i++) {
            const values = lines[i].split('\t');
            const record: Record<string, any> = {};
            
            headers.forEach((header, index) => {
              const value = values[index]?.trim();
              if (value && !isNaN(Number(value)) && header.toLowerCase().includes('age')) {
                record[header] = Number(value);
              } else {
                record[header] = value || '';
              }
            });
            
            records.push(record);
          }
          
          resolve(records);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error('Failed to read TSV file'));
      reader.readAsText(file);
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
  }){
    const { onProgress } = data;
    onProgress?.(5, 'Finding or creating study...');
    
    const projectId = data.studyId;
    const { projectService } = await import('@/services/projectService');
    
    const project = await projectService.getProject(projectId);
    
    const studies = await projectService.listStudiesForProject(projectId);
    
    let actualStudyId: string;
    if (studies.length > 0) {
      actualStudyId = studies[0].id;
    } else {
      const newStudy = await projectService.createStudyForProject(projectId, {
        name: `Study for ${data.name}`,
        description: `Study description for analysis: ${data.name}`
      });
      actualStudyId = newStudy.id;
    }
    
    data.studyId = projectId;

    onProgress?.(15, 'Calculating checksums...');

    const filesPayload: AnalysisFile[] = [];
    let metadataRecords: Record<string, any>[] = [];

    for (let i = 0; i < data.files.length; i++) {
      const file = data.files[i];
      const hash = await this.calculateMD5(file);
      
      if (file.name.toLowerCase().endsWith('.tsv')) {
        try {
          metadataRecords = await this.parseTSVFile(file);
        } catch (error) {
          console.error('Failed to parse TSV:', error);
          throw new Error(`Failed to parse TSV file: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }
      
      filesPayload.push({
        fileName: file.name,
        fileType: this.determineFileType(file.name),
        fileSize: file.size,
        fileAccess: 'open',
        dataType: 'Sequencing Reads',
        fileMd5sum: hash,
      });
    }

    if (filesPayload.some(f => f.fileType === 'TSV') && metadataRecords.length === 0) {
      throw new Error('TSV file was uploaded but contained no data rows');
    }

    onProgress?.(40, 'Submitting metadata...');

    const pathogenData = await this.getPathogenData(project.info?.pathogenId);
    const pathogenName = pathogenData?.name;
    
    const schemaInfo = this.getSchemaForPathogenName(pathogenName, data.malariaSchemaType);

    const analysisPayload: any = {
      studyId: data.studyId,
      analysisType: {
        name: schemaInfo.name,
        version: schemaInfo.version
      },
      samples: [],
      files: filesPayload,
      experiment: { libraryStrategy: 'WGS', pairedEnd: false, aligned: false },
      info: { 
        submittedBy: data.name || 'web-upload', 
        technology: data.technology, 
        genomicFormat: data.genomicFormat,
        pathogenId: project.info?.pathogenId,
        expectedOrganism: pathogenData?.scientific_name
      },
    };

    if (metadataRecords.length > 0) {
      analysisPayload.samples = metadataRecords.map((tsvData, index) => {
        const sample: any = {
          submitterSampleId: tsvData.isolate_id || tsvData.specimen_collector_sample_id || `sample_${index + 1}`,
          sampleType: 'DNA'
        };
    
        Object.keys(tsvData).forEach(field => {
          if (tsvData[field] !== undefined && tsvData[field] !== '') {
            sample[field] = tsvData[field];
          }
        });
        
        return sample;
      });
      
      const excludedFields = ['analysisType', 'studyId', 'files', 'experiment', 'info', 'samples'];
      const firstRecord = metadataRecords[0];
      Object.keys(firstRecord).forEach(field => {
        if (!excludedFields.includes(field) && firstRecord[field] !== undefined && firstRecord[field] !== '') {
          analysisPayload[field] = firstRecord[field];
        }
      });
    } else {
      console.warn('No metadata records found! samples array will be empty');
    }

    const submissionResponse = await folioApi.submitAnalysis(projectId, data.studyId, analysisPayload);
    if (submissionResponse.status === 409) {
      throw new Error(`This file has already been uploaded to this project. Duplicate files are not allowed.`);
    }
    
    if (!submissionResponse.ok) {
      const errorText = await submissionResponse.text();
      
      try {
        const errorJson = JSON.parse(errorText);
        if (errorJson.errorId === 'schema.violation') {
          const fieldErrors = this.parseSONGValidationErrors(errorJson);
        
          const errorSummary = fieldErrors.length > 0 
            ? `Validation failed for ${fieldErrors.length} field${fieldErrors.length > 1 ? 's' : ''}`
            : 'Schema validation failed';
          
          throw new ValidationError(
            errorSummary,
            errorJson.errorId,
            errorJson.httpStatusCode,
            fieldErrors
          );
        }
        
        if (errorJson.message) {
          throw new Error(errorJson.message);
        }
      } catch (error) {
        if (error instanceof ValidationError) {
          throw error;
        }
      }
      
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
        projectId,
        actualStudyId,
        submissionResult.analysisId,
        formData
      );
      
      if (!uploadResponse.ok) {
        const errorText = await uploadResponse.text();
        throw new Error(`File upload failed for ${file.name}: ${uploadResponse.status} - ${errorText}`);
      }
    }

    onProgress?.(100, 'Upload complete!');

    return { 
      analysisId: submissionResult.analysisId, 
      studyId: data.studyId
    };
  }
}

export const analysisService = new AnalysisService();
