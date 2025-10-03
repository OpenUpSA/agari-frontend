import * as React from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ChevronRight, FileText, Calendar, User, Upload, AlertCircle, CheckCircle, XCircle, ChevronDown, FileClock, Pencil, Trash2, Download, Rocket, Undo2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { UploadNewVersionDialog } from './UploadNewVersionDialog'
import { DeleteSubmissionDialog } from './DeleteSubmissionDialog'
import { projectService } from '@/services/projectService'
import { useUser } from '@/components/providers/UserProvider'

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
  const [tempTitle, setTempTitle] = React.useState(submission?.title || '')

  React.useEffect(() => {
    if (open && submission?.title) {
      setTempTitle(submission.title)
    }
  }, [open, submission?.title])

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

const PathogenSamplesTab: React.FC<{ data: any[] }> = ({ data }) => (
  <div className="space-y-4">
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>File Name</TableHead>
          <TableHead>File Size</TableHead>
          <TableHead>File Type</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
      </TableBody>
    </Table>
  </div>
)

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
  const [loading, setLoading] = React.useState(true)
  const [submission, setSubmission] = React.useState<any>(null)
  const [project, setProject] = React.useState<any>(null)
  const [studyData, setStudyData] = React.useState<any>(null)
  const [analyses, setAnalyses] = React.useState<any[]>([])
  
  // Dialog states
  const [isTitleDialogOpen, setIsTitleDialogOpen] = React.useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false)
  const [isDeleting, setIsDeleting] = React.useState(false)
  const [isUploading, setIsUploading] = React.useState(false)

  const validSamples = analyses.filter((f: any) => 
    f.fileAccess === 'open' && 
    f.fileMd5sum && 
    f.isolateId && 
    f.validated === true
  )
  const samplesMissingFasta = analyses.filter((f: any) => !f.fileMd5sum || f.fileAccess !== 'open')
  const displayableErrors: any[] = []
  const totalRecords = analyses.length

  const logEntries: LogEntry[] = React.useMemo(() => {
    if (!submission) return []
    
    const userName = currentUser?.name || "System User"
    const userInitials = userName
      .split(' ')
      .map((n: string) => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2)
    
    return [
      {
        id: "1",
        user: userName,
        userInitials: userInitials,
        action: `created this submission with ${totalRecords} records, ${validSamples.length} of which have genomic sequence data.`,
        timestamp: new Date(submission.uploadDate).toLocaleString(),
        details: ""
      }
    ]
  }, [submission, totalRecords, validSamples.length, currentUser])

  const isDraft = submission?.status === 'Draft'
  const isPublishable = validSamples.length > 0
  const canDelete = true

  const defaultTab = React.useMemo(() => {
    if (displayableErrors.length > 0) return 'errors'
    return 'valid'
  }, [displayableErrors.length])

  React.useEffect(() => {
    let retryCount = 0
    const maxRetries = 5
    const retryDelay = 2000

    const fetchSubmissionData = async (): Promise<boolean> => {
      try {
        const projectData = await projectService.getProject(projectId)
        setProject(projectData)
        
        const specificStudyId = searchParams?.studyId
        
        let analysisData = null
        let studyInfo = null
        
        if (specificStudyId) {
          try {
            const directAnalysisResponse = await projectService.getProjectAnalysis(specificStudyId, submissionId)
            if (directAnalysisResponse) {
              analysisData = directAnalysisResponse
              const studies = await projectService.listStudiesForProject(projectId)
              studyInfo = studies.find(s => s.study_id === specificStudyId)
            }
          } catch (error) {
            try {
              const studyAnalyses = await projectService.getStudyAnalyses(specificStudyId)
              const foundAnalysis = studyAnalyses.find((a: any) => 
                a.analysisId === submissionId || a.id === submissionId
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
              const studyAnalyses = await projectService.getStudyAnalyses(study.study_id)
              const foundAnalysis = studyAnalyses.find((a: any) => 
                a.analysisId === submissionId || a.id === submissionId
              )
              
              if (foundAnalysis) {
                analysisData = foundAnalysis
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
        
        const enrichedSubmission = {
          ...analysisData,
          id: submissionId,
          title: analysisData.info?.submittedBy || analysisData.analysisType?.name || 'Untitled Submission',
          status: analysisData.status === 'published' ? 'Published' : 'Draft',
          uploadDate: analysisData.createdAt || new Date().toISOString(),
          studyId: studyInfo?.study_id,
          studyName: studyInfo?.name
        }
        
        setSubmission(enrichedSubmission)
        setStudyData(studyInfo)
        setAnalyses(analysisData.files || [])
        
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
  }, [projectId, submissionId])

  if (loading) {
    return <div className="container mx-auto p-8">Loading...</div>
  }

  if (!submission || !project) {
    return <div className="container mx-auto p-8">Submission not found</div>
  }

  const handlePublish = async () => {
    if (!studyData?.study_id) return
    try {
      await projectService.publishProjectAnalysis(studyData.study_id, submissionId)
      window.location.reload()
    } catch (error) {
    }
  }

  const handleUnpublish = async () => {
    if (!studyData?.study_id) return
    try {
      await projectService.unpublishProjectAnalysis(studyData.study_id, submissionId)
      window.location.reload()
    } catch (error) {
    }
  }

  const handleConfirmDelete = () => {
    setIsDeleting(true)
    
    setTimeout(() => {
      setIsDeleting(false)
      setIsDeleteDialogOpen(false)
    }, 2000)
  }

  const handleUploadSubmit = (payload: { files?: FileList | null }) => {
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

  return (
    <>
      <div className="container mx-auto py-4 px-4 sm:px-4 lg:px-6 space-y-6">
        <div>
          {/* Breadcrumb */}
          <nav className="flex items-center space-x-2 text-sm text-gray-500 mb-4">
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
                  <span>{totalRecords} Records</span>
                </div>
                <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                  <Calendar className="h-4 w-4" />
                  <span>Created: {new Date(submission.uploadDate).toLocaleString()}</span>
                </div>
              </div>
            </div>
            <div className="flex w-full sm:w-auto items-center justify-start sm:justify-end gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline">
                    Edit submission
                    <ChevronDown className="ml-2 h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuItem onSelect={() => setIsEditDialogOpen(true)}>
                    <Upload className="mr-2 h-4 w-4" />
                    Upload new version
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => setIsDeleteDialogOpen(true)}
                    disabled={!canDelete}
                    className="text-red-600 dark:text-red-500 focus:bg-red-50 focus:text-red-700 dark:focus:bg-red-900/40 dark:focus:text-red-400"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete submission
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              {isDraft ? (
                <Button onClick={handlePublish} disabled={!isPublishable} className="inline-flex items-center rounded-md text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 justify-center bg-green-800 text-gray-50 hover:bg-green-800/90 dark:bg-green-700 dark:text-gray-50 dark:hover:bg-green-700/90 h-10 px-4 py-2">
                  <Rocket className="mr-2 h-4 w-4" />
                  Publish {validSamples.length} of {totalRecords} isolates
                </Button>
              ) : (
                <Button variant="outline" onClick={handleUnpublish}>
                  <Undo2 className="mr-2 h-4 w-4" />
                  Unpublish
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <Card>
            <Tabs defaultValue={defaultTab}>
              <div className="border-b border-gray-200 dark:border-gray-800">
                <div className="px-6">
                  <TabsList className="h-auto border-b-0 bg-transparent p-0">
                    <TabsTrigger 
                      value="valid"
                      className="-mb-px inline-flex items-center justify-center whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 data-[state=active]:border-green-800 data-[state=active]:text-green-800 dark:data-[state=active]:border-green-600 dark:data-[state=active]:text-green-600 data-[state=inactive]:border-transparent data-[state=inactive]:text-gray-500 data-[state=inactive]:hover:border-gray-300 data-[state=inactive]:hover:text-gray-700 dark:data-[state=inactive]:text-gray-400 dark:data-[state=inactive]:hover:border-gray-500 dark:data-[state=inactive]:hover:text-gray-300"
                    >
                      {isDraft ? 'Eligible for publishing' : 'Published'} ({validSamples.length})
                    </TabsTrigger>
                    <TabsTrigger 
                      value="missingFasta"
                      className="-mb-px inline-flex items-center justify-center whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 data-[state=active]:border-green-800 data-[state=active]:text-green-800 dark:data-[state=active]:border-green-600 dark:data-[state=active]:text-green-600 data-[state=inactive]:border-transparent data-[state=inactive]:text-gray-500 data-[state=inactive]:hover:border-gray-300 data-[state=inactive]:hover:text-gray-700 dark:data-[state=inactive]:text-gray-400 dark:data-[state=inactive]:hover:border-gray-500 dark:data-[state=inactive]:hover:text-gray-300"
                    >
                      Missing sequence data ({samplesMissingFasta.length})
                    </TabsTrigger>
                    <TabsTrigger 
                      value="errors"
                      className="-mb-px inline-flex items-center justify-center whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 data-[state=active]:border-green-800 data-[state=active]:text-green-800 dark:data-[state=active]:border-green-600 dark:data-[state=active]:text-green-600 data-[state=inactive]:border-transparent data-[state=inactive]:text-gray-500 data-[state=inactive]:hover:border-gray-300 data-[state=inactive]:hover:text-gray-700 dark:data-[state=inactive]:text-gray-400 dark:data-[state=inactive]:hover:border-gray-500 dark:data-[state=inactive]:hover:text-gray-300"
                    >
                      Errors ({displayableErrors.length})
                    </TabsTrigger>
                  </TabsList>
                </div>
              </div>
              
              <div className="p-6">
                <TabsContent value="valid" className="mt-0">
                  <div className="text-center text-gray-500 dark:text-gray-400 py-8">
                    No isolates are eligible for publishing.
                  </div>
                </TabsContent>
                
                <TabsContent value="missingFasta" className="mt-0">
                  <div className="text-center text-gray-500 dark:text-gray-400 py-8">
                    No isolates are missing sequence data.
                  </div>
                </TabsContent>
                
                <TabsContent value="errors" className="mt-0">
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
              </div>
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
      </div>

      <EditTitleDialog
        open={isTitleDialogOpen}
        onOpenChange={setIsTitleDialogOpen}
        submission={submission}
        onSave={handleDataUpdate}
      />

      <UploadNewVersionDialog
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        submissionName={submission.title}
        onSubmit={handleUploadSubmit}
        submitting={isUploading}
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