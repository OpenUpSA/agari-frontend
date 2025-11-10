import * as React from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { ChevronRight, FileText, Calendar, Upload, CheckCircle, FileClock, Trash2, Download, Rocket, Undo2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { NewUploadDialog } from './NewUploadDialog'
import { DeleteSubmissionDialog } from './DeleteSubmissionDialog'
import { projectService } from '@/services/projectService'
import { pathogenService } from '@/services/pathogenService'
import { folioApi } from '@/utils/apiClient'
import { useUser } from '@/components/providers/UserProvider'
import { usePermissions } from '@/hooks/usePermissions'
import { PathogenGrid as ProjectCasesPanel } from '@/components/custom/grid/presets/pathogen/PathogenGrid'
import type { PathogenRow } from '@/components/custom/grid/presets/pathogen/types'
import { useQueryClient, useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { PathogenType } from '@/components/custom/grid/pathogenColumns/types'

interface SubmissionDetailPageProps {
  projectId: string
  submissionId: string
}

interface LogEntry {
  id: string
  user: string
  userInitials: string
  action: string
  timestamp: string
  details: string
}

const EditTitleDialog: React.FC<{
  submission: any
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: () => void
}> = ({ submission, open, onOpenChange, onSave }) => {
  const [tempTitle, setTempTitle] = React.useState('')

  React.useEffect(() => {
    setTempTitle(submission?.title || '')
  }, [submission?.title])

  const handleSaveTitle = () => {
    if (!tempTitle.trim()) return
    onSave()
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Submission Title</DialogTitle>
          <DialogDescription>
            Enter a new title for this submission.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <label htmlFor="edit-title-input" className="block text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
            Title
          </label>
          <Input 
            id="edit-title-input" 
            value={tempTitle} 
            onChange={(e) => setTempTitle(e.target.value)} 
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSaveTitle} disabled={!tempTitle.trim()}>
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

const ActivityLog: React.FC<{ logEntries: LogEntry[] }> = ({ logEntries }) => (
  <div className="space-y-4">
    {logEntries.map((entry) => (
      <div key={entry.id} className="flex space-x-3">
        <div className="flex-shrink-0">
          <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center">
            <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
              {entry.userInitials}
            </span>
          </div>
        </div>
        <div className="flex-1 space-y-1">
          <div className="text-sm text-gray-900 dark:text-gray-100">
            <span className="font-semibold text-gray-900 dark:text-gray-50">{entry.user}</span>
            {' '}
            <span className="text-gray-700 dark:text-gray-300">{entry.action}</span>
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400">
            {entry.timestamp}
          </div>
        </div>
      </div>
    ))}
  </div>
)

function SubmissionDetailPage({ projectId, submissionId }: SubmissionDetailPageProps) {
  const navigate = useNavigate()
  const searchParams = useSearch({ from: '/projects/$id/submission/$submissionId' }) as any
  const { currentUser } = useUser()
  const queryClient = useQueryClient()
  const permissions = usePermissions()
  
  const [loading, setLoading] = React.useState(true)
  const [submission, setSubmission] = React.useState<any>(null)
  const [submissionData, setSubmissionData] = React.useState<any>(null)
  const [project, setProject] = React.useState<any>(null)
  const [studyData, setStudyData] = React.useState<any>(null)
  const [analyses, setAnalyses] = React.useState<any[]>([])
  const [submissionErrors, setSubmissionErrors] = React.useState<any[]>([])

  const pathogensQuery = useQuery({
    queryKey: ['pathogens'],
    queryFn: () => pathogenService.getPathogens(),
    staleTime: 10 * 60 * 1000,
  })

  const [isTitleDialogOpen, setIsTitleDialogOpen] = React.useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false)
  const [isDeleting, setIsDeleting] = React.useState(false)
  const [isPublishing, setIsPublishing] = React.useState(false)
  const [isUnpublishing, setIsUnpublishing] = React.useState(false)

  const caseRows = React.useMemo(() => {
    if (!analyses || analyses.length === 0) {
      return []
    }
    
    const filtered = analyses.filter(record => {
      const isValidated = record.validated
      return isValidated
    })
    
    const mapped = filtered.map((record, index) => {
      const finalRecord = {
        ...record,
        
        id: record.id || record.isolate_id || `generated_id_${index}`,
        study_id: record.study_id || studyData?.study_id || '',
      }
      
      return finalRecord
    })
    
    return mapped
  }, [analyses, studyData])

  const hasUploadedFastaFiles = React.useMemo(() => {
    if (!submission?.files) return false
    
    const hasFasta = submission.files.some((file: any) => {
      const isFastaType = file.fileType === 'FASTA' || file.fileName?.toLowerCase().includes('.fasta') || file.fileName?.toLowerCase().includes('.fa')
      return isFastaType && file.objectId
    })
    return hasFasta
  }, [submission?.files])

  const validSamples = caseRows
  
  const samplesMissingFasta = React.useMemo(() => {
    if (!hasUploadedFastaFiles || !analyses) return []
    return analyses.filter((record: any) => record.validated && !record.fileMd5sum)
  }, [hasUploadedFastaFiles, analyses])

  const displayableErrors: any[] = React.useMemo(() => {
    if (!submissionErrors || submissionErrors.length === 0) return []
    
    return submissionErrors.map((error, index) => ({
      sampleId: error.sample_id || error.isolate_id || error.row || `Error ${index + 1}`,
      errorDescription: error.message || error.error || error.description || JSON.stringify(error)
    }))
  }, [submissionErrors])

  const totalRecords = analyses.length

  const logEntries: LogEntry[] = React.useMemo(() => {
    if (!submission || !currentUser) return []
    
    const userName = currentUser.name || "System User"
    const userInitials = userName
      .split(' ')
      .map((n: string) => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2) || "SU"
    
    return [
      {
        id: "1",
        user: userName,
        userInitials: userInitials,
        action: `created this submission with ${totalRecords} records, ${validSamples.length} of which have genomic sequence data.`,
        timestamp: submission.uploadDate ? new Date(submission.uploadDate).toLocaleString() : '',
        details: ""
      }
    ]
  }, [submission, totalRecords, validSamples.length, currentUser])

  const isDraft = submission?.status === 'Draft'
  const isPublishable = validSamples.length > 0 && hasUploadedFastaFiles
  const canDelete = true

  const canPublishAnyDraft = permissions.canPublishAnyDraft(projectId, project?.organization)
  const canPublishOwnDraft = permissions.canPublishOwnDraft(projectId, project?.organization)

  // TODO: user id linked to submission so can filter for RBAC
  
  const canPublishThisSubmission = canPublishAnyDraft || canPublishOwnDraft

  const defaultTab = React.useMemo(() => {
    if (displayableErrors.length > 0) return 'errors'
    return 'valid'
  }, [displayableErrors.length])

  const gridPathogenType: PathogenType | null = React.useMemo(() => {
    if (!project?.info?.pathogenId || !pathogensQuery.data) {
      return null
    }
    return pathogenService.getPathogenTypeFromId(
      project.info.pathogenId, 
      pathogensQuery.data
    )
  }, [project?.info?.pathogenId, pathogensQuery.data])

  React.useEffect(() => {
    let retryCount = 0
    const maxRetries = 5
    const retryDelay = 2000

    const fetchSubmissionData = async (): Promise<boolean> => {
      try {
        const projectData = await projectService.getProject(projectId)
        setProject(projectData)
        
        let submissionData: any = null
        try {
          const submissionsResponse = await folioApi.listSubmissions(projectId)
          if (submissionsResponse.ok) {
            const submissionsData = await submissionsResponse.json()
            const submissions = Array.isArray(submissionsData) ? submissionsData : submissionsData.submissions || []
            
            submissionData = submissions.find((s: any) => 
              s.analysis_id === submissionId || 
              s.analysis?.analysisId === submissionId ||
              s.id === submissionId
            )
            
            if (submissionData) {
              setSubmissionData(submissionData)
              
              if (submissionData.errors) {
                const errors = Array.isArray(submissionData.errors) 
                  ? submissionData.errors 
                  : [submissionData.errors]
                setSubmissionErrors(errors)
              } else if (submissionData.error) {
                setSubmissionErrors([{ message: submissionData.error }])
              }
            }
          }
        } catch (error) {
          console.error('Failed to fetch submissions:', error)
        }
        
        const actualAnalysisId = submissionData?.analysis_id || submissionId;
        
        const specificStudyId = searchParams?.studyId
        
        let analysisData = null
        let studyInfo = null
        if (submissionData?.analysis) {
          analysisData = submissionData.analysis
          const studies = await projectService.listStudiesForProject(projectId)
          studyInfo = studies.find(s => s.study_id === submissionData.study_id)
        }
        
        if (!analysisData && specificStudyId) {
          try {
            const directAnalysisResponse = await projectService.getProjectAnalysis(specificStudyId, actualAnalysisId)
            if (directAnalysisResponse) {
              analysisData = directAnalysisResponse
              const studies = await projectService.listStudiesForProject(projectId)
              studyInfo = studies.find(s => s.study_id === specificStudyId)
            }
          } catch (error) {
            try {
              const studyAnalyses = await projectService.getStudyAnalyses(specificStudyId)
              const foundAnalysis = studyAnalyses.find((a: any) => 
                a.analysisId === actualAnalysisId || a.id === actualAnalysisId
              )
              
              if (foundAnalysis) {
                analysisData = foundAnalysis
                const studies = await projectService.listStudiesForProject(projectId)
                studyInfo = studies.find(s => s.study_id === specificStudyId)
              }
            } catch (listError) {
            }
          }
        }
        
        if (!analysisData) {
          const studies = await projectService.listStudiesForProject(projectId)

          for (const study of studies) {
            try {
              const directAnalysisResponse = await projectService.getProjectAnalysis(study.study_id, actualAnalysisId)
              if (directAnalysisResponse) {
                analysisData = directAnalysisResponse
                studyInfo = study
                break
              }
            } catch (error) {
              continue
            }
          }
        }
        
        if (!analysisData) {
          return false
        }
        
        const submissionName = submissionData?.submission_name || 
                              analysisData.info?.submittedBy || 
                              analysisData.analysisType?.name || 
                              'Untitled Submission'
        
        const enrichedSubmission = {
          ...analysisData,
          id: actualAnalysisId,
          databaseId: submissionData?.id,
          title: submissionName,
          status: analysisData.analysisState === 'PUBLISHED' ? 'Published' : 'Draft',
          uploadDate: analysisData.createdAt || new Date().toISOString(),
          studyId: studyInfo?.study_id,
          studyName: studyInfo?.name,
          files: analysisData.files || []
        }
        
        setSubmission(enrichedSubmission)
        setStudyData(studyInfo)
        
        const fastaFile = analysisData.files?.find((f: any) => f.fileType === 'FASTA')
        
        const pathogenType = (projectData.info?.pathogenId && pathogensQuery.data) 
          ? pathogenService.getPathogenTypeFromId(projectData.info.pathogenId, pathogensQuery.data) 
          : null
        const finalPathogenType = pathogenType || 'sarscov2'
        
        
        if (analysisData.samples && Array.isArray(analysisData.samples) && analysisData.samples.length > 0) {
          const records = analysisData.samples.map((sample: any, index: number) => {
            
            const finalIsolateId = sample.isolate_id || sample.submitterSampleId || sample.specimen_collector_sample_id || `isolate_${index + 1}`
            const finalStudyId = sample.studyId || sample.study_id || analysisData.studyId || analysisData.study_id || studyInfo?.study_id || ''
            
            const mappedRecord = {
              ...sample,
              
              id: finalIsolateId,
              pathogenType: finalPathogenType,
              isolate_id: finalIsolateId,
              study_id: finalStudyId,
              studyId: finalStudyId,
              fasta_file: fastaFile,
              validated: true,
              fileAccess: 'open',
              fileMd5sum: fastaFile?.fileMd5sum
            }
            return mappedRecord
          })
          
          setAnalyses(records)
        } else {
          
          const metadataRecord = {
            ...analysisData,
            isolate_id: analysisData.isolate_id,
            lineage_clade_name: analysisData.lineage_clade_name, 
            study_id: analysisData.studyId || analysisData.study_id || studyInfo?.study_id || '',
            specimen_collector_sample_id: analysisData.specimen_collector_sample_id,
            geo_loc_name_country: analysisData.geo_loc_name_country,
            biospecimen: analysisData.biospecimen,
            subject_sex: analysisData.subject_sex,
            host_disease: analysisData.host_disease,
            host_age: analysisData.host_age,
            sample_collection_date: analysisData.sample_collection_date,
            lineage_name: analysisData.lineage_name,
            fasta_file: fastaFile,
            validated: true,
            fileAccess: 'open',
            fileMd5sum: fastaFile?.fileMd5sum,
            id: analysisData.isolate_id,
            pathogenType: finalPathogenType,
          }
          
          setAnalyses([metadataRecord])
        }
        
        return true
        
      } catch (error) {
        return false
      }
    }

    const tryFetchWithRetry = async () => {
      setLoading(true)
      
      const success = await fetchSubmissionData()
      
      if (!success && retryCount < maxRetries) {
        retryCount++
        setTimeout(tryFetchWithRetry, retryDelay)
      } else {
        setLoading(false)
      }
    }

    tryFetchWithRetry()
  }, [projectId, submissionId, searchParams])

  if (loading) {
    return null
  }

  if (!submission || !project) {
    return <div className="container mx-auto p-8">Submission not found</div>
  }

  const handlePublish = async () => {
    const actualSubmissionId = submissionData?.id || submission?.databaseId;
    
    if (!actualSubmissionId) {
      return;
    }
    
    try {
      const response = await folioApi.publishSubmission(projectId, actualSubmissionId);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to publish: ${errorText}`);
      }
      
      setSubmission((prev: any) => ({
        ...prev,
        status: 'Published',
        analysisState: 'PUBLISHED'
      }))
      toast(
        <div className="flex items-start">
          <div className="flex-shrink-0 pt-0.5 text-green-600 dark:text-green-400">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <path d="m9 11 3 3L22 4"></path>
            </svg>
          </div>
          <div className="ml-3 flex-1">
            <p className="text-sm font-semibold">Published</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">{validSamples.length} of {totalRecords} isolates in '{submission.title}' have been published.</p>
          </div>
        </div>
      )
    
      queryClient.setQueryData(['project', projectId, 'submissions'], (oldData: any[]) => {
        if (!oldData) return oldData;
        
        const updatedData = oldData.map((submission: any) => {
          if (submission.id === actualSubmissionId) {
            return {
              ...submission,
              status: 'published',
              analysisState: 'PUBLISHED',
              analysis: {
                ...submission.analysis,
                analysisState: 'PUBLISHED'
              }
            };
          }
          return submission;
        });
        
        return updatedData;
      });

      await queryClient.invalidateQueries({ 
        queryKey: ['project', projectId, 'cases']
      })
      await queryClient.invalidateQueries({ 
        queryKey: ['project', projectId, 'submissions']
      })
      
      if (project?.info?.pathogenId) {
        await queryClient.invalidateQueries({
          queryKey: ['pathogen']
        })
      }
      
    } catch (error) {
      console.error('Publish error:', error)
      toast.error('Failed to publish', {
        description: error instanceof Error ? error.message : 'Unknown error occurred'
      })
    }
  }
  
  const handleUnpublish = async () => {
    const actualSubmissionId = submissionData?.id || submission?.databaseId;
    
    if (!actualSubmissionId) {
      return;
    }
    
    try {
      const response = await folioApi.unpublishSubmission(projectId, actualSubmissionId);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to unpublish: ${errorText}`);
      }
      
      setSubmission((prev: any) => ({
        ...prev,
        status: 'Draft',
        analysisState: 'UNPUBLISHED'
      }))
      
      toast(
        <div className="flex items-start">
          <div className="flex-shrink-0 pt-0.5 text-green-600 dark:text-green-400">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <path d="m9 11 3 3L22 4"></path>
            </svg>
          </div>
          <div className="ml-3 flex-1">
            <p className="text-sm font-semibold">Unpublished</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">Submission '{submission.title}' has been returned to draft status.</p>
          </div>
        </div>
      )
      
      queryClient.setQueryData(['project', projectId, 'submissions'], (oldData: any[]) => {
        if (!oldData) return oldData;
        
        const updatedData = oldData.map((submission: any) => {
          if (submission.id === actualSubmissionId) {
            return {
              ...submission,
              status: 'draft',
              analysisState: 'UNPUBLISHED',
              analysis: {
                ...submission.analysis,
                analysisState: 'UNPUBLISHED'
              }
            };
          }
          return submission;
        });
        
        return updatedData;
      });
      
      await queryClient.invalidateQueries({ 
        queryKey: ['project', projectId, 'cases']
      })
      await queryClient.invalidateQueries({ 
        queryKey: ['project', projectId, 'submissions']
      })
      
      if (project?.info?.pathogenId) {
        await queryClient.invalidateQueries({
          queryKey: ['pathogen']
        })
      }
    } catch (error) {
      console.error('Unpublish error:', error)
      toast.error('Failed to unpublish', {
        description: error instanceof Error ? error.message : 'Unknown error occurred'
      })
    }
  }

  const handleConfirmDelete = () => {
    setIsDeleting(true)
    
    setTimeout(() => {
      setIsDeleting(false)
      setIsDeleteDialogOpen(false)
    }, 2000)
  }

  const handleUploadSubmit = (payload: { 
    name?: string;
    files?: FileList | null; 
    analysisId?: string; 
    studyId?: string;
    error?: string;
  }) => {
    if (payload.error) {
      toast.error('Upload Failed', {
        description: payload.error,
      })
      return
    }
    
    setIsEditDialogOpen(false)
    handleDataUpdate()
  }

  const handleDataUpdate = () => {
    window.location.reload()
  }

  const handleDownloadErrors = () => {
    if (!displayableErrors || displayableErrors.length === 0) return

    const headers = ['Identifier', 'ErrorDescription']
    const csvContent = [
      headers.join(','),
      ...displayableErrors.map(err => {
        const sanitize = (val: string | undefined) => {
          if (!val) return ''
          const str = String(val).replace(/\n/g, '; ')
          if (str.includes(',')) {
            return `"${str.replace(/"/g, '""')}"`
          }
          return str
        }
        return [
          sanitize(err.sampleId),
          sanitize(err.errorDescription),
        ].join(',')
      })
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `submission_errors_${submission.id}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const getPublishButtonTooltip = () => {
    if (!canPublishThisSubmission) return "You don't have permission to publish this submission"
    if (!hasUploadedFastaFiles) return "FASTA files must be uploaded to storage before publishing"
    if (!validSamples.length) return "No valid samples to publish"
    return ""
  }

  return (
    <>
      <div className="space-y-6">
        {/* Breadcrumb */}
          <nav className="flex items-center space-x-2 text-sm text-gray-500">
            <button 
              onClick={() => navigate({ to: '/projects' })}
              className="hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
            >
              Projects
            </button>
            <ChevronRight className="h-4 w-4" />
            <button 
              onClick={() => navigate({ to: '/projects/$id/submissions', params: { id: projectId } })}
              className="hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
            >
              {project.name}
            </button>
            <ChevronRight className="h-4 w-4" />
            <span className="text-gray-900 font-medium">{submission.title}</span>
          </nav>

          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-50">{submission.title}</h1>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                Submission ID: {submission.id}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                <div className={`text-xs inline-flex items-center gap-1.5 font-medium px-2 py-1 rounded-lg ${isDraft ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300' : 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300'}`}>
                  {isDraft ? <FileClock className="h-3.5 w-3.5" /> : <CheckCircle className="h-3.5 w-3.5" />}
                  <span>{submission.status}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                  <FileText className="h-4 w-4" />
                  <span className="font-medium text-gray-900 dark:text-gray-50">{totalRecords} Records</span>
                </div>
                <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                  <Calendar className="h-4 w-4" />
                  <span className="font-medium text-gray-900 dark:text-gray-50">Created: {new Date(submission.uploadDate).toLocaleString()}</span>
                </div>
              </div>
            </div>
            <div className="flex w-full sm:w-auto items-center justify-start sm:justify-end gap-2">
              {isDraft ? (
                <Button 
                  onClick={handlePublish} 
                  disabled={!isPublishable || !canPublishThisSubmission}
                  title={getPublishButtonTooltip()}
                  className="inline-flex items-center rounded-md text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 justify-center bg-green-800 text-gray-50 hover:bg-green-800/90 dark:bg-green-700 dark:text-gray-50 dark:hover:bg-green-700/90 h-10 px-4 py-2"
                >
                  <Rocket className="mr-2 h-4 w-4" />
                  Publish {validSamples.length} of {totalRecords} isolates
                </Button>
              ) : (
                canPublishThisSubmission && (
                  <Button variant="outline" onClick={handleUnpublish}>
                    <Undo2 className="mr-2 h-4 w-4" />
                    Unpublish
                  </Button>
                )
              )}
              
              <Button variant="outline" onClick={() => setIsEditDialogOpen(true)}>
                <Upload className="mr-2 h-4 w-4" />
                Overwrite
              </Button>
              
              <Button 
                variant="destructive" 
                onClick={() => setIsDeleteDialogOpen(true)} 
                disabled={!canDelete}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </Button>
            </div>
          </div>

          <Card>
            <Tabs defaultValue={defaultTab}>
              <div className="px-6 pt-4">
                <TabsList>
                  <TabsTrigger value="valid">
                    {isDraft ? 'Eligible for publishing' : 'Published'} ({validSamples.length})
                  </TabsTrigger>
                  <TabsTrigger value="missingFasta">
                    Missing sequence data ({samplesMissingFasta.length})
                  </TabsTrigger>
                  <TabsTrigger value="errors">
                    Errors ({displayableErrors.length})
                  </TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="valid" className="mt-0 p-6">
                {!gridPathogenType ? (
                  <div className="text-center text-red-500 dark:text-red-400 py-8">
                    Error: Unable to determine pathogen type for this project.
                  </div>
                ) : (
                  <ProjectCasesPanel 
                    rows={validSamples.length > 0 ? caseRows : []} 
                    loading={false}
                    pathogenType={gridPathogenType}
                    showDownload={false}
                  />
                )}
                {validSamples.length === 0 && gridPathogenType && (
                  <div className="text-center text-gray-500 dark:text-gray-400 py-8">
                    No isolates are eligible for publishing.
                  </div>
                )}
              </TabsContent>
              
              <TabsContent value="missingFasta" className="mt-0 p-6">
                <div className="text-center text-gray-500 dark:text-gray-400 py-8">
                    No isolates are missing sequence data.
                  </div>
                </TabsContent>
                
                <TabsContent value="errors" className="mt-0 p-6">
                  {displayableErrors.length > 0 ? (
                    <div className="space-y-4">
                      <div className="flex justify-end">
                        <Button variant="outline" size="sm" onClick={handleDownloadErrors}>
                          <Download className="mr-2 h-4 w-4" />
                          Download Errors
                        </Button>
                      </div>
                      <div className="rounded-lg border border-gray-200 dark:border-gray-700">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="w-1/3">Isolate ID / Row</TableHead>
                              <TableHead className="w-2/3">Error Description</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {displayableErrors.map((error: any, index: number) => (
                              <TableRow key={index}>
                                <TableCell className="font-mono">{error.sampleId}</TableCell>
                                <TableCell className="text-red-800 dark:text-red-300 whitespace-pre-line">{error.errorDescription}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center text-gray-500 dark:text-gray-400 py-12">
                      No errors found in this submission.
                    </div>
                  )}
                </TabsContent>
            </Tabs>
          </Card>
          
          <Card id="log">
            <CardHeader>
              <CardTitle className="text-lg font-semibold leading-none tracking-tight">Log</CardTitle>
              <CardDescription className="text-sm text-gray-500 dark:text-gray-400">A complete history of this submission.</CardDescription>
            </CardHeader>
            <CardContent>
              <ActivityLog logEntries={logEntries} />
            </CardContent>
          </Card>
        </div>

      <EditTitleDialog
        open={isTitleDialogOpen}
        onOpenChange={setIsTitleDialogOpen}
        submission={submission}
        onSave={handleDataUpdate}
      />

      <NewUploadDialog
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        isOverwrite={true}
        submissionName={submission.title}
        projectId={projectId}
        submissionId={submissionId}
        studyId={studyData?.study_id || ''}
        pathogenId={project?.info?.pathogenId}
        technology={submission.info?.technology || 'Unknown'}
        genomicFormat={submission.info?.genomicFormat || 'multi'}
        onSubmit={handleUploadSubmit}
        submitting={false}
      />

      <DeleteSubmissionDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        submissionName={submission.title}
        onConfirm={handleConfirmDelete}
        deleting={isDeleting}
      />
    </>
  )
}

export default SubmissionDetailPage
