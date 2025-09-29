import * as React from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { ProjectSubmissionsPanel, type SubmissionRow } from '@/components/custom/project/ProjectSubmissionsPanel'
import { ViewSubmissionDataDialog } from '@/components/custom/project/submissions/ViewSubmissionDataDialog'
import { DownloadDetailsDialog } from '@/components/custom/project/submissions/DownloadDetailsDialog'
import { PublishedDetailsDialog } from '@/components/custom/project/submissions/PublishedDetailsDialog'
import { studyService } from '@/services/studyService'
import { analysisService } from '@/services/analysisService'

export interface ProjectSubmissionsScreenProps {
  projectId: string
}

export function ProjectSubmissionsScreen({ projectId }: ProjectSubmissionsScreenProps) {
  const qc = useQueryClient()
  const navigate = useNavigate()
  
  // State for dialogs
  const [viewOpen, setViewOpen] = React.useState(false)
  const [downloadOpen, setDownloadOpen] = React.useState(false)
  const [publishedOpen, setPublishedOpen] = React.useState(false)
  const [selected, setSelected] = React.useState<string | null>(null)
  
  // Data for dialogs
  const [viewLoading, setViewLoading] = React.useState(false)
  const [viewData, setViewData] = React.useState<any | null>(null)
  const [downloadLoading, setDownloadLoading] = React.useState(false)
  const [downloadData, setDownloadData] = React.useState<any | null>(null)
  const [publishedLoading, setPublishedLoading] = React.useState(false)
  const [publishedData, setPublishedData] = React.useState<any | null>(null)

  // Fetch submissions
  const submissionsQuery = useQuery({
    queryKey: ['study', projectId, 'analyses'],
    queryFn: async (): Promise<SubmissionRow[]> => {
      try {
        const analyses = await studyService.getStudyAnalyses(projectId)
        
        return analyses.map((analysis: any) => ({
          id: analysis.analysisId || analysis.id || 'unknown',
          name: analysis.info?.submissionName || analysis.analysisType?.name || 'Untitled Submission',
          technology: analysis.info?.technology || 'Unknown',
          createdAt: analysis.createdAt || new Date().toISOString(),
          modifiedBy: analysis.info?.submittedBy || 'Unknown',
          status: analysis.analysisState?.toLowerCase() || 'processing',
          fileCount: analysis.files?.length || 0,
          totalFiles: analysis.files?.length || 0
        })) as SubmissionRow[]
      } catch (error) {
        console.error('Failed to fetch analyses:', error)
        return []
      }
    },
    retry: 1
  })

  const uploadMutation = useMutation({
    mutationFn: async (payload: { 
      name: string; 
      notes?: string; 
      technology: string; 
      files?: FileList | null;
      genomicFormat?: 'single' | 'multi';
    }) => {
      if (!payload.files || payload.files.length === 0) {
        throw new Error('No files selected for upload')
      }
      return await analysisService.uploadAnalysisWithFiles({
        studyId: projectId,
        name: payload.name,
        files: payload.files,
        technology: payload.technology,
        genomicFormat: payload.genomicFormat || 'single',
        onProgress: (progress, step) => {
          console.log(`Upload progress: ${progress}% - ${step}`)
        }
      })
    },
    onSuccess: (result) => {
      console.log('Analysis upload completed:', result)
      qc.invalidateQueries({ queryKey: ['study', projectId, 'analyses'] })
    },
    onError: (error) => {
      console.error('Analysis upload failed:', error)
    }
  })
  
  const refreshSubmissions = React.useCallback(() => {
    qc.invalidateQueries({ queryKey: ['study', projectId, 'analyses'] })
  }, [qc, projectId])

  // Handler to add new submission to the cache immediately
  const handleAddSubmission = React.useCallback((newSubmission: SubmissionRow) => {
    qc.setQueryData(['study', projectId, 'analyses'], (oldData: SubmissionRow[] | undefined) => {
      const currentData = oldData || []
      // Add the new submission at the beginning of the list
      return [newSubmission, ...currentData]
    })
  }, [qc, projectId])
  
  // Handlers
  const handleUpload = (payload: { 
    name: string; 
    notes?: string; 
    technology: string; 
    files?: FileList | null;
    genomicFormat?: 'single' | 'multi';
    analysisId?: string;
  }) => {
    // The upload is handled by the ProjectSubmissionsPanel now
    // This is just for backward compatibility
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
      const analysis = await studyService.getAnalysis(projectId, sid)
      setViewData(analysis)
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
      // Use real SONG API to get download details
      const downloadDetails = await studyService.getAnalysisFiles(projectId, sid)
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
      // Use real SONG API to get published file details
      const publishedDetails = await studyService.getPublishedAnalysis(projectId, sid)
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
        loading={submissionsQuery.isLoading || uploadMutation.isPending}
        onUpload={handleUpload}
        onViewData={(sid) => fetchViewData(sid)}
        onDownloadDetails={(sid) => fetchDownloadDetails(sid)}
        onPublishedDetails={(sid) => fetchPublishedDetails(sid)}
        onViewSubmission={handleViewSubmission}
        onRefresh={refreshSubmissions}
        onAddSubmission={handleAddSubmission}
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
