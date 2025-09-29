import { songApi, scoreApi } from '@/utils/apiClient';
import { md5 } from 'js-md5';

export interface AnalysisFile {
  fileName: string;
  fileType: string;
  fileSize: number;
  fileAccess: string;
  dataType: string;
  fileMd5sum: string;
}

interface SongSubmissionResponse {
  analysisId: string;
  files: Array<{ objectId: string; fileName: string }>;
}

interface ScoreInitResponse {
  objectId: string;
  uploadId: string;
  parts: Array<{ url: string; partNumber: number }>;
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

  private async calculateMD5(file: File): Promise<string> {
    console.log(`[MD5] Calculating hash for: ${file.name}`);
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const buffer = event.target?.result as ArrayBuffer;
          const hash = md5(buffer);
          console.log(`[MD5] Hash calculated for ${file.name}: ${hash}`);
          resolve(hash);
        } catch (err) {
          console.error(`[MD5] Failed to calculate hash for ${file.name}:`, err);
          reject(err);
        }
      };
      reader.onerror = () => {
        console.error(`[MD5] File read failed for ${file.name}`);
        reject(new Error('File read failed'));
      };
      reader.readAsArrayBuffer(file);
    });
  }

  private async uploadToMinio(file: File, presignedUrl: string): Promise<string> {
    console.log(`[MinIO] Uploading ${file.name} to MinIO...`);
    const res = await fetch(presignedUrl, {
      method: 'PUT',
      body: file,
      headers: { 'Content-Type': 'text/plain' },
    });
    console.log(`[MinIO] Upload response status: ${res.status}`);
    if (!res.ok) throw new Error(`Upload failed with status ${res.status}`);
    const etag = res.headers.get('ETag');
    if (!etag) throw new Error('No ETag returned from MinIO');
    const cleanEtag = etag.replace(/"/g, '');
    console.log(`[MinIO] Upload successful. ETag: ${cleanEtag}`);
    return cleanEtag;
  }

  async uploadAnalysisWithFiles(data: {
    studyId: string;
    name: string;
    files: FileList;
    technology: string;
    genomicFormat: 'single' | 'multi';
    onProgress?: (progress: number, step: string) => void;
  }) {
    console.log('=== UPLOAD ANALYSIS START ===');
    console.log('[Upload] Study ID:', data.studyId);
    console.log('[Upload] Submission name:', data.name);
    console.log('[Upload] Technology:', data.technology);
    console.log('[Upload] Genomic format:', data.genomicFormat);
    console.log('[Upload] Number of files:', data.files.length);
    console.log('[Upload] Files:', Array.from(data.files).map(f => `${f.name} (${f.size} bytes)`));

    const { onProgress } = data;
    onProgress?.(10, 'Creating analysis submission...');

    // Step 1: Calculate MD5 hashes
    console.log('\n[Step 1] Calculating MD5 hashes...');
    const filesPayload: AnalysisFile[] = [];
    for (let i = 0; i < data.files.length; i++) {
      const file = data.files[i];
      console.log(`[Step 1] Processing file ${i + 1}/${data.files.length}: ${file.name}`);
      const hash = await this.calculateMD5(file);
      const filePayload = {
        fileName: file.name,
        fileType: this.determineFileType(file.name),
        fileSize: file.size,
        fileAccess: 'open',
        dataType: 'Sequencing Reads',
        fileMd5sum: hash,
      };
      filesPayload.push(filePayload);
      console.log(`[Step 1] File payload:`, filePayload);
    }

    // Step 2: Submit analysis to SONG
    console.log('\n[Step 2] Submitting analysis to SONG...');
    const analysisPayload = {
      studyId: data.studyId,
      analysisType: { name: 'sequencingRead', version: 1 },
      samples: [],
      files: filesPayload,
      experiment: { libraryStrategy: 'WGS', pairedEnd: false, aligned: false },
      info: { submittedBy: data.name || 'web-upload', technology: data.technology, genomicFormat: data.genomicFormat },
    };
    console.log('[Step 2] Analysis payload:', JSON.stringify(analysisPayload, null, 2));

    const submissionResponse = await songApi.submitAnalysis(data.studyId, analysisPayload);
    const submissionResult = await submissionResponse.json();
    console.log('[Step 2] Submission response:', submissionResult);
    
    if (!submissionResult || !submissionResult.analysisId) {
      console.error('[Step 2] ERROR: No analysis ID received');
      throw new Error('No analysis ID received from SONG API');
    }
    
    const analysisId = submissionResult.analysisId;
    console.log('[Step 2] Analysis ID:', analysisId);

    // Step 3: Get analysis details
    console.log('\n[Step 3] Retrieving file object IDs...');
    onProgress?.(15, 'Retrieving file object IDs...');
    const analysisResponse = await songApi.getAnalysis(data.studyId, analysisId);
    const submission: SongSubmissionResponse = await analysisResponse.json();
    console.log('[Step 3] Analysis details:', JSON.stringify(submission, null, 2));
    
    if (!submission.files || !Array.isArray(submission.files)) {
      console.error('[Step 3] ERROR: Invalid files response:', submission.files);
      throw new Error(`Invalid analysis response: files is ${typeof submission.files}. Response: ${JSON.stringify(submission, null, 2)}`);
    }
    
    if (submission.files.length !== data.files.length) {
      console.error('[Step 3] ERROR: File count mismatch. Expected:', data.files.length, 'Got:', submission.files.length);
      throw new Error(`File count mismatch: expected ${data.files.length}, got ${submission.files.length}`);
    }
    
    console.log('[Step 3] File object IDs:', submission.files.map(f => `${f.fileName} -> ${f.objectId}`));

    // Step 4: Upload files
    console.log('\n[Step 4] Starting file upload...');
    onProgress?.(20, 'Starting file upload...');

    for (let i = 0; i < data.files.length; i++) {
      const file = data.files[i];
      const fileObj = submission.files[i];
      console.log(`\n[Step 4.${i + 1}] Uploading file ${i + 1}/${data.files.length}: ${file.name}`);
      console.log(`[Step 4.${i + 1}] Object ID: ${fileObj.objectId}`);
      
      if (!fileObj || !fileObj.objectId) {
        console.error(`[Step 4.${i + 1}] ERROR: Invalid file object:`, fileObj);
        throw new Error(`Invalid file object at index ${i}: ${JSON.stringify(fileObj)}`);
      }

      try {
        // 4.1: Initialize Score upload
        console.log(`[Step 4.${i + 1}.1] Initializing Score upload...`);
        const initResp = await scoreApi.initUpload(
          fileObj.objectId,
          filesPayload[i].fileSize,
          filesPayload[i].fileMd5sum
        );
        const initData: ScoreInitResponse = await initResp.json();
        console.log(`[Step 4.${i + 1}.1] Init response:`, initData);
        
        const presignedUrl = initData.parts?.[0]?.url;
        if (!presignedUrl) {
          console.error(`[Step 4.${i + 1}.1] ERROR: No presigned URL in response`);
          throw new Error('No presigned URL returned from Score');
        }
        console.log(`[Step 4.${i + 1}.1] Presigned URL obtained (length: ${presignedUrl.length})`);

        // 4.2: Upload file to MinIO
        console.log(`[Step 4.${i + 1}.2] Uploading to MinIO...`);
        const etag = await this.uploadToMinio(file, presignedUrl);

        // 4.3: Finalize part
        console.log(`[Step 4.${i + 1}.3] Finalizing part upload...`);
        await scoreApi.finalizePartUpload(fileObj.objectId, initData.uploadId, etag, filesPayload[i].fileMd5sum);
        console.log(`[Step 4.${i + 1}.3] Part finalized`);

        // 4.4: Finalize full upload
        console.log(`[Step 4.${i + 1}.4] Finalizing full upload...`);
        await scoreApi.finalizeUpload(fileObj.objectId, initData.uploadId);
        console.log(`[Step 4.${i + 1}.4] Upload finalized successfully`);

        onProgress?.(20 + ((i + 1) / data.files.length) * 60, `Uploaded file ${file.name}`);
      } catch (error) {
        console.error(`[Step 4.${i + 1}] ERROR during file upload:`, error);
        const errorMessage = error instanceof Error ? error.message : String(error);
        
        if (errorMessage.includes('CORS_ERROR')) {
          throw new Error(`Upload failed due to CORS restrictions. The Score API does not allow direct browser uploads. 

Technical details: ${errorMessage}`);
        }
        
        throw error;
      }
    }

    // Step 5: Publish analysis
    console.log('\n[Step 5] Publishing analysis...');
    onProgress?.(90, 'Publishing analysis...');
    await songApi.publishAnalysis(data.studyId, analysisId);
    console.log('[Step 5] Analysis published successfully');
    
    onProgress?.(100, 'Complete!');
    console.log('=== UPLOAD ANALYSIS COMPLETE ===\n');

    return { analysisId, status: 'published' };
  }
}

export const analysisService = new AnalysisService();