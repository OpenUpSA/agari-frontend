import * as React from 'react'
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
  const [tempTitle, setTempTitle] = React.useState(submission.title)

  React.useEffect(() => {
    if (open) {
      setTempTitle(submission.title)
    }
  }, [open, submission.title])

  const handleSaveTitle = () => {
    if (!tempTitle.trim()) return
    console.log('Saving title:', tempTitle)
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

function SubmissionDetailPage({ projectId, submissionId }: SubmissionDetailPageProps) {
  const [activeTab, setActiveTab] = React.useState<'eligible' | 'missing' | 'errors'>('eligible')
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false)
  const [isTitleDialogOpen, setIsTitleDialogOpen] = React.useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false)
  const [isDeleting, setIsDeleting] = React.useState(false)
  const [isUploading, setIsUploading] = React.useState(false)
  
  // Mock data - matches prototype structure
  const submission = {
    id: submissionId,
    title: 'Demo Submission',
    status: 'Draft' as const,
    uploadDate: '2025-09-16T12:19:35.000Z',
    projectId: projectId,
    sampleCount: 2
  }

  const project = { title: 'Agari Project' }
  const canDelete = true

  const submissionData = {
    name: submission.title,
    submissionId: submission.id,
    status: submission.status,
    recordCount: 2,
    createdDate: "9/16/2025, 12:19:35 PM",
    eligibleCount: 0,
    missingDataCount: 2,
    errorCount: 0
  }

  const validSamples: any[] = []
  const samplesMissingFasta = [
    { isolateId: 'SAMPLE_001', id: '1' },
    { isolateId: 'SAMPLE_002', id: '2' }
  ]
  const displayableErrors: any[] = []
  const totalRecords = validSamples.length + samplesMissingFasta.length

  const logEntries: LogEntry[] = [
    {
      id: "1",
      user: "Max Theiler",
      userInitials: "MT", 
      action: "created this submission with 2 records, 0 of which have genomic sequence data.",
      timestamp: "9/16/2025, 12:19:35 PM",
      details: ""
    }
  ]

  const isDraft = submission.status === 'Draft'
  const isPublishable = validSamples.length > 0

  const defaultTab = React.useMemo(() => {
    if (displayableErrors.length > 0) return 'errors'
    return 'valid'
  }, [displayableErrors])

  const handlePublish = () => {
    console.log('Publishing submission')
  }

  const handleUnpublish = () => {
    console.log('Unpublishing submission')
  }

  const handleConfirmDelete = () => {
    setIsDeleting(true)
    console.log('Deleting submission')
    
    // Simulate deletion process
    setTimeout(() => {
      setIsDeleting(false)
      setIsDeleteDialogOpen(false)
      // Navigate away or refresh data
    }, 2000)
  }

  const handleUploadSubmit = (payload: { files?: FileList | null }) => {
    console.log('Upload submitted:', payload)
    setIsEditDialogOpen(false)
    handleDataUpdate()
  }

  const handleDownloadErrors = () => {
    console.log('Downloading errors')
  }

  const handleDataUpdate = () => {
    console.log('Data updated')
  }

  const PathogenSamplesTab: React.FC<{ data: any[] }> = ({ data }) => (
    <div className="space-y-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Isolate ID</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((sample, index) => (
            <TableRow key={index}>
              <TableCell className="font-mono">{sample.isolateId}</TableCell>
              <TableCell>Missing sequence data</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )

  const ActivityLog: React.FC<{ logEntries: LogEntry[] }> = ({ logEntries }) => (
    <div className="space-y-4">
      {logEntries.map((entry) => (
        <div key={entry.id} className="flex space-x-3">
          <div className="flex-shrink-0">
            <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
              <span className="text-xs font-medium text-gray-600">
                {entry.userInitials}
              </span>
            </div>
          </div>
          <div className="flex-1 space-y-1">
            <div className="text-sm">
              <span className="font-medium text-gray-900">{entry.user}</span>
              <span className="text-gray-700"> {entry.action}</span>
            </div>
            <div className="text-xs text-gray-500">
              {entry.timestamp}
            </div>
          </div>
        </div>
      ))}
    </div>
  )

  return (
    <>
      <div className="container mx-auto p-4 sm:px-2 lg:p-8 space-y-6">
        <div>
          {/* Breadcrumb */}
          <nav className="flex items-center space-x-2 text-sm text-gray-500 mb-4">
            <span className="hover:text-gray-700 cursor-pointer">Projects</span>
            <ChevronRight className="h-4 w-4" />
            <span className="hover:text-gray-700 cursor-pointer">{project.title}</span>
            <ChevronRight className="h-4 w-4" />
            <span className="text-gray-900 font-medium">{submission.title}</span>
          </nav>

          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
            <div className="group relative">
              <button onClick={() => setIsTitleDialogOpen(true)} className="text-left">
                <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">{submission.title}</h1>
              </button>
              <Pencil className="absolute -right-8 top-2 h-5 w-5 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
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
                  <FileClock className="h-4 w-4" />
                  <span className="font-medium text-gray-900 dark:text-gray-50">
                    Created: {new Date(submission.uploadDate).toLocaleString()}
                  </span>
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
                <Button onClick={handlePublish} disabled={!isPublishable}>
                  <Rocket className="mr-2 h-4 w-4" />
                  Publish {validSamples.length} of {totalRecords} isolates
                </Button>
              ) : (
                <Button variant="secondary" onClick={handleUnpublish}>
                  <Undo2 className="mr-2 h-4 w-4" />
                  Unpublish
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <Card className="overflow-hidden">
            <Tabs defaultValue={defaultTab}>
              <div className="border-b border-gray-200 dark:border-gray-800">
                <div className="px-6">
                  <div className="flex space-x-8">
                    <button 
                      onClick={() => setActiveTab('eligible')}
                      className={`py-4 border-b-2 font-medium text-sm ${
                        activeTab === 'eligible' 
                          ? 'border-green-800 text-green-800' 
                          : 'border-transparent text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      Eligible for publishing ({validSamples.length})
                    </button>
                    <button 
                      onClick={() => setActiveTab('missing')}
                      className={`py-4 border-b-2 font-medium text-sm ${
                        activeTab === 'missing' 
                          ? 'border-green-800 text-green-800' 
                          : 'border-transparent text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      Missing sequence data ({samplesMissingFasta.length})
                    </button>
                    <button 
                      onClick={() => setActiveTab('errors')}
                      className={`py-4 border-b-2 font-medium text-sm ${
                        activeTab === 'errors' 
                          ? 'border-green-800 text-green-800' 
                          : 'border-transparent text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      Errors ({displayableErrors.length})
                    </button>
                  </div>
                </div>
              </div>
              
              <div className="p-6">
                {activeTab === 'eligible' && (
                  <>
                    {validSamples.length > 0 ? (
                      <PathogenSamplesTab data={validSamples} />
                    ) : (
                      <div className="text-center text-gray-500 py-12">
                        No isolates are eligible for publishing.
                      </div>
                    )}
                  </>
                )}
                
                {activeTab === 'missing' && (
                  <>
                    {samplesMissingFasta.length > 0 ? (
                      <PathogenSamplesTab data={samplesMissingFasta} />
                    ) : (
                      <div className="text-center text-gray-500 py-12">
                        No isolates are missing sequence data.
                      </div>
                    )}
                  </>
                )}
                
                {activeTab === 'errors' && (
                  <>
                    {displayableErrors.length > 0 ? (
                      <div className="space-y-4">
                        <div className="flex justify-end">
                          <Button variant="outline" size="sm" className="flex items-center gap-2">
                            <Download className="h-4 w-4" />
                            Download Errors
                          </Button>
                        </div>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="w-1/3">Isolate ID / Row</TableHead>
                              <TableHead className="w-2/3">Error Description</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {displayableErrors.map((error, index) => (
                              <TableRow key={index}>
                                <TableCell className="font-mono">{error.sampleId}</TableCell>
                                <TableCell className="text-red-600">{error.errorDescription}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    ) : (
                      <div className="text-center text-gray-500 py-12">
                        No errors found in this submission.
                      </div>
                    )}
                  </>
                )}
              </div>
            </Tabs>
          </Card>
          
          <Card id="log">
            <CardHeader>
              <CardTitle>Log</CardTitle>
              <CardDescription>A complete history of this submission.</CardDescription>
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