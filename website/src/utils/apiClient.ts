import axios from 'axios';
import { authService } from '@/services/authService';
import { serviceUrls } from '@/constants/serviceUrls';

export const API_ENDPOINTS = {
  get SONG() { return serviceUrls.song; },
  get SCORE() { return serviceUrls.score; },
  get FOLIO() { return serviceUrls.folio; },
  get KEYCLOAK() { return serviceUrls.keycloak; },
  ARRANGER: 'https://apaarranger.sanbi.ac.za/graphql'
};

export interface FolioSearchPayload {
  query: Record<string, unknown>;
  from?: number;
  size?: number;
  sort?: Array<Record<string, unknown>>;
  aggs?: Record<string, unknown>;
  _source?: string[] | Record<string, unknown>;
  track_total_hits?: boolean | number;
  [key: string]: unknown;
}

export const apiClient = axios.create({
  baseURL: API_ENDPOINTS.SONG,
  timeout: 30000,
});

type RequestPolicy = {
  timeout: number;
  maxRetries: number;
  retryDelay: number;
};

const DEFAULT_REQUEST_POLICY: RequestPolicy = {
  timeout: 15000,
  maxRetries: 1,
  retryDelay: 2000,
};

const REQUEST_POLICY_RULES: Array<{
  matches: (url: string, options: RequestInit) => boolean;
  policy: RequestPolicy;
}> = [
  {
    matches: (url, options) => options.method === 'POST' && url.includes('/upload/finalise'),
    policy: { timeout: 60000, maxRetries: 3, retryDelay: 5000 },
  },
  {
    matches: (url, options) => options.method === 'POST' && url.includes('/upload/finalise-part'),
    policy: { timeout: 30000, maxRetries: 3, retryDelay: 3000 },
  },
  {
    matches: (url, options) =>
      (url.includes('/publish') || url.includes('/unpublish')) && options.method === 'POST',
    policy: { timeout: 45000, maxRetries: 2, retryDelay: 3000 },
  },
  {
    matches: (url) => url.includes('/organisations/') && url.includes('/members'),
    policy: { timeout: 45000, maxRetries: 1, retryDelay: 2000 },
  },
  {
    matches: (url, options) =>
      options.method === 'POST' && url.includes('/upload2') && options.body instanceof FormData,
    policy: { timeout: Number.POSITIVE_INFINITY, maxRetries: 1, retryDelay: 0 },
  },
  {
    matches: (url, options) =>
      url.includes('/projects/') && url.includes('/users') && (!options.method || options.method === 'GET'),
    policy: { timeout: 60000, maxRetries: 1, retryDelay: 0 },
  },
  {
    matches: (url, options) =>
      options.method === 'POST' && url.includes('/projects/') && !url.match(/\/projects\/[^/]+\//),
    policy: { timeout: 30000, maxRetries: 1, retryDelay: 2000 },
  },
  {
    matches: (url, options) =>
      (url.includes('/projects/') && url.includes('/users') && options.method === 'POST') ||
      (url.includes('/organisations/') && url.includes('/members') && options.method === 'POST'),
    policy: { timeout: 60000, maxRetries: 2, retryDelay: 3000 },
  },
];

const resolveRequestPolicy = (url: string, options: RequestInit): RequestPolicy =>
  REQUEST_POLICY_RULES.find((rule) => rule.matches(url, options))?.policy ?? DEFAULT_REQUEST_POLICY;

const getErrorMessage = (error: unknown): string => {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return 'Unknown error';
};

export const makeAuthenticatedRequest = async (url: string, options: RequestInit = {}) => {
  let token = authService.getToken();
  
  if (!token) {
    const sessionRecovered = await authService.handleExpiredSession();
    if (sessionRecovered) {
      token = authService.getToken();
    }
    
    if (!token) {
      await new Promise(resolve => setTimeout(resolve, 100));
      token = authService.getToken();
    }
    
    if (!token) {
      const sessionRecovered2 = await authService.handleExpiredSession();
      if (sessionRecovered2) {
        token = authService.getToken();
      }
    }
    
    if (!token) {
      throw new Error('No authentication token available');
    }
  }
  
  const isFreshLogin = localStorage.getItem('agari_fresh_login') === 'true';
  const isProjectRequest = url.includes('/projects') || url.includes('/info/whoami');
  
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const now = Math.floor(Date.now() / 1000);
    const expiresAt = payload.exp;
    
    if (now >= expiresAt - 30) {
      token = await authService.refreshAccessToken();
    }
  } catch (tokenCheckError) {
    try {
      token = await authService.refreshAccessToken();
    } catch (refreshError) {
      throw new Error('Authentication session expired. Please login again.');
    }
  }
  
  const existingHeaders = (options.headers as Record<string, string>) || {};
  
  const hasExplicitContentType = Object.keys(existingHeaders).some(
    (key) => key.toLowerCase() === 'content-type'
  );
  
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    ...existingHeaders,
  };
  
  if (!hasExplicitContentType && !(options.body instanceof FormData) && !(options.body instanceof URLSearchParams)) {
    headers['Content-Type'] = 'application/json';
  }

  const { timeout, maxRetries, retryDelay } = resolveRequestPolicy(url, options);
  
  const fetchWithTimeout = (url: string, options: RequestInit, timeoutMs = timeout) => {
    if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
      return fetch(url, options);
    }

    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const timeoutPromise = new Promise<Response>((_, reject) => {
      timeoutId = setTimeout(() => reject(new Error('Request timeout')), timeoutMs);
    });

    return Promise.race([
      fetch(url, options).finally(() => {
        if (timeoutId !== undefined) {
          clearTimeout(timeoutId);
        }
      }),
      timeoutPromise
    ]);
  };

  const fetchWithRetry = async (url: string, options: RequestInit, timeoutMs = timeout, maxRetriesCount = maxRetries, retryDelayMs = retryDelay) => {
    let lastError: Error | null = null;

    // The fresh-login project race this floor exists for (an empty project
    // list right after sign-in) only affects READS. Flooring a failed write
    // to 5 attempts delays its error toast by ~20s of backoff — failure-
    // injection tests (and real users) need the write to fail fast; writes
    // keep the per-endpoint policy from REQUEST_POLICY_RULES.
    const isReadRequest = !options.method || options.method === 'GET';
    const freshLoginProjectRead = isFreshLogin && isProjectRequest && isReadRequest;
    const adjustedMaxRetries = freshLoginProjectRead ? Math.max(maxRetriesCount, 5) : maxRetriesCount;
    const adjustedRetryDelay = freshLoginProjectRead ? Math.max(retryDelayMs, 2000) : retryDelayMs;

    for (let attempt = 1; attempt <= adjustedMaxRetries; attempt++) {
      try {
        if (adjustedMaxRetries > 1) {
          if (attempt > 1 && isProjectRequest) {
            console.debug(`Retrying request (attempt ${attempt}/${adjustedMaxRetries}):`, url);
          }
        }
        const response = await fetchWithTimeout(url, options, timeoutMs);

        if (response.ok && isProjectRequest && response.status === 200) {
          const responseText = await response.text();
          
          if (responseText && responseText.trim() !== '') {
            const data = JSON.parse(responseText);
            
            if (url.includes('/projects') && Array.isArray(data) && data.length === 0 && isFreshLogin && attempt < adjustedMaxRetries) {
              throw new Error('Empty project list detected - potential race condition');
            }
            
            return new Response(responseText, {
              status: response.status,
              statusText: response.statusText,
              headers: response.headers
            });
          }
        }

        if (response.status >= 500) {
          throw new Error(`Server error: ${response.status} ${response.statusText}`);
        }
        
        return response;
      } catch (error) {
        lastError = error as Error;
        
        if (error instanceof Error) {
          if (error.message.includes('401') || 
              error.message.includes('403') || 
              error.message.includes('400') || 
              error.message.includes('404')) {
            if (!(error.message.includes('401') && isFreshLogin && isProjectRequest)) {
              throw error;
            }
          }
        } else {
          const errorMessage = typeof error === 'string' ? error : 'Network error occurred';
          throw new Error(errorMessage);
        }

        if (attempt < adjustedMaxRetries) {
          const delay = adjustedRetryDelay * attempt;
          const jitter = (isFreshLogin && isProjectRequest) ? Math.random() * 1000 : 0;
          await new Promise(resolve => setTimeout(resolve, delay + jitter));
        }
      }
    }

    throw lastError || new Error(`Max retries exceeded for ${url}`);
  };
  
  try {
    const response = await fetchWithRetry(url, { ...options, headers }, timeout, maxRetries, retryDelay);
    return response;
  } catch (error) {
    throw error;
  }
};

export const songApi = {
  getStudies: () => 
    makeAuthenticatedRequest(`${API_ENDPOINTS.SONG}/studies/all`),
  
  getStudy: (id: string) => 
    makeAuthenticatedRequest(`${API_ENDPOINTS.SONG}/studies/${id}/`),
  
  createStudy: (data: any) => 
    makeAuthenticatedRequest(`${API_ENDPOINTS.SONG}/studies/${data.studyId}/`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  updateStudy: (id: string, data: any) => 
    makeAuthenticatedRequest(`${API_ENDPOINTS.SONG}/studies/${id}/`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  
  getAnalyses: (studyId: string, queryParams?: string) => 
    makeAuthenticatedRequest(`${API_ENDPOINTS.SONG}/studies/${studyId}/analysis${queryParams ? `?${queryParams}` : ''}`),
  
  getAnalysis: (studyId: string, analysisId: string) => 
    makeAuthenticatedRequest(`${API_ENDPOINTS.SONG}/studies/${studyId}/analysis/${analysisId}`),
  
  publishAnalysis: (studyId: string, analysisId: string) => 
    makeAuthenticatedRequest(`${API_ENDPOINTS.SONG}/studies/${studyId}/analysis/publish/${analysisId}`, {
      method: 'PUT',
    }),
  
  unpublishAnalysis: (studyId: string, analysisId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.SONG}/studies/${studyId}/analysis/unpublish/${analysisId}`, {
      method: 'POST',
    }),
};

export const scoreApi = {
  initUpload: async (objectId: string, fileSize: number, md5: string) => {
    const token = authService.getToken();
    if (!token) throw new Error('No authentication token available');
    
    const body = `fileSize=${fileSize}&md5=${md5}&overwrite=true`;
    
    try {
      const response = await fetch(`${API_ENDPOINTS.SCORE}/upload/${objectId}/uploads`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body,
      });
      
      if (!response.ok) {
        const responseText = await response.text();
        throw new Error(`Score API request failed: ${response.status} ${response.statusText} - ${responseText}`);
      }
      
      return response;
    } catch (error) {
      throw error;
    }
  },
  
  finalizePartUpload: (objectId: string, uploadId: string, etag: string | null, md5: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.SCORE}/upload/${objectId}/parts?partNumber=1&etag=${etag}&md5=${md5}&uploadId=${uploadId}`, {
      method: 'POST',
    }),
  
  finalizeUpload: (objectId: string, uploadId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.SCORE}/upload/${objectId}?uploadId=${uploadId}`, { 
      method: 'POST' 
    }),
  
  downloadFile: (objectId: string) => 
    makeAuthenticatedRequest(`${API_ENDPOINTS.SCORE}/download/${objectId}`),
  
  testAuth: () => 
    makeAuthenticatedRequest(`${API_ENDPOINTS.SCORE}/`),
  
  testDownload: async () => {
    try {
      const response = await makeAuthenticatedRequest(`${API_ENDPOINTS.SCORE}/download/test-object-id`);
      return { success: response.status !== 403, status: response.status };
    } catch (error) {
      const errMsg = getErrorMessage(error);
      return { 
        success: false, 
        error: errMsg, 
        isCORS: errMsg.includes('CORS') || errMsg.includes('Failed to fetch') 
      };
    }
  },
};

export const folioApi = {
  assignUserRole: (data: { user_id: string; realmRoles?: string[]; attributes?: Record<string, string[]> }) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/users/`, {
      method: 'PUT',
      body: JSON.stringify({
        user_id: data.user_id,
        realmRoles: data.realmRoles,
        attributes: data.attributes
      }),
    }),

  createUser: (data: {
    email: string;
    redirect_uri: string;
    send_email: boolean;
  }) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/users/`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),


  checkUserExists: async (email: string) => {
    try {
      const response = await makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/info/userid`, {
        method: 'POST',
        body: JSON.stringify({
          email: email
        }),
      });

      if (response.ok) {
        const data = await response.json();
        return { exists: true, user_id: data.user_id };
      } else {
        const errorData = await response.json().catch(() => null);
        if (errorData?.error && errorData.error.includes('not found')) {
          return { exists: false, user_id: null };
        }
        throw new Error('Failed to check user existence');
      }
    } catch (error) {
      console.error('Error checking user existence:', error);
      return { exists: false, user_id: null };
    }
  },

  getUserInfo: () =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/info/whoami`, {
      method: 'GET',
    }),

  getUser: (userId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/users/${userId}`, {
      method: 'GET',
    }),

  updateUser: (userId: string, data: any) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  disableUser: (userId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/users/${userId}`, {
      method: 'DELETE',
    }),

  enableUser: (userId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/users/${userId}`, {
      method: 'POST',
    }),

  hardDeleteUser: (userId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/users/${userId}/hard-delete`, {
      method: 'DELETE',
    }),

  updateUserProfile: async (userId: string, data: { 
    name?: string; 
    surname?: string; 
    title?: string;
    bio?: string;
    email?: string;
    accepted_terms?: boolean;
    accepted_governance?: boolean;
  }) => {
    const response = await makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to update user profile: ${errorText}`);
    }
    return response.json();
  },

  updateUserEmail: async (userId: string, data: { email: string }) => {
    let redirectUri: string;
    
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      redirectUri = 'http://localhost:3000';
    } else if (window.location.hostname.includes('agari-staging.openup.org.za')) {
      redirectUri = 'https://agari-staging.openup.org.za';
    } else if (window.location.hostname.includes('agari.openup.org.za')) {
      redirectUri = 'https://agari.openup.org.za';
    } else {
      redirectUri = window.location.origin;
    }
    
    const response = await makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/users/email`, {
      method: 'PUT',
      body: JSON.stringify({
        user_id: userId,
        new_email: data.email,
        redirect_uri: redirectUri,
      }),
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to update user email: ${errorText}`);
    }
    return response.json();
  },

  acceptTerms: async (userId: string) => {
    const response = await makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify({ accepted_terms: true }),
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to accept terms: ${errorText}`);
    }
    return response.json();
  },

  listAllUsers: () =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/users/`),

  createProject: (data: any) => 
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  listProjects: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    organisation_id?: string;
    pathogen_id?: string;
  }) => {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.search) queryParams.append('search', params.search);
    if (params?.organisation_id) queryParams.append('organisation_id', params.organisation_id);
    if (params?.pathogen_id) queryParams.append('pathogen_id', params.pathogen_id);
    
    const queryString = queryParams.toString();
    return makeAuthenticatedRequest(
      `${API_ENDPOINTS.FOLIO}/projects/${queryString ? `?${queryString}` : ''}`
    );
  },
  
  search: (payload: FolioSearchPayload) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/search/`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  
  getProject: (projectId: string) => 
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}`),
  
  updateProject: (projectId: string, data: any) => 
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  
  deleteProject: (projectId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}`, {
      method: 'DELETE',
    }),
  
  restoreProject: (projectId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/restore/`, {
      method: 'POST',
    }),

  addUserToProject: (projectId: string, data: { user_id: string; role: string; redirect_uri?: string; send_email?: boolean }) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/users`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  listProjectUsers: (projectId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/users`),

  removeUserFromProject: (projectId: string, userId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/users/${userId}`, {
      method: 'DELETE',
    }),

  getProjectUser: (projectId: string, userId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/users/${userId}`, {
      method: 'GET',
    }),

  acceptProjectInvite: async (token: string) => {
    const response = await fetch(`${API_ENDPOINTS.FOLIO}/invites/project/${token}/accept`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Failed to accept invite' }));
      throw new Error(error.message || `Failed to accept project invite: ${response.status}`);
    }

    return response.json();
  },

  acceptOrganisationInvite: async (token: string) => {
    const response = await fetch(`${API_ENDPOINTS.FOLIO}/invites/organisation/${token}/accept`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Failed to accept invite' }));
      throw new Error(error.message || `Failed to accept organisation invite: ${response.status}`);
    }

    return response.json();
  },

  confirmEmailChange: async (token: string) => {
    const response = await fetch(`${API_ENDPOINTS.FOLIO}/invites/email/${token}/confirm`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Failed to confirm email change' }));
      throw new Error(error.message || `Failed to confirm email change: ${response.status}`);
    }

    return response.json();
  },

  createSubmission: (projectId: string, formData: FormData) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/submissions`, {
      method: 'POST',
      body: formData,
    }),

  listSubmissions: (projectId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/submissions`),

  getSubmission: (projectId: string, submissionId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/submissions/${submissionId}`),

  initSubmissionUpload: (projectId: string, submissionId: string, data: {
    object_id: string;
    overwrite: boolean;
    fileSize: number;
    md5: string;
  }) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/submissions/${submissionId}/upload/init`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  finalizeSubmissionPartUpload: (projectId: string, submissionId: string, data: {
    object_id: string;
    upload_id: string;
    etag: string;
    part_number: number;
    md5: string;
  }) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/submissions/${submissionId}/upload/finalise-part`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  finalizeSubmissionUpload: (projectId: string, submissionId: string, data: {
    object_id: string;
    upload_id: string;
    parts: Array<{ part_number: number; etag: string }>;
  }) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/submissions/${submissionId}/upload/finalise`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  createSubmission2: (projectId: string, data: { submission_name: string }) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/submissions2`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  listSubmissions2: (projectId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/submissions2`),

  getSubmission2: (projectId: string, submissionId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/submissions2/${submissionId}`),

  updateSubmission2: (projectId: string, submissionId: string, data: { submission_name: string }) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/submissions2/${submissionId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteSubmission2: (projectId: string, submissionId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/submissions2/${submissionId}`, {
      method: 'DELETE',
    }),

  uploadFileToSubmission2: (projectId: string, submissionId: string, formData: FormData) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/submissions/${submissionId}/upload2`, {
      method: 'POST',
      body: formData,
    }),

  deleteSubmission2File: (projectId: string, submissionId: string, fileId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/submissions/${submissionId}/files2/${fileId}`, {
      method: 'DELETE',
    }),

  validateSubmission2: (projectId: string, submissionId: string, data: { split_on_fasta_headers: boolean }) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/submissions/${submissionId}/validate2`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),


  getSubmissionValidation2: (projectId: string, submissionId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/submissions/${submissionId}/validate2`, {
      method: 'GET',
    }),

  getSubmissionIsolates2: (projectId: string, submissionId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/submissions/${submissionId}/isolates`),

  getIsolateSequence2: (projectId: string, submissionId: string, isolateId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/submissions/${submissionId}/isolates/${isolateId}/sequence`),

  finalizeSubmission2: (projectId: string, submissionId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/submissions/${submissionId}/finalise`, {
      method: 'POST',
    }),

  publishSubmission2: (projectId: string, submissionId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/submissions/${submissionId}/publish2`, {
      method: 'POST',
    }),

  unpublishSubmission2: (projectId: string, submissionId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/submissions/${submissionId}/unpublish2`, {
      method: 'POST',
    }),

  overwriteSubmission: (projectId: string, submissionId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/submissions/${submissionId}/overwrite`, {
      method: 'POST',
    }),

  listPathogens: async () => {
    const response = await makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/pathogens/`);
    const data = await response.json();
    return data;
  },

  downloadIsolates: (isolateIds: string[]) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/download/isolates`, {
      method: 'POST',
      body: JSON.stringify({ isolates: isolateIds }),
    }),

  getPathogen: async (pathogenId: string) => {
    const response = await makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/pathogens/${pathogenId}`);
    return response.json();
  },

  createPathogen: async (data: { name: string; scientific_name?: string; description?: string }) => {
    const response = await makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/pathogens/`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return response.json();
  },

  getActivityLog: (resourceId: string, params?: { page?: number; limit?: number }) => {
    const queryParams = new URLSearchParams();
    
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    
    const queryString = queryParams.toString();
    const fullUrl = `${API_ENDPOINTS.FOLIO}/activity-log/${resourceId}${queryString ? `?${queryString}` : ''}`;
    
    return makeAuthenticatedRequest(fullUrl, {
      method: 'GET',
    });
  },


  // Legacy study endpoints removed - use submissions2 system instead

  listOrganisations: () =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/organisations/`, {
      method: 'GET',
    }),

  createOrganisation: (data: {
    name: string;
    abbreviation?: string;
    about?: string;
    country?: string;
    city?: string;
    address?: string;
    url?: string;
    contact_email?: string;
  }) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/organisations/`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getOrganisation: (orgId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/organisations/${orgId}`, {
      method: 'GET',
    }),

  updateOrganisation: (orgId: string, data: {
    name?: string;
    abbreviation?: string;
    about?: string;
    country?: string;
    city?: string;
    address?: string;
    url?: string;
    contact_email?: string;
  }) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/organisations/${orgId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteOrganisation: (orgId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/organisations/${orgId}`, {
      method: 'DELETE',
    }),

  listOrganisationMembers: (orgId: string) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/organisations/${orgId}/members`, {
      method: 'GET',
    }),

  addMemberToOrganisation: (orgId: string, data: {
    user_id?: string;
    email?: string;
    role: string;
    redirect_uri?: string;
    send_email?: boolean;
    force_role?: boolean;
  }) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/organisations/${orgId}/members`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  removeMemberFromOrganisation: (orgId: string, data: { user_id: string }) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/organisations/members`, {
      method: 'DELETE',
      body: JSON.stringify(data),
    }),

  updateOrganisationUserRole: (orgId: string, data: {
    user_id: string;
    role: string;
    redirect_uri?: string;
    force_role?: boolean;
  }) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/organisations/${orgId}/members`, {
      method: 'POST',
      body: JSON.stringify({
        user_id: data.user_id,
        role: data.role,
        redirect_uri: data.redirect_uri || 'http://127.0.0.1',
        force_role: data.force_role !== undefined ? data.force_role : true,
      }),
    }),

  changeOrganisationOwner: (orgId: string, data: {
    current_owner_id: string;
    new_owner_id: string;
    redirect_uri?: string;
  }) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/organisations/${orgId}/owner`, {
      method: 'POST',
      body: JSON.stringify({
        current_owner_id: data.current_owner_id,
        new_owner_id: data.new_owner_id,
        redirect_uri: data.redirect_uri || window.location.origin,
      }),
    }),

  updateProjectUserRole: (projectId: string, data: {
    user_id: string;
    role: string;
    redirect_uri?: string;
    force_role?: boolean;
  }) =>
    makeAuthenticatedRequest(`${API_ENDPOINTS.FOLIO}/projects/${projectId}/users`, {
      method: 'POST',
      body: JSON.stringify({
        user_id: data.user_id,
        role: data.role,
        redirect_uri: data.redirect_uri || 'http://127.0.0.1',
        force_role: data.force_role !== undefined ? data.force_role : true,
      }),
    }),
};

export const arrangerApi = {
  query: async (operation: string, query: string, variables: Record<string, any> | null = null) => {
    const token = authService.getToken();
    const API_KEY = 'CylrqKEFiaRLW';
    
    const response = await fetch(`${API_ENDPOINTS.ARRANGER}/${operation}`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'x-api-key': API_KEY,
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify({ query, variables: variables || {} }),
    });
    
    if (!response.ok) {
      throw new Error(`GraphQL request failed: ${response.statusText}`);
    }
    
    const payload = await response.json();
    
    if (payload.errors) {
      throw new Error(JSON.stringify(payload.errors, null, 2));
    }
    
    return payload.data;
  },
};
