import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { NewUploadDialog } from '@/components/custom/project/submissions/NewUploadDialog'
import { Package, Plus, FileText, ChevronDown } from 'lucide-react'
import { usePermissions } from '@/hooks/usePermissions'
import { toast } from 'sonner'
import { ProjectSubmissionsPanelSkeleton, ProjectSubmissionsPanelEmptySkeleton } from './ProjectSubmissionsPanelSkeleton'

export type SubmissionRow = {
  id: string
  analysisId?: string
  name: string
  technology: string
  createdAt: string
  modifiedBy?: string
  status: 'processing' | 'ready' | 'failed' | 'published' | 'draft'
  fileCount?: number
  totalFiles?: number
  error?: string
}

type PolicyType = {
  icon: React.ComponentType<{ className?: string }>
  title: string
  description: string
}

export interface ProjectSubmissionsPanelProps {
  projectId: string
  projectOrgId?: string
  pathogenId?: string
  rows?: SubmissionRow[]
  loading?: boolean
  policy?: PolicyType
  onUpload?: (payload: { 
    name?: string;
    notes?: string; 
    technology?: string;
    files?: FileList | null; 
    genomicFormat?: 'single' | 'multi'; 
    analysisId?: string; 
    studyId?: string;
    error?: string;
  }) => void
  onViewData?: (submissionId: string) => void
  onDownloadDetails?: (submissionId: string) => void
  onPublishedDetails?: (submissionId: string) => void
  onViewSubmission?: (submissionId: string) => void
  onRefresh?: () => void
}

export function ProjectSubmissionsPanel({
  projectId,
  projectOrgId,
  pathogenId,
  rows = [],
  loading = false,
  policy,
  onUpload,
  onViewData,
  onDownloadDetails,
  onPublishedDetails,
  onViewSubmission,
  onRefresh,
}: ProjectSubmissionsPanelProps) {
  const permissions = usePermissions()
  const [uploadDialogOpen, setUploadDialogOpen] = React.useState(false)
  const [sortBy, setSortBy] = React.useState('Last Modified')
  const [hoveredSubmission, setHoveredSubmission] = React.useState<string | null>(null)
  const [sortDropdownOpen, setSortDropdownOpen] = React.useState(false)

  const canCreateSubmission = permissions.canCreateSubmission(projectId, projectOrgId)

  // TODO: user id linked to submission so can filter for RBAC

  const handleUploadComplete = (payload: { 
    name?: string;
    notes?: string; 
    technology?: string;
    files?: FileList | null; 
    genomicFormat?: 'single' | 'multi'; 
    analysisId?: string;
    studyId?: string;
    error?: string;
    errorTitle?: string;
  }) => {
    onUpload?.(payload as any)
    
    if (payload.error) {
      toast.error(payload.errorTitle || 'Upload Failed', {
        description: payload.error,
      })
      return
    }
    // UAT SUBM-02: confirm the create, as the submission page does.
    toast.success('Submission successful - created as a draft.')
    setUploadDialogOpen(false)
    
    if (payload.analysisId) {
      onRefresh?.()
    }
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

  const sortedRows = React.useMemo(() => {
    if (!rows.length) return rows

    const filteredRows = rows.filter(row => {
      
      const dateValue = row.createdAt || (row as any).created_at;
      const date = new Date(dateValue);
      if (isNaN(date.getTime())) {
        return false;
      }
      
      const nameValue = row.name || (row as any).submission_name;
      if (!nameValue || nameValue.trim() === '') {
        return false;
      }
      
      return true
    })

    const sorted = [...filteredRows].sort((a, b) => {
      const dateValueA = a.createdAt || (a as any).created_at;
      const dateValueB = b.createdAt || (b as any).created_at;
      const dateA = new Date(dateValueA).getTime()
      const dateB = new Date(dateValueB).getTime()

      if (sortBy === 'Last Modified') {
        return dateB - dateA
      } else if (sortBy === 'Date Created') {
        return dateA - dateB
      }
      
      return 0
    })

    return sorted
  }, [rows, sortBy])

  if (loading) {
    return <ProjectSubmissionsPanelSkeleton />
  }

  return (
    <div className="space-y-6">
      {policy && (
        <div className="flex items-start gap-4 p-4 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800">
          <policy.icon className="h-6 w-6 text-gray-700 dark:text-gray-300 flex-shrink-0 mt-1" />
          <div>
            <h3 className="font-semibold text-base text-slate-900 dark:text-slate-50">
              {policy.title}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {policy.description}
            </p>
          </div>
        </div>
      )}
      
      <div className="border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-slate-900 w-full"
           style={{ marginLeft: 0, marginRight: 0 }}>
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
            
            {canCreateSubmission && (
              <Button 
                onClick={() => setUploadDialogOpen(true)}
                disabled={loading}
                className="inline-flex items-center rounded-md text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 justify-center bg-green-800 text-gray-50 hover:bg-green-800/90 dark:bg-green-700 dark:text-gray-50 dark:hover:bg-green-700/90 h-10 px-4 py-2"
              >
                <Plus className="mr-2 h-4 w-4" />
                New Submission
              </Button>
            )}
          </div>
        </div>

        {sortedRows.length > 0 ? (
          <div className="p-6 space-y-4">
            {sortedRows.map((submission, index) => (
              <div 
                key={submission.id || `submission-${index}`} 
                className="border border-gray-200 dark:border-gray-800 rounded-lg p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                onClick={() => {
                  onViewSubmission?.(submission.id)
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-900 dark:text-gray-50 truncate mb-1">
                      {submission.name || (submission as any).submission_name || 'Untitled Submission'}
                    </h4>
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      Last modified by {submission.modifiedBy || 'Unknown'} on{' '}
                      {(() => {
                        const dateValue = submission.createdAt || (submission as any).created_at;
                        const date = new Date(dateValue);
                        return isNaN(date.getTime()) ? 'Invalid Date' : date.toLocaleDateString('en-US', {
                          month: 'numeric',
                          day: 'numeric', 
                          year: 'numeric'
                        });
                      })()}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <div
                        onMouseEnter={() => setHoveredSubmission(`${submission.id}-status`)}
                        onMouseLeave={() => setHoveredSubmission(null)}
                      >
                        <Badge status={submission.status || 'draft'} />
                        {hoveredSubmission === `${submission.id}-status` && (
                          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 text-xs text-white bg-gray-900 rounded-md whitespace-nowrap z-10">
                            {(submission.status || 'draft') === 'published' 
                              ? `${submission.fileCount || (submission as any).file_count || 0} published` 
                              : `${submission.fileCount || (submission as any).file_count || 0} eligible for publishing`
                            }
                           <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-3 border-r-3 border-t-3 border-transparent border-t-gray-900"></div>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                      <FileText className="h-4 w-4" />
                      <span>{submission.fileCount || (submission as any).file_count || 0} / {submission.totalFiles || (submission as any).file_count || 0}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6">
            <div className="flex flex-col items-center justify-center h-48 border-2 border-dashed border-gray-300 rounded-lg bg-slate-50 dark:bg-slate-900/50">
              <Package className="h-10 w-10 text-gray-400 mb-3" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">No submissions yet</h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {canCreateSubmission 
                  ? "Create a submission to begin uploading data to this project."
                  : "No submissions available to view."}
              </p>
            </div>
          </div>
        )}
      </div>

      {canCreateSubmission && (
        <NewUploadDialog
          open={uploadDialogOpen}
          onOpenChange={setUploadDialogOpen}
          projectId={projectId}
          pathogenId={pathogenId}
          onSubmit={handleUploadComplete}
          submitting={loading}
        />
      )}
    </div>
  )
}
