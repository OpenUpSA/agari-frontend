import * as React from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { ProjectSubmissionsPanel, type SubmissionRow } from '@/components/custom/project/ProjectSubmissionsPanel'
import { projectService } from '@/services/projectService'
import { useUser } from '@/components/providers/UserProvider'
import { policyInfo, type SharingPolicy } from '@/components/custom/project/SharingPolicySelector'
import { platformApi } from '@/utils/apiClient'
import { ProjectSubmissionsScreenSkeleton } from './ProjectSubmissionsScreenSkeleton'

export interface ProjectSubmissionsScreenProps {
  projectId: string
}

export function ProjectSubmissionsScreen({ projectId }: ProjectSubmissionsScreenProps) {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const { currentUser } = useUser()
  
  const projectQuery = useQuery({
    queryKey: ['project', projectId, 'details'],
    queryFn: async () => {
      try {
        const project = await projectService.getProject(projectId)
        return project
      } catch (error) {
        return null
      }
    },
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  })

  const currentPolicy = React.useMemo(() => {
    const projectData = projectQuery.data

    if (!projectData) {
      const defaultPolicy = policyInfo['public']
      return {
        icon: defaultPolicy.icon,
        title: defaultPolicy.title,
        description: defaultPolicy.description
      }
    }

    const policyType = (projectData.privacy || 'public') as SharingPolicy
    
    const policy = policyInfo[policyType] || policyInfo['public']
    
    return {
      icon: policy.icon,
      title: policy.title,
      description: policy.description
    }
  }, [projectQuery.data])

  const submissionsQuery = useQuery({
    queryKey: ['project', projectId, 'submissions'],
    queryFn: async (): Promise<SubmissionRow[]> => {
      
      try {
        const response = await platformApi.listSubmissions2(projectId);
        
        if (!response.ok) {
          return [];
        }
        
        const data = await response.json();
        
        const submissions = Array.isArray(data) ? data : data.submissions || [];
        
        const fetchedSubmissions = await Promise.all(
          submissions.map(async (submission: any) => {
            const analysis = submission.analysis;
            
            let status: 'published' | 'draft' | 'processing' = 'draft';
            
            if (submission.status === 'published') {
              status = 'published';
            } else if (submission.status === 'validating') {
              status = 'processing';
            } else {
              status = 'draft';
            }
            
            let submissionUserName = 'Unknown';
            
            const userId = submission.user_id || submission.user?.id;
            
            if (userId) {
              try {
                // Most submissions share a handful of uploaders: fetch each
                // user once and reuse it across this list's frequent refetches.
                const userData = await qc.fetchQuery({
                  queryKey: ['user', userId],
                  queryFn: async () => {
                    const userResponse = await platformApi.getUser(userId);
                    return userResponse.ok ? userResponse.json() : null;
                  },
                  staleTime: 5 * 60 * 1000,
                });
                if (userData) {
                  
                  const firstName = userData.attributes?.name?.[0] || userData.firstName;
                  const lastName = userData.attributes?.surname?.[0] || userData.lastName;
                  
                  if (firstName && lastName) {
                    submissionUserName = `${firstName} ${lastName}`.trim();
                  } else if (firstName) {
                    submissionUserName = firstName;
                  } else if (userData.username) {
                    const emailName = userData.username.split('@')[0];
                    submissionUserName = emailName.charAt(0).toUpperCase() + emailName.slice(1);
                  } else {
                    submissionUserName = 'Unknown';
                  }
                }
              } catch (error) {
                console.warn('Could not fetch submission user:', error);
                if (submission.user) {
                  const user = submission.user;
                  const firstName = user.attributes?.name?.[0] || user.firstName;
                  const lastName = user.attributes?.surname?.[0] || user.lastName;
                  
                  if (firstName && lastName) {
                    submissionUserName = `${firstName} ${lastName}`.trim();
                  } else if (firstName) {
                    submissionUserName = firstName;
                  }
                }
              }
            } else if (submission.user) {
              const user = submission.user;
              const firstName = user.attributes?.name?.[0] || user.firstName;
              const lastName = user.attributes?.surname?.[0] || user.lastName;
              
              if (firstName && lastName) {
                submissionUserName = `${firstName} ${lastName}`.trim();
              } else if (firstName) {
                submissionUserName = firstName;
              }
            }

            return {
              id: submission.id,
              analysisId: submission.analysis_id || analysis?.analysisId,
              name: submission.submission_name || 'Untitled Submission',
              technology: 'Unknown',
              createdAt: submission.created_at || new Date().toISOString(),
              modifiedBy: submissionUserName,
              status: status,
              fileCount: submission.total_isolates || 0,
              totalFiles: submission.total_isolates || 0,
              error: submission.error || (submission.errors ? JSON.stringify(submission.errors) : undefined),
            }
          })
        )
        
        return fetchedSubmissions;
        
      } catch (error) {
        return []
      }
    },
    staleTime: 0,
    gcTime: 0,
    retry: 2,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true
  })
  
  const refreshSubmissions = React.useCallback(() => {
    qc.invalidateQueries({ queryKey: ['project', projectId, 'submissions'] })
  }, [qc, projectId])

  const handleAddSubmission = React.useCallback((newSubmission: SubmissionRow) => {
    qc.setQueryData(['project', projectId, 'submissions'], (oldData: SubmissionRow[] | undefined) => {
      const currentData = oldData || []
      const existingIndex = currentData.findIndex(s => s.id === newSubmission.id)
      if (existingIndex >= 0) {
        const updatedData = [...currentData]
        updatedData[existingIndex] = newSubmission
        return updatedData
      } else {
        return [newSubmission, ...currentData]
      }
    })

    const persistentSubmissions = JSON.parse(sessionStorage.getItem(`persistent_${projectId}`) || '{}')
    persistentSubmissions[newSubmission.id] = newSubmission
    sessionStorage.setItem(`persistent_${projectId}`, JSON.stringify(persistentSubmissions))
  }, [qc, projectId])
  
  const handleUpload = (payload: { 
    name?: string
    notes?: string
    technology?: string
    files?: FileList | null
    genomicFormat?: 'single' | 'multi'
    analysisId?: string
    studyId?: string
    error?: string
  }) => {
    
    if (payload.analysisId && !payload.error) {
      const persistentSubmission: SubmissionRow = {
        id: payload.analysisId,
        name: payload.name || 'Untitled Submission',
        technology: payload.technology || 'Unknown',
        createdAt: new Date().toISOString(),
        modifiedBy: currentUser?.name || 'Unknown',
        status: 'draft',
        fileCount: payload.files?.length || 0,
        totalFiles: payload.files?.length || 0,
      }
      
      handleAddSubmission(persistentSubmission)
      
      navigate({
        to: '/projects/$id/submission/$submissionId',
        params: { id: projectId, submissionId: payload.analysisId! },
        search: payload.studyId ? { studyId: payload.studyId } : undefined
      })
    } else if (payload.error) {
    }
  }
  
  const handleViewSubmission = (submissionId: string) => {
    const submission = submissionsQuery.data?.find(s => s.id === submissionId);
    const analysisId = submission?.analysisId || submissionId;
    
    navigate({ 
      to: '/projects/$id/submission/$submissionId',
      params: { 
        id: projectId,
        submissionId: analysisId
      }
    })
  }
  
  const rows = (submissionsQuery.data ?? []) as SubmissionRow[]
  const pathogenId = projectQuery.data?.info?.pathogenId
  
  const isInitialLoading = projectQuery.isLoading || submissionsQuery.isInitialLoading || 
    (submissionsQuery.isLoading && !submissionsQuery.data)
  
  if (isInitialLoading) {
    return <ProjectSubmissionsScreenSkeleton />
  }
  
  return (
    <div className="py-1">
      
      <ProjectSubmissionsPanel
        projectId={projectId}
        projectOrgId={projectQuery.data?.organization}
        pathogenId={pathogenId}
        rows={rows}
        loading={submissionsQuery.isFetching && !!submissionsQuery.data}
        policy={currentPolicy}
        onUpload={handleUpload}
        onViewSubmission={handleViewSubmission}
        onRefresh={refreshSubmissions}
      />
    </div>
  )
}
