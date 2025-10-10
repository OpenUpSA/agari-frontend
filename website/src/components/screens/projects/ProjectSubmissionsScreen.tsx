import * as React from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { ProjectSubmissionsPanel, type SubmissionRow } from '@/components/custom/project/ProjectSubmissionsPanel'
import { ViewSubmissionDataDialog } from '@/components/custom/project/submissions/ViewSubmissionDataDialog'
import { DownloadDetailsDialog } from '@/components/custom/project/submissions/DownloadDetailsDialog'
import { PublishedDetailsDialog } from '@/components/custom/project/submissions/PublishedDetailsDialog'
import { projectService } from '@/services/projectService'
import { useUser } from '@/components/providers/UserProvider'

export interface ProjectSubmissionsScreenProps {
  projectId: string
}

export function ProjectSubmissionsScreen({ projectId }: ProjectSubmissionsScreenProps) {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const { currentUser } = useUser()
  
  const [viewOpen, setViewOpen] = React.useState(false)
  const [downloadOpen, setDownloadOpen] = React.useState(false)
  const [publishedOpen, setPublishedOpen] = React.useState(false)
  const [selected, setSelected] = React.useState<string | null>(null)
  
  const [viewLoading, setViewLoading] = React.useState(false)
  const [viewData, setViewData] = React.useState<any | null>(null)
  const [downloadLoading, setDownloadLoading] = React.useState(false)
  const [downloadData, setDownloadData] = React.useState<any | null>(null)
  const [publishedLoading, setPublishedLoading] = React.useState(false)
  const [publishedData, setPublishedData] = React.useState<any | null>(null)

  const submissionsQuery = useQuery({
    queryKey: ['project', projectId, 'analyses'],
    queryFn: async (): Promise<SubmissionRow[]> => {
      try {
        const currentData = qc.getQueryData(['project', projectId, 'analyses']) as SubmissionRow[] || []
        
        const studies = await projectService.listStudiesForProject(projectId)

        const allAnalyses: any[] = []
        for (const study of studies) {
          try {
            const analyses = await projectService.getStudyAnalyses(study.study_id)
            if (analyses && analyses.length > 0) {
              allAnalyses.push(...analyses.map((a: any) => ({
                ...a,
                _studyId: study.study_id
              })))
            }
          } catch (error: any) {
            if (error?.response?.status === 404) {
            } else {
              console.warn('[Submissions] Error fetching analyses for study', study.study_id, ':', error)
            }
          }
        }
        
        const fetchedSubmissions = allAnalyses.map((analysis: any) => {
          const status = analysis.analysisState === 'PUBLISHED' ? 'published' : 'draft'
          return {
            id: analysis.analysisId,
            name: analysis.info?.submittedBy || analysis.analysisType?.name || 'Untitled Submission',
            technology: analysis.info?.technology || 'Unknown',
            createdAt: analysis.createdAt || new Date().toISOString(),
            modifiedBy: currentUser?.name || 'Unknown',
            status: status as 'published' | 'processing' | 'draft',
            fileCount: analysis.files?.length || 0,
            totalFiles: analysis.files?.length || 0,
          }
        }) as SubmissionRow[]
        
        const persistentSubmissions = JSON.parse(sessionStorage.getItem(`persistent_${projectId}`) || '{}')
        const persistentSubmissionsList = Object.values(persistentSubmissions) as SubmissionRow[]
        
        const optimisticSubmissions = currentData.filter(current => 
          !fetchedSubmissions.some(fetched => fetched.id === current.id)
        )
        
  
        const allSources = [...persistentSubmissionsList, ...optimisticSubmissions, ...fetchedSubmissions]
        const uniqueSubmissions = allSources.reduce((acc, current) => {
          const existingIndex = acc.findIndex(item => item.id === current.id)
          if (existingIndex >= 0) {
            if (fetchedSubmissions.some(f => f.id === current.id)) {
              acc[existingIndex] = current
            }
          } else {
            acc.push(current)
          }
          return acc
        }, [] as SubmissionRow[])
        
        return uniqueSubmissions
      } catch (error) {
        console.error('[Submissions] Failed to fetch analyses:', error)
        const currentData = qc.getQueryData(['project', projectId, 'analyses']) as SubmissionRow[] || []
        return currentData
      }
    },
    staleTime: 30000,
    retry: 2,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true
  })
  
  const refreshSubmissions = React.useCallback(() => {
    qc.invalidateQueries({ queryKey: ['project', projectId, 'analyses'] })
  }, [qc, projectId])

  const handleAddSubmission = React.useCallback((newSubmission: SubmissionRow) => {
    qc.setQueryData(['project', projectId, 'analyses'], (oldData: SubmissionRow[] | undefined) => {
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
    name: string
    notes?: string
    technology: string
    files?: FileList | null
    genomicFormat?: 'single' | 'multi'
    analysisId?: string
    studyId?: string
    error?: string
  }) => {
    
    if (payload.analysisId && !payload.error) {
      const persistentSubmission: SubmissionRow = {
        id: payload.analysisId,
        name: payload.name,
        technology: payload.technology,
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
      console.error('Upload error:', payload.error)
    }
  }
  
  const handleViewSubmission = (submissionId: string) => {
    navigate({ 
      to: '/projects/$id/submission/$submissionId',
      params: { 
        id: projectId,
        submissionId 
      }
    })
  }
  
  const fetchViewData = async (sid: string) => {
    setSelected(sid)
    setViewLoading(true)
    setViewOpen(true)
    try {
      const studies = await projectService.listStudiesForProject(projectId)
      let analysisData = null
      
      for (const study of studies) {
        try {
          const analyses = await projectService.getStudyAnalyses(study.study_id)
          analysisData = analyses.find((a: any) => a.analysisId === sid)
          if (analysisData) break
        } catch (error) {
          continue
        }
      }
      
      setViewData(analysisData)
    } catch (error) {
      console.error('Failed to fetch analysis data:', error)
      setViewData(null)
    } finally {
      setViewLoading(false)
    }
  }

  const fetchDownloadDetails = async (sid: string) => {
    setSelected(sid)
    setDownloadLoading(true)
    setDownloadOpen(true)
    try {
      const studies = await projectService.listStudiesForProject(projectId)
      let downloadDetails = null
      
      for (const study of studies) {
        try {
          const analyses = await projectService.getStudyAnalyses(study.study_id)
          downloadDetails = analyses.find((a: any) => a.analysisId === sid)
          if (downloadDetails) break
        } catch (error) {
          continue
        }
      }
      
      setDownloadData(downloadDetails)
    } catch (error) {
      console.error('Failed to fetch download details:', error)
      setDownloadData(null)
    } finally {
      setDownloadLoading(false)
    }
  }
  
  const fetchPublishedDetails = async (sid: string) => {
    setSelected(sid)
    setPublishedLoading(true)
    setPublishedOpen(true)
    try {
      const studies = await projectService.listStudiesForProject(projectId)
      let publishedDetails = null
      
      for (const study of studies) {
        try {
          const analyses = await projectService.getStudyAnalyses(study.study_id)
          publishedDetails = analyses.find((a: any) => a.analysisId === sid)
          if (publishedDetails) break
        } catch (error) {
          continue
        }
      }
      
      setPublishedData(publishedDetails)
    } catch (error) {
      console.error('Failed to fetch published details:', error)
      setPublishedData(null)
    } finally {
      setPublishedLoading(false)
    }
  }
  
  const rows = (submissionsQuery.data ?? []) as SubmissionRow[]
  
  return (
    <div className="py-1">
      
      <ProjectSubmissionsPanel
        projectId={projectId}
        rows={rows}
        loading={false}
        onUpload={handleUpload}
        onViewData={(sid) => fetchViewData(sid)}
        onDownloadDetails={(sid) => fetchDownloadDetails(sid)}
        onPublishedDetails={(sid) => fetchPublishedDetails(sid)}
        onViewSubmission={handleViewSubmission}
        onRefresh={refreshSubmissions}
      />
      
      <ViewSubmissionDataDialog
        open={viewOpen}
        onOpenChange={setViewOpen}
        projectId={projectId}
        submissionId={selected}
        loading={viewLoading}
        data={viewData}
        onRefresh={() => selected && fetchViewData(selected)}
      />
      
      <DownloadDetailsDialog
        open={downloadOpen}
        onOpenChange={setDownloadOpen}
        projectId={projectId}
        submissionId={selected}
        loading={downloadLoading}
        data={downloadData}
        onRefresh={() => selected && fetchDownloadDetails(selected)}
        onDownloadAll={() => {}}
      />
      
      <PublishedDetailsDialog
        open={publishedOpen}
        onOpenChange={setPublishedOpen}
        projectId={projectId}
        submissionId={selected}
        loading={publishedLoading}
        data={publishedData}
        onRefresh={() => selected && fetchPublishedDetails(selected)}
      />
    </div>
  )
}
