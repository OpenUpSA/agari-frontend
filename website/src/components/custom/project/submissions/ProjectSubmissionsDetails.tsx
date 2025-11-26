import { Spinner } from '@/components/custom'
import type { PathogenType } from '@/components/custom/grid/pathogenColumns/types'
import { PathogenGrid } from '@/components/custom/grid/presets/pathogen/PathogenGrid'
import { ProjectSubmissionsSkeleton } from '@/components/custom/project/ProjectSubmissionsSkeleton'
import { useUser } from '@/components/providers/UserProvider'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { usePermissions } from '@/hooks/usePermissions'
import { pathogenService } from '@/services/pathogenService'
import { projectService } from '@/services/projectService'
import { mapBackendLogToFrontend, type FrontendActivityLogEntry } from '@/utils/activityLogHelpers'
import { folioApi } from '@/utils/apiClient'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { Calendar, CheckCircle, ChevronRight, Download, FileClock, FileText, Pencil, Rocket, Trash2, Undo2, Upload } from 'lucide-react'
import * as React from 'react'
import { toast } from 'sonner'
import { DeleteSubmissionDialog } from './DeleteSubmissionDialog'
import { NewUploadDialog } from './NewUploadDialog'

interface SubmissionDetailPageProps {
  projectId: string
  submissionId: string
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

const ActivityLog: React.FC<{ logEntries: FrontendActivityLogEntry[]; loading: boolean }> = ({ logEntries, loading }) => {
  const getInitials = (name: string): string => {
    if (!name || name === 'Unknown User') {
      return '?';
    }
    
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  if (loading) {
    return (
      <div className="text-center py-8 text-gray-500 dark:text-gray-400">
        Loading activity log...
      </div>
    )
  }

  if (logEntries.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500 dark:text-gray-400">
        No activity to display.
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {logEntries.map((entry) => {
        const initials = getInitials(entry.userName);
        
        return (
          <div key={entry.id} className="flex space-x-3">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center">
                <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">{initials}</span>
              </div>
            </div>
            <div className="flex-1 space-y-1">
              <div className="text-sm text-gray-900 dark:text-gray-100">
                <span className="font-semibold text-gray-900 dark:text-gray-50">{entry.userName}</span>
                {' '}
                <span className="text-gray-700 dark:text-gray-300">{entry.action}</span>
              </div>
              {entry.description && entry.description !== `${entry.userName} ${entry.action}` && (
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  {entry.description}
                </div>
              )}
              <div className="text-sm text-gray-500 dark:text-gray-400">
                {new Date(entry.timestamp).toLocaleString('en-US', {
                  month: 'numeric',
                  day: 'numeric',
                  year: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                  hour12: true
                })}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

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
  const [activityLog, setActivityLog] = React.useState<FrontendActivityLogEntry[]>([])
  const [activityLogLoading, setActivityLogLoading] = React.useState(true)
  const [validGridCount, setValidGridCount] = React.useState<number | null>(null)
  const [invalidGridCount, setInvalidGridCount] = React.useState<number | null>(null)
  const [orgMembers, setOrgMembers] = React.useState<Map<string, any>>(new Map())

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
  const [validationStatus, setValidationStatus] = React.useState<string | null>(null)
  const [showPublishTooltip, setShowPublishTooltip] = React.useState(false)

  // Function to check validation status
  const checkValidationStatus = React.useCallback(async (): Promise<string | null> => {
    try {
      const submission2Response = await folioApi.getSubmission2(projectId, submissionId)
      
      if (!submission2Response.ok) {
        return null
      }
      
      const responseData = await submission2Response.json()
      const submissionData = responseData.submission || responseData
      
      return submissionData.status || null
    } catch (error) {
      console.error('Error checking validation status:', error)
      return null
    }
  }, [projectId, submissionId])

  // Polling function to wait for 'validated' status
  const pollUntilValidated = React.useCallback(async (maxAttempts = 30, intervalMs = 10000): Promise<boolean> => {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const status = await checkValidationStatus()
      setValidationStatus(status)
      
      if (status === 'validated') {
        return true
      }
      
      // If status is something other than 'validating', might be an error
      if (status && status !== 'validating') {
        console.warn('Unexpected validation status:', status)
      }
      
      // Wait before next attempt
      await new Promise(resolve => setTimeout(resolve, intervalMs))
    }
    
    return false // Timed out
  }, [checkValidationStatus])

  // Refresh validation data when status changes to 'validated'
  React.useEffect(() => {
    const refreshValidationData = async () => {
      if (validationStatus === 'validated' && projectId && submissionId) {
        console.log('Status changed to validated, refreshing validation data...')
        
        try {
          // Refetch validation data
          const validateResponse = await folioApi.getSubmissionValidation2(projectId, submissionId)
          
          if (validateResponse.ok) {
            const validationResult = await validateResponse.json()
            
            // Update validation errors
            if (validationResult.validation_errors && Array.isArray(validationResult.validation_errors)) {
              const flattenedErrors = validationResult.validation_errors.flat().map((error: any, index: number) => {
                if (typeof error === 'string') {
                  return {
                    sampleId: 'Submission',
                    field: 'File Validation',
                    message: error,
                    errorDescription: error,
                    invalid_value: '',
                    x_hint: ''
                  }
                } else if (typeof error === 'object' && error !== null) {
                  const row = error.row ?? error.line_number ?? error.rowIndex ?? error.row_number ?? (index + 1)
                  let field = String(error.field ?? error.column ?? error.property ?? error.column_name ?? error.key ?? 'Field')
                  const message = String(error.message ?? error.error ?? error.description ?? error.error_message ?? 'Validation error')
                  const hint = error['x-hint'] ?? error.x_hint ?? error.xHint ?? error.hint ?? ''
                  
                  if (field === 'root' && message.includes("'") && message.includes("' is a required property")) {
                    const fieldMatch = message.match(/'([^']+)' is a required property/)
                    if (fieldMatch && fieldMatch[1]) {
                      field = fieldMatch[1]
                    }
                  }
                  
                  let invalidValue = ''
                  const rawInvalidValue = error.invalid_value ?? error.value ?? error.invalid
                  
                  if (message.includes("is a required property") && typeof rawInvalidValue === 'object' && rawInvalidValue !== null) {
                    const fieldValue = rawInvalidValue[field]
                    if (fieldValue !== undefined && fieldValue !== null && fieldValue !== '') {
                      invalidValue = String(fieldValue)
                    } else {
                      invalidValue = ''
                    }
                  } else if (rawInvalidValue !== undefined && rawInvalidValue !== null) {
                    if (typeof rawInvalidValue === 'object') {
                      invalidValue = '(invalid object)'
                    } else {
                      invalidValue = String(rawInvalidValue)
                    }
                  }
                  
                  return {
                    sampleId: `Row ${row}`,
                    field: field,
                    message: message,
                    errorDescription: message,
                    invalid_value: invalidValue,
                    x_hint: hint
                  }
                } else {
                  return {
                    sampleId: `Item ${index + 1}`,
                    field: 'Validation',
                    message: String(error),
                    errorDescription: String(error),
                    invalid_value: '',
                    x_hint: ''
                  }
                }
              })
              
              setSubmissionErrors(flattenedErrors)
            } else {
              setSubmissionErrors([])
            }
            
            // Update sequence errors
            if (validationResult.sequence_errors && Array.isArray(validationResult.sequence_errors)) {
              setSequenceErrors(validationResult.sequence_errors)
            } else {
              setSequenceErrors([])
            }
            
            console.log('Validation data refreshed successfully')
          }
          
          // Invalidate query cache to refresh grid data
          await queryClient.invalidateQueries({ 
            queryKey: ['project', projectId, 'cases']
          })
          
          // Refetch tab counts
          const pathogenType = (project?.info?.pathogenId && pathogensQuery.data) 
            ? pathogenService.getPathogenTypeFromId(project.info.pathogenId, pathogensQuery.data) 
            : null
            
          if (pathogenType) {
            const validClauses = [
              {
                bool: {
                  must_not: [
                    { exists: { field: 'seq_error' } },
                    { exists: { field: 'error' } },
                  ],
                },
              },
            ]
            
            const invalidClauses = [
              {
                exists: { field: 'seq_error' },
              },
            ]
            
            const counts = await projectService.countProjectCasesByBuckets({
              projectId,
              pathogenId: project?.info?.pathogenId,
              pathogenType: pathogenType,
              submissionId,
              publishedOnly: false,
              buckets: {
                valid: validClauses,
                missingFasta: invalidClauses,
              },
            })
            
            setValidGridCount(typeof counts.valid === 'number' ? counts.valid : 0)
            setInvalidGridCount(typeof counts.missingFasta === 'number' ? counts.missingFasta : 0)
          }
          
        } catch (error) {
          console.error('Error refreshing validation data:', error)
        }
      }
    }
    
    refreshValidationData()
  }, [validationStatus, projectId, submissionId, queryClient, project?.info?.pathogenId, pathogensQuery.data])

  // Background polling effect to update validation status
  React.useEffect(() => {
    let intervalId: NodeJS.Timeout | null = null
    
    const pollValidationStatus = async () => {
      const status = await checkValidationStatus()
      console.log('Polling validation status:', status) // Debug log
      if (status !== validationStatus) {
        console.log('Status changed from', validationStatus, 'to', status) // Debug log
        setValidationStatus(status)
      }
    }
    
    // Only poll if status is 'validating'
    if (validationStatus === 'validating') {
      console.log('Starting background polling for validation status') // Debug log
      // Check immediately
      pollValidationStatus()
      
      // Then check every 10 seconds
      intervalId = setInterval(pollValidationStatus, 10000)
    }
    
    // Cleanup interval on unmount or when status changes
    return () => {
      if (intervalId) {
        console.log('Stopping background polling') // Debug log
        clearInterval(intervalId)
      }
    }
  }, [validationStatus, checkValidationStatus])

  React.useEffect(() => {
    const fetchOrgMembers = async () => {
      if (!projectId || !project) return
      
      try {
        const orgId = project.organization?.id || project.organization
        if (!orgId) return
        
        const membersResponse = await folioApi.listOrganisationMembers(orgId)
        if (!membersResponse.ok) return
        
        const membersData = await membersResponse.json()
        
        const membersMap = new Map()
        if (Array.isArray(membersData)) {
          membersData.forEach((member: any) => {
            if (member.user_id) {
              const name = member.attributes?.name?.[0] || ''
              const surname = member.attributes?.surname?.[0] || ''
              const email = member.email || ''
              const fullName = `${name} ${surname}`.trim() || email.split('@')[0]
              
              membersMap.set(member.user_id, {
                name: fullName,
                email: email
              })
            }
          })
        }
        
        setOrgMembers(membersMap)
      } catch (error) {
        console.error('Error fetching organization members:', error)
      }
    }
    
    if (projectId && project) {
      fetchOrgMembers()
    }
  }, [projectId, project])

  React.useEffect(() => {
    const fetchActivityLog = async () => {
      if (!projectId || !submissionId) return
      
      try {
        setActivityLogLoading(true)

        let response = await folioApi.getActivityLog(submissionId)
        if (!response.ok) {
          console.log('Submission-specific activity log not available, falling back to project log with filtering')
          response = await folioApi.getActivityLog(projectId)
        }
        
        if (!response.ok) {
          const errorText = await response.text()
          console.error('Activity log error response:', errorText)
          throw new Error(`Failed to fetch activity log: ${response.status}`)
        }
        
        const data = await response.json()
        
        if (!Array.isArray(data)) {
          console.error('Activity log response is not an array:', data)
          setActivityLog([])
          return
        }
        
        const allowedLogTypes = [
          'submission_created',
          'file_uploaded',
          'submission_published',
          'submission_unpublished',
          'data_download'
        ]
        
        const filteredData = data.filter((entry: any) => 
          allowedLogTypes.includes(entry.log_type)
        )
        
        const submissionRelatedEntries = filteredData.map((entry: any) => {
          const mapped = mapBackendLogToFrontend(entry)
          
          if (!mapped) return null

          if (entry.user_id && mapped.userName === 'Unknown User' && orgMembers.size > 0) {
            if (orgMembers.has(entry.user_id)) {
              const userInfo = orgMembers.get(entry.user_id)
              mapped.userName = userInfo.name
              mapped.userEmail = userInfo.email
            }
          }
          
          return mapped
        }).filter((entry): entry is FrontendActivityLogEntry => entry !== null)
        
        submissionRelatedEntries.sort((a: FrontendActivityLogEntry, b: FrontendActivityLogEntry) => 
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        )
        
        setActivityLog(submissionRelatedEntries)
      } catch (error) {
        console.error('Error fetching activity log:', error)
        setActivityLog([])
      } finally {
        setActivityLogLoading(false)
      }
    }

    fetchActivityLog()
  }, [projectId, submissionId, submission?.uploadDate, submission?.title, submission?.studyId, orgMembers])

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
    
    const errors = submissionErrors.map((error, index) => {
      let invalidValue = ''
      const rawInvalidValue = error.invalid_value || error.invalidValue || error.value
      const errorMessage = String(error.errorDescription || error.message || error.error || error.description || JSON.stringify(error))
      const fieldName = String(error.field || '')
      const hint = error['x-hint'] || error.x_hint || error.xHint || error.hint || ''
      
      if (errorMessage.includes("is a required property") && typeof rawInvalidValue === 'object' && rawInvalidValue !== null) {
        const fieldValue = rawInvalidValue[fieldName]
        if (fieldValue !== undefined && fieldValue !== null && fieldValue !== '') {
          invalidValue = String(fieldValue)
        } else {
          invalidValue = ''
        }
      } else if (rawInvalidValue !== undefined && rawInvalidValue !== null) {
        if (typeof rawInvalidValue === 'object') {
          invalidValue = '(invalid object)'
        } else {
          invalidValue = String(rawInvalidValue)
        }
      }
      
      if (!invalidValue && errorMessage.includes("is a required property")) {
        invalidValue = '(missing)'
      }
      
      return {
        sampleId: error.sampleId || error.sample_id || error.isolate_id || error.row || `Row ${index + 1}`,
        field: String(error.field || ''),
        errorDescription: errorMessage,
        invalidValue: invalidValue,
        hint: hint
      }
    })
    
    return errors.sort((a, b) => {
      const getRowNumber = (sampleId: string) => {
        const match = sampleId.match(/\d+/)
        return match ? parseInt(match[0], 10) : 0
      }
      
      return getRowNumber(a.sampleId) - getRowNumber(b.sampleId)
    })
  }, [submissionErrors])

  const totalRecords = analyses.length

  const formatTabCount = React.useCallback((count?: number | null) => {
    if (count === null || count === undefined) return ''
    return ` (${count})`
  }, [])

  const isDraft = submission?.status === 'Draft'
  const validIsolateCount = validGridCount ?? 0
  const missingSequenceCount = invalidGridCount ?? 0
  const totalIsolateCount = validIsolateCount + missingSequenceCount
  const hasValidationErrors = displayableErrors.length > 0
  const hasMissingSequenceData = missingSequenceCount > 0
  const isPublishable =
    validIsolateCount > 0 &&
    hasUploadedFastaFiles &&
    !hasValidationErrors &&
    !hasMissingSequenceData &&
    validationStatus === 'validated'
  const canDelete = true

  const canPublishAnyDraft = permissions.canPublishAnyDraft(projectId, project?.organization)
  const canPublishOwnDraft = permissions.canPublishOwnDraft(projectId, project?.organization)
  
  const canPublishThisSubmission = canPublishAnyDraft || canPublishOwnDraft

  const defaultTab = React.useMemo(() => {
    if (displayableErrors.length > 0) return 'errors'
    if (invalidGridCount > 0) return 'missingFasta'
    return 'valid'
  }, [displayableErrors.length, invalidGridCount])

  const gridPathogenType: PathogenType | null = React.useMemo(() => {
    if (!project?.info?.pathogenId || !pathogensQuery.data) {
      return null
    }
    return pathogenService.getPathogenTypeFromId(
      project.info.pathogenId, 
      pathogensQuery.data
    )
  }, [project?.info?.pathogenId, pathogensQuery.data])

  const validIsolateClauses = React.useMemo(
    () => [
      {
        bool: {
          must_not: [
            { exists: { field: 'seq_error' } },
            { exists: { field: 'error' } },
          ],
        },
      },
    ],
    []
  )

  const invalidIsolateClauses = React.useMemo(
    () => [
      {
        exists: { field: 'seq_error' },
      },
    ],
    []
  )

  React.useEffect(() => {
    let isCancelled = false

    const fetchTabCounts = async () => {
      if (!projectId || !submissionId || !gridPathogenType) return

      try {
        const counts = await projectService.countProjectCasesByBuckets({
          projectId,
          pathogenId: project?.info?.pathogenId,
          pathogenType: gridPathogenType,
          submissionId,
          publishedOnly: false,
          buckets: {
            valid: validIsolateClauses,
            missingFasta: invalidIsolateClauses,
          },
        })

        if (!isCancelled) {
          setValidGridCount(typeof counts.valid === 'number' ? counts.valid : 0)
          setInvalidGridCount(typeof counts.missingFasta === 'number' ? counts.missingFasta : 0)
        }
      } catch (error) {
        if (!isCancelled) {
          console.error('Failed to fetch submission tab counts:', error)
          setValidGridCount(0)
          setInvalidGridCount(0)
        }
      }
    }

    fetchTabCounts()

    return () => {
      isCancelled = true
    }
  }, [
    projectId,
    submissionId,
    project?.info?.pathogenId,
    gridPathogenType,
    validIsolateClauses,
    invalidIsolateClauses,
  ])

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
        
        // Set validation status
        setValidationStatus(submissionDataRaw.status || null)
        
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
        
        const validateResponse = await folioApi.getSubmissionValidation2(projectId, submissionId)
        
        let validationResult;
        
        if (validateResponse.ok) {
          validationResult = await validateResponse.json()
        } else {
          setAnalyses([])
          setSubmissionErrors([])
          setStudyData({ study_id: submissionDataRaw.study_id })
          setLoading(false)
          return
        }
        
        if (validationResult.validation_errors && Array.isArray(validationResult.validation_errors)) {
          const flattenedErrors = validationResult.validation_errors.flat().map((error: any, index: number) => {
            if (typeof error === 'string') {
              return {
                sampleId: 'Submission',
                field: 'File Validation',
                message: error,
                errorDescription: error,
                invalid_value: '',
                x_hint: ''
              }
            } else if (typeof error === 'object' && error !== null) {
              const row = error.row ?? error.line_number ?? error.rowIndex ?? error.row_number ?? (index + 1)
              let field = String(error.field ?? error.column ?? error.property ?? error.column_name ?? error.key ?? 'Field')
              const message = String(error.message ?? error.error ?? error.description ?? error.error_message ?? 'Validation error')
              const hint = error['x-hint'] ?? error.x_hint ?? error.xHint ?? error.hint ?? ''
              
              if (field === 'root' && message.includes("'") && message.includes("' is a required property")) {
                const fieldMatch = message.match(/'([^']+)' is a required property/)
                if (fieldMatch && fieldMatch[1]) {
                  field = fieldMatch[1]
                }
              }
              
              let invalidValue = ''
              const rawInvalidValue = error.invalid_value ?? error.value ?? error.invalid
              
              if (message.includes("is a required property") && typeof rawInvalidValue === 'object' && rawInvalidValue !== null) {
                const fieldValue = rawInvalidValue[field]
                if (fieldValue !== undefined && fieldValue !== null && fieldValue !== '') {
                  invalidValue = String(fieldValue)
                } else {
                  invalidValue = ''
                }
              } else if (rawInvalidValue !== undefined && rawInvalidValue !== null) {
                if (typeof rawInvalidValue === 'object') {
                  invalidValue = '(invalid object)'
                } else {
                  invalidValue = String(rawInvalidValue)
                }
              }
              
              return {
                sampleId: `Row ${row}`,
                field: field,
                message: message,
                errorDescription: message,
                invalid_value: invalidValue,
                x_hint: hint
              }
            } else {
              return {
                sampleId: `Item ${index + 1}`,
                field: 'Validation',
                message: String(error),
                errorDescription: String(error),
                invalid_value: '',
                x_hint: ''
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
            const hasSequenceError = Array.isArray(validationResult.sequence_errors) 
              ? validationResult.sequence_errors.some((seqErr: any) => seqErr.row === rowNumber)
              : false
            
            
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
    return (
      <div className="relative">
        {/* Skeleton Content */}
        <ProjectSubmissionsSkeleton />
        
        {/* Spinner Overlay */}
        <div className="absolute inset-0 bg-white/60 dark:bg-slate-950/60 backdrop-blur-[2px] z-50 flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <Spinner size="lg" />
            <p className="text-lg font-medium text-gray-900 dark:text-gray-100">Loading submission...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!submission || !project) {
    return <div className="container mx-auto p-8">Submission not found</div>
  }

  const handlePublish = async () => {
    const actualSubmissionId = submissionData?.id || submission?.databaseId;
    
    if (!actualSubmissionId) {
      return;
    }
    
    setIsPublishing(true)
    
    try {
      // First, check if submission is validated
      console.log('Publishing - Current validationStatus:', validationStatus) // Debug log
      
      if (validationStatus === 'validating') {
        toast.info('Waiting for validation', {
          description: 'Your submission is still being validated. Please wait...'
        })
        
        const isValidated = await pollUntilValidated()
        
        if (!isValidated) {
          toast.error('Validation timeout', {
            description: 'The submission is still being validated. Please try again in a few minutes.'
          })
          return
        }
      } else if (validationStatus !== 'validated' && validationStatus !== 'draft') {
        toast.error('Cannot publish', {
          description: `Submission status is "${validationStatus}". Only validated submissions can be published.`
        })
        return
      }
      
      // If status is draft, it means it was already validated (draft is the UI status for validated backend status)
      if (validationStatus === 'draft') {
        console.log('Status is draft, checking if backend is actually validated...')
        const actualStatus = await checkValidationStatus()
        console.log('Actual backend status:', actualStatus)
        
        if (actualStatus !== 'validated') {
          toast.error('Cannot publish', {
            description: `Submission is not yet validated. Current status: "${actualStatus}"`
          })
          return
        }
      }
      
      // Now publish
      const response = await folioApi.publishSubmission2(projectId, actualSubmissionId);
      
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
            <p className="text-sm text-gray-600 dark:text-gray-400">{totalIsolateCount || validIsolateCount} isolates in '{submission.title}' have been published.</p>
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
    } finally {
      setIsPublishing(false)
    }
  }
  
  const handleUnpublish = async () => {
    const actualSubmissionId = submissionData?.id || submission?.databaseId;
    
    if (!actualSubmissionId) {
      return;
    }
    
    try {
      const response = await folioApi.unpublishSubmission2(projectId, actualSubmissionId);
      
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

    const headers = ['Row', 'Field', 'InvalidValue', 'Hint', 'ErrorDescription']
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
          sanitize(err.hint),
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

    if (document.body.contains(link)) {
      document.body.removeChild(link)
    }
  }

  const getPublishButtonTooltip = () => {
    if (isPublishing && validationStatus === 'validating') return "Waiting for validation to complete..."
    if (isPublishing) return "Publishing your submission..."
    if (validationStatus === 'validating') return "Submission is still being validated. Please wait..."
    if (validationStatus !== 'validated') return `Submission status is "${validationStatus}". Only validated submissions can be published.`
    if (!canPublishThisSubmission) return "You don't have permission to publish this submission"
    if (!hasUploadedFastaFiles) return "FASTA files must be uploaded to storage before publishing"
    if (hasValidationErrors) return "Resolve all validation errors before publishing"
    if (hasMissingSequenceData) return "All isolates must include sequence data before publishing"
    if (!validIsolateCount) return "No isolates to publish"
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
              <div 
                className="relative inline-block"
                onMouseEnter={() => setShowPublishTooltip(true)}
                onMouseLeave={() => setShowPublishTooltip(false)}
              >
                <Button 
                  onClick={handlePublish} 
                  disabled={!isPublishable || !canPublishThisSubmission || isPublishing}
                  className="inline-flex items-center rounded-md text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 justify-center bg-green-800 text-gray-50 hover:bg-green-800/90 dark:bg-green-700 dark:text-gray-50 dark:hover:bg-green-700/90 h-10 px-4 py-2"
                >
                  {isPublishing ? (
                    <>
                      <Spinner size="sm" color="white" className="mr-2" />
                      {validationStatus === 'validating' ? 'Validating...' : 'Publishing'}
                    </>
                  ) : validationStatus === 'validating' ? (
                    <>
                      <Spinner size="sm" color="white" className="mr-2" />
                      Validating
                    </>
                  ) : (
                    <>
                      <Rocket className="mr-2 h-4 w-4" />
                      Publish
                    </>
                  )}
                </Button>
                {showPublishTooltip && getPublishButtonTooltip() && (
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 text-sm text-white bg-gray-900 rounded-md whitespace-nowrap z-50 shadow-lg">
                    {getPublishButtonTooltip()}
                    <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                  </div>
                )}
              </div>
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
                  {'Correct'}
                  {/* {isDraft ? 'Eligible for publishing' : 'Published'} */}
                  {formatTabCount(validGridCount ?? undefined)}
                </TabsTrigger>
                <TabsTrigger value="missingFasta">
                  Missing sequence data
                  {formatTabCount(invalidGridCount ?? undefined)}
                </TabsTrigger>
                <TabsTrigger value="errors">
                  Errors
                  {formatTabCount(displayableErrors.length)}
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="valid" className="mt-0 p-6">
              {gridPathogenType ? (
                <PathogenGrid
                  projectId={projectId}
                  pathogenId={project?.info?.pathogenId}
                  submissionId={submissionId}
                  pathogenType={gridPathogenType}
                  publishedOnly={false}
                  
                  showDownload={false}
                  // showRowSelection={true}
                  showRowSelection={false}
                  
                  additionalMust={validIsolateClauses}
                  submissionOnly
                />
              ) : (
                <div className="text-center text-gray-500 dark:text-gray-400 py-8">
                  Pathogen details missing; unable to load isolates grid.
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="missingFasta" className="mt-0 p-6">
              {gridPathogenType ? (
                <PathogenGrid
                  projectId={projectId}
                  pathogenId={project?.info?.pathogenId}
                  submissionId={submissionId}
                  pathogenType={gridPathogenType}
                  publishedOnly={false}

                  showDownload={false}
                  // showRowSelection={true}
                  showRowSelection={false}

                  additionalMust={invalidIsolateClauses}
                  submissionOnly
                />
              ) : (
                <div className="text-center py-12">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Pathogen details missing; unable to load isolates grid.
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
                          <TableHead className="w-[12%]">Row</TableHead>
                          <TableHead className="w-[15%]">Field</TableHead>
                          <TableHead className="w-[15%]">Invalid Value</TableHead>
                          <TableHead className="w-[20%]">Hint</TableHead>
                          <TableHead className="w-[38%]">Error Description</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {displayableErrors.map((error: any, index: number) => (
                          <TableRow key={index}>
                            <TableCell className="font-mono">{error.sampleId}</TableCell>
                            <TableCell className="font-mono">{error.field}</TableCell>
                            <TableCell className="font-mono text-gray-600 dark:text-gray-400">{error.invalidValue}</TableCell>
                            <TableCell className="text-sm text-gray-700 dark:text-gray-300">{error.hint}</TableCell>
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
            <CardTitle className="text-lg font-semibold leading-none tracking-tight">Activity Log</CardTitle>
            <CardDescription className="text-sm text-gray-500 dark:text-gray-400">A complete history of activity in this submission.</CardDescription>
          </CardHeader>
          <CardContent>
            <ActivityLog logEntries={activityLog} loading={activityLogLoading} />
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