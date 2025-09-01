import * as React from 'react'
import { Button } from '@/components/ui/button'
import { NewUploadDialog } from '@/components/custom/project/submissions/NewUploadDialog'
import { Package, Plus, FileText, ChevronDown } from 'lucide-react'

export type SubmissionRow = {
  id: string
  name: string
  technology: string
  createdAt: string
  modifiedBy?: string
  status: 'processing' | 'ready' | 'failed' | 'published'
  fileCount?: number
  totalFiles?: number
}

export interface ProjectSubmissionsPanelProps {
  projectId: string
  rows?: SubmissionRow[]
  loading?: boolean
  onUpload?: (payload: { name: string; notes?: string; technology: string; files?: FileList | null; genomicFormat?: 'single' | 'multi' }) => void
  onViewData?: (submissionId: string) => void
  onDownloadDetails?: (submissionId: string) => void
  onPublishedDetails?: (submissionId: string) => void
}

export function ProjectSubmissionsPanel({
  projectId,
  rows = [],
  loading = false,
  onUpload,
  onViewData,
  onDownloadDetails,
  onPublishedDetails,
}: ProjectSubmissionsPanelProps) {
  const [uploadDialogOpen, setUploadDialogOpen] = React.useState(false)
  const [sortBy, setSortBy] = React.useState('Last Modified')
  const [hoveredSubmission, setHoveredSubmission] = React.useState<string | null>(null)
  const [sortDropdownOpen, setSortDropdownOpen] = React.useState(false)

  const handleUploadComplete = (payload: { name: string; notes?: string; technology: string; files?: FileList | null; genomicFormat?: 'single' | 'multi' }) => {
    onUpload?.(payload)
    setUploadDialogOpen(false)
  }

  const handleSortSelect = (option: string) => {
    setSortBy(option)
    setSortDropdownOpen(false)
  }

  React.useEffect(() => {
    const handleClickOutside = () => setSortDropdownOpen(false)
    if (sortDropdownOpen) {
      document.addEventListener('click', handleClickOutside)
      return () => document.removeEventListener('click', handleClickOutside)
    }
  }, [sortDropdownOpen])

  return (
    <div className="space-y-6">
      <div className="border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-slate-900">
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-800">
          <h3 className="text-2xl font-semibold leading-none tracking-tight text-gray-900 dark:text-gray-100">Submissions</h3>
          
          <div className="flex items-center gap-4">
            <div className="relative">
              <button 
                type="button" 
                className="flex h-10 min-w-[200px] items-center justify-between rounded-md border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900 ring-offset-white placeholder:text-gray-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-800 dark:bg-slate-900 dark:text-gray-400 dark:hover:bg-slate-800 dark:hover:text-gray-50 dark:ring-offset-gray-950 dark:placeholder:text-gray-400"
                onClick={(e) => {
                  e.stopPropagation()
                  setSortDropdownOpen(!sortDropdownOpen)
                }}
              >
                <span className="truncate">Sort by: {sortBy}</span>
                <ChevronDown className="ml-2 h-4 w-4 opacity-50 flex-shrink-0" />
              </button>
              
              {sortDropdownOpen && (
                <div className="absolute top-full left-0 mt-1 w-full min-w-[200px] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg z-20">
                  <div className="py-1">
                    <button
                      onClick={() => handleSortSelect('Last Modified')}
                      className={`w-full text-left px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center ${
                        sortBy === 'Last Modified' ? 'text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-gray-700' : 'text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      {sortBy === 'Last Modified' && <span className="mr-2">✓</span>}
                      <span className={sortBy !== 'Last Modified' ? 'ml-6' : ''}>Sort by: Last Modified</span>
                    </button>
                    <button
                      onClick={() => handleSortSelect('Date Created')}
                      className={`w-full text-left px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center ${
                        sortBy === 'Date Created' ? 'text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-gray-700' : 'text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      {sortBy === 'Date Created' && <span className="mr-2">✓</span>}
                      <span className={sortBy !== 'Date Created' ? 'ml-6' : ''}>Sort by: Date Created</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
            
            <Button 
              onClick={() => setUploadDialogOpen(true)}
              disabled={loading}
              className="inline-flex items-center rounded-md text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 justify-center bg-green-800 text-gray-50 hover:bg-green-800/90 dark:bg-green-700 dark:text-gray-50 dark:hover:bg-green-700/90 h-10 px-4 py-2"
            >
              <Plus className="mr-2 h-4 w-4" />
              New Submission
            </Button>
          </div>
        </div>

        {rows.length > 0 ? (
          <div className="p-6 space-y-4">
            {rows.map((submission) => (
              <div key={submission.id} className="border border-gray-200 dark:border-gray-800 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-900 dark:text-gray-50 truncate mb-1">
                      {submission.name}
                    </h4>
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      Last modified by {submission.modifiedBy || 'Unknown'} on{' '}
                      {new Date(submission.createdAt).toLocaleDateString('en-US', {
                        month: 'numeric',
                        day: 'numeric', 
                        year: 'numeric'
                      })}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <div
                        onMouseEnter={() => setHoveredSubmission(`${submission.id}-status`)}
                        onMouseLeave={() => setHoveredSubmission(null)}
                      >
                        <StatusBadge status={submission.status} />
                        {hoveredSubmission === `${submission.id}-status` && (
                          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 text-xs text-white bg-gray-900 rounded-md whitespace-nowrap z-10">
                            {submission.status === 'published' 
                              ? `${submission.fileCount || 0} published` 
                              : '0 eligible for publishing'
                            }
                           <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-3 border-r-3 border-t-3 border-transparent border-t-gray-900"></div>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                      <FileText className="h-4 w-4" />
                      <span>{submission.fileCount || 0} / {submission.totalFiles || 0}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="w-10 h-10 mb-3 text-gray-400 dark:text-gray-500">
              <Package className="w-full h-full" />
            </div>
            <h3 className="text-xl font-medium text-gray-900 dark:text-gray-100 mb-2">No submissions yet</h3>
            <p className="text-gray-500 dark:text-gray-400 text-center max-w-md">
              Create a submission to begin uploading data to this project.
            </p>
          </div>
        )}
      </div>

      <NewUploadDialog
        open={uploadDialogOpen}
        onOpenChange={setUploadDialogOpen}
        projectId={projectId}
        onSubmit={handleUploadComplete}
        submitting={loading}
      />
    </div>
  )
}

function StatusBadge({ status }: { status: SubmissionRow['status'] }) {
  const isDraft = status !== 'published'
  
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
      isDraft 
        ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200'
        : 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200'
    }`}>
      {isDraft ? (
        <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
          <path d="M16 22h2a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v3" />
          <path d="M14 2v4a2 2 0 0 0 2 2h4" />
          <circle cx="8" cy="16" r="6" />
          <path d="M9.5 17.5 8 16.25V14" />
        </svg>
      ) : (
        <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <path d="m9 11 3 3L22 4" />
        </svg>
      )}
      {isDraft ? 'Draft' : 'Published'}
    </span>
  )
}