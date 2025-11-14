import * as React from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { ChevronRight, FileText, Calendar, Upload, CheckCircle, FileClock, Trash2, Download, Rocket, Undo2, Pencil } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { NewUploadDialog } from './NewUploadDialog'
import { DeleteSubmissionDialog } from './DeleteSubmissionDialog'
import { projectService } from '@/services/projectService'
import { pathogenService } from '@/services/pathogenService'
import { getSchemaForPathogenName } from '@/services/analysisService'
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
  projectId: string
  submissionId: string
}> = ({ submission, open, onOpenChange, onSave, projectId, submissionId }) => {
  const [tempTitle, setTempTitle] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    setTempTitle(submission?.title || '')
    setError(null)
  }, [submission?.title, open])

  const handleSaveTitle = async () => {
    if (!tempTitle.trim()) return
    
    setSaving(true)
    setError(null)
    
    try {
      const response = await folioApi.updateSubmission2(projectId, submissionId, {
        submission_name: tempTitle.trim()
      })
      
      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Failed to update submission name: ${errorText}`)
      }
      
      toast.success('Submission name updated successfully')
      onSave()
      onOpenChange(false)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update submission name'
      setError(errorMessage)
      toast.error('Failed to update submission name', {
        description: errorMessage
      })
    } finally {
      setSaving(false)
    }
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
            disabled={saving}
          />
          {error && (
            <p className="text-sm text-red-500 mt-2">{error}</p>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSaveTitle} disabled={!tempTitle.trim() || saving}>
            {saving ? 'Saving...' : 'Save'}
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
  const [sequenceErrors, setSequenceErrors] = React.useState<any[]>([])

  const pathogensQuery = useQuery({
    queryKey: ['pathogens'],
    queryFn: () => pathogenService.getPathogens(),
    staleTime: 10 * 60 * 1000,
  })

  const [isTitleDialogOpen, setIsTitleDialogOpen] = React.useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false)
  const [isDeleting, setIsDeleting] = React.useState(false)

  const caseRows = React.useMemo(() => {
    if (!analyses || analyses.length === 0) {
      return []
    }
    
    const mapped = analyses.map((record, index) => {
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
    if (submission?.info?.fileCount) {
      return submission.info.fileCount > 1
    }
    return false
  }, [submission?.info?.fileCount])

  const validSamples = caseRows
  
  const samplesMissingFasta = React.useMemo(() => {
    return sequenceErrors || []
  }, [sequenceErrors])

  const displayableErrors: any[] = React.useMemo(() => {
    if (!submissionErrors || submissionErrors.length === 0) return []
    
    return submissionErrors.map((error, index) => ({
      sampleId: error.sampleId || error.sample_id || error.isolate_id || error.row || `Row ${index + 1}`,
      field: error.field || '',
      errorDescription: error.errorDescription || error.message || error.error || error.description || JSON.stringify(error),
      invalidValue: error.invalid_value || error.invalidValue || error.value || ''
    }))
  }, [submissionErrors])

  const totalRecords = analyses.length

  const logEntries: LogEntry[] = React.useMemo(() => {
    if (!submission) return []
    
    const user = submissionData?.user || currentUser
    if (!user) return []
    
    let userName = "Unknown"
    if (user.full_name) {
      userName = user.full_name
    } else if (user.name && user.surname) {
      userName = `${user.name} ${user.surname}`.trim()
    } else if (user.firstName && user.lastName) {
      userName = `${user.firstName} ${user.lastName}`.trim()
    } else if (user.name) {
      userName = user.name
    } else if (user.username) {
      userName = user.username
    } else if (user.email) {
      userName = user.email.split('@')[0]
    }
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
  }, [submission, totalRecords, validSamples.length, submissionData?.user, currentUser])

  const isDraft = submission?.status === 'Draft'
  const isPublishable = validSamples.length > 0 && hasUploadedFastaFiles
  const canDelete = true

  const canPublishAnyDraft = permissions.canPublishAnyDraft(projectId, project?.organization)
  const canPublishOwnDraft = permissions.canPublishOwnDraft(projectId, project?.organization)
  
  const canPublishThisSubmission = canPublishAnyDraft || canPublishOwnDraft

  const defaultTab = React.useMemo(() => {
    if (displayableErrors.length > 0) return 'errors'
    if (samplesMissingFasta.length > 0) return 'missingFasta'
    return 'valid'
  }, [displayableErrors.length, samplesMissingFasta.length])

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
    const fetchSubmissionData = async () => {
      try {
        setLoading(true)
        
        const projectData = await projectService.getProject(projectId)
        setProject(projectData)
        
        const submission2Response = await folioApi.getSubmission2(projectId, submissionId)
        
        if (!submission2Response.ok) {
          setLoading(false)
          return
        }
        
        const responseData = await submission2Response.json()
        const submissionDataRaw = responseData.submission || responseData
        
        let genomicFormat = submissionDataRaw.genomic_format || submissionDataRaw.genomicFormat
        
        if (!genomicFormat) {
          const pathogenData = pathogensQuery.data?.find(
            (p: any) => p.id === projectData.info?.pathogenId
          )
          
          if (pathogenData?.name) {
            const pathogenName = pathogenData.name.toLowerCase()
            if (pathogenName.includes('cholera') || 
                pathogenName.includes('klebsiella') || 
                pathogenName.includes('tuberculosis') || 
                pathogenName.includes('salmonella')) {
              genomicFormat = 'single'
            } else {
              genomicFormat = 'multi'
            }
          } else {
            genomicFormat = 'multi'
          }
        }

        const enrichedSubmission = {
          ...submissionDataRaw,
          id: submissionId,
          databaseId: submissionId,
          title: submissionDataRaw.submission_name || 'Untitled Submission',
          status: submissionDataRaw.status === 'published' ? 'Published' : 
                  submissionDataRaw.status === 'validated' ? 'Draft' : 'Draft',
          uploadDate: submissionDataRaw.created_at || new Date().toISOString(),
          studyId: submissionDataRaw.study_id,
          studyName: `Study for ${submissionDataRaw.submission_name}`,
          files: [],
          info: {
            technology: 'Unknown',
            genomicFormat: genomicFormat,
            submittedBy: submissionDataRaw.submission_name,
            fileCount: submissionDataRaw.file_count || 0
          }
        }
        
        setSubmission(enrichedSubmission)
        setSubmissionData(submissionDataRaw)
        
        // First trigger validation with POST (original validation)
        const pathogenData = pathogensQuery.data?.find(
          (p: any) => p.id === projectData.info?.pathogenId
        )
        const schemaInfo = getSchemaForPathogenName(pathogenData?.name)
        
        const validateResponse = await folioApi.validateSubmission2(projectId, submissionId, {
          schema: schemaInfo.name,
          version: schemaInfo.version
        })
        
        // Then get the validation status with GET (includes sequence_errors)
        const validationStatusResponse = await folioApi.getValidationStatus2(projectId, submissionId)
        
        let validationResult;
        
        if (!validationStatusResponse.ok) {
          // If status call fails, try to use the validation response
          if (validateResponse.ok) {
            validationResult = await validateResponse.json()
          } else {
            setAnalyses([])
            setSubmissionErrors([])
            setStudyData({ study_id: submissionDataRaw.study_id })
            setLoading(false)
            return
          }
        } else {
          // Use the status response which has sequence_errors
          validationResult = await validationStatusResponse.json()
        }
        
        
        // Process validation_errors (TSV metadata errors)
        if (validationResult.validation_errors && Array.isArray(validationResult.validation_errors)) {
          const flattenedErrors = validationResult.validation_errors.flat().map((error: any, index: number) => {
            if (typeof error === 'string') {
              return {
                sampleId: 'Submission',
                field: 'File Validation',
                message: error,
                errorDescription: error,
                invalid_value: ''
              }
            } else if (typeof error === 'object' && error !== null) {
              const row = error.row ?? error.line_number ?? error.rowIndex ?? error.row_number ?? (index + 1)
              const field = error.field ?? error.column ?? error.property ?? error.column_name ?? error.key ?? 'Field'
              const message = error.message ?? error.error ?? error.description ?? error.error_message ?? 'Validation error'
              
              return {
                sampleId: `Row ${row}`,
                field: field,
                message: message,
                errorDescription: `${field}: ${message}`,
                invalid_value: error.invalid_value ?? error.value ?? error.invalid ?? ''
              }
            } else {
              return {
                sampleId: `Item ${index + 1}`,
                field: 'Validation',
                message: String(error),
                errorDescription: String(error),
                invalid_value: ''
              }
            }
          })
          
          setSubmissionErrors(flattenedErrors)
        } else {
          setSubmissionErrors([])
        }
        
        if (validationResult.sequence_errors && Array.isArray(validationResult.sequence_errors)) {
          setSequenceErrors(validationResult.sequence_errors)
        } else {
          setSequenceErrors([])
        }

        if (validationResult.validated && typeof validationResult.validated === 'number' && validationResult.validated > 0) {
          const pathogenType = (projectData.info?.pathogenId && pathogensQuery.data) 
            ? pathogenService.getPathogenTypeFromId(projectData.info.pathogenId, pathogensQuery.data) 
            : 'cholera'
          
          const totalIsolates = validationResult.total_isolates || validationResult.validated
          
          const mappedAnalyses = Array.from({ length: totalIsolates }, (_, index) => {
            const rowNumber = index + 1
            const hasSequenceError = validationResult.sequence_errors?.some(
              (seqErr: any) => seqErr.row === rowNumber
            )
            
            
            return {
              id: `isolate_${index}`,
              row: rowNumber,
              sample_id: `Sample_${rowNumber}`,
              isolate_id: `Isolate_${rowNumber}`,
              validated: true,
              hasSequence: !hasSequenceError,
              study_id: submissionDataRaw.study_id || '',
              pathogenType: pathogenType
            }
          })
          
          setAnalyses(mappedAnalyses)
        } else {
          setAnalyses([])
        }
        
        setStudyData({ study_id: submissionDataRaw.study_id })
        setLoading(false)
        
      } catch (error) {
        console.error('Error fetching submission:', error)
        setLoading(false)
      }
    }

    fetchSubmissionData()
  }, [projectId, submissionId, searchParams, pathogensQuery.data])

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
      toast.error('Failed to unpublish', {
        description: error instanceof Error ? error.message : 'Unknown error occurred'
      })
    }
  }

  const handleConfirmDelete = async () => {
    setIsDeleting(true)
    
    try {
      const response = await folioApi.deleteSubmission2(projectId, submissionId)
      
      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Failed to delete submission: ${errorText}`)
      }
      
      toast.success('Submission deleted successfully')
      
      navigate({
        to: '/projects/$id/submissions',
        params: { id: projectId }
      })
      
      queryClient.setQueryData(['project', projectId, 'submissions'], (oldData: any[]) => {
        if (!oldData) return oldData
        return oldData.filter((s: any) => s.id !== submissionId)
      })
      
      await queryClient.invalidateQueries({ 
        queryKey: ['project', projectId, 'submissions']
      })
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete submission'
      toast.error('Failed to delete submission', {
        description: errorMessage
      })
      console.error('Delete submission error:', error)
    } finally {
      setIsDeleting(false)
      setIsDeleteDialogOpen(false)
    }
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
    
    toast(
      <div className="flex items-start">
        <div className="flex-shrink-0 pt-0.5 text-green-600 dark:text-green-400">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
            <path d="m9 11 3 3L22 4"></path>
          </svg>
        </div>
        <div className="ml-3 flex-1">
          <p className="text-sm font-semibold">Submission Successful</p>
          <p className="text-sm text-gray-600 dark:text-gray-400">Your submission has been created as a draft.</p>
        </div>
      </div>
    )
    
    setIsEditDialogOpen(false)
    handleDataUpdate()
  }

  const handleDataUpdate = () => {
    window.location.reload()
  }

  const handleDownloadErrors = () => {
    if (!displayableErrors || displayableErrors.length === 0) return

    const headers = ['Row', 'Field', 'InvalidValue', 'ErrorDescription']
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
          sanitize(err.field),
          sanitize(err.invalidValue),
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
            <div className="group relative inline-block">
              <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-50">{submission.title}</h1>
              <button
                onClick={() => setIsTitleDialogOpen(true)}
                className="absolute -right-8 top-2 h-5 w-5 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity hover:text-gray-600 dark:hover:text-gray-300"
                title="Edit submission name"
              >
                <Pencil className="h-5 w-5" />
              </button>
            </div>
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
              <div className="text-center text-gray-500 dark:text-gray-400 py-8">
                Valid isolates coming soon
              </div>
            </TabsContent>
            
            <TabsContent value="missingFasta" className="mt-0 p-6">
              {samplesMissingFasta.length > 0 ? (
                <div className="rounded-lg border border-gray-200 dark:border-gray-700">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Row</TableHead>
                        <TableHead>Sample ID</TableHead>
                        <TableHead>Description</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {samplesMissingFasta.map((seqError: any, index: number) => {
                        return (
                          <TableRow key={seqError.row || index}>
                            <TableCell className="font-mono">{seqError.row}</TableCell>
                            <TableCell className="font-mono text-gray-500">Row {seqError.row}</TableCell>
                            <TableCell>
                              {seqError.seq_error || 'Sequence error'}
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    No isolates are missing genomic sequence files.
                  </p>
                </div>
              )}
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
                          <TableHead className="w-1/5">Row</TableHead>
                          <TableHead className="w-1/5">Field</TableHead>
                          <TableHead className="w-1/5">Invalid Value</TableHead>
                          <TableHead className="w-2/5">Error Description</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {displayableErrors.map((error: any, index: number) => (
                          <TableRow key={index}>
                            <TableCell className="font-mono">{error.sampleId}</TableCell>
                            <TableCell className="font-mono">{error.field}</TableCell>
                            <TableCell className="font-mono text-gray-600 dark:text-gray-400">{error.invalidValue || '-'}</TableCell>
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
        projectId={projectId}
        submissionId={submissionId}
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
