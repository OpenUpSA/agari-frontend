import * as React from 'react'
import { useNavigate } from '@tanstack/react-router'
import { DialogShell } from '@/components/custom'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Spinner } from '@/components/custom/Spinner'
import { FileText, Upload, Download, X, Ban } from 'lucide-react'
import { analysisService, ValidationError } from '@/services/analysisService'
import { useQueryClient } from '@tanstack/react-query'

export interface UploadNewVersionDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  submissionName: string
  projectId: string
  submissionId: string
  studyId: string
  pathogenId?: string
  technology?: string
  genomicFormat?: 'single' | 'multi'
  onSubmit?: (payload: {
    files?: FileList | null
    analysisId?: string
    studyId?: string
    error?: string
  }) => void
  submitting?: boolean
}

export function UploadNewVersionDialog({
  open,
  onOpenChange,
  submissionName,
  projectId,
  submissionId,
  studyId,
  pathogenId,
  technology = 'Unknown',
  genomicFormat = 'multi',
  onSubmit,
  submitting = false,
}: UploadNewVersionDialogProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [currentStep, setCurrentStep] = React.useState<'upload' | 'uploading'>('upload')
  const [files, setFiles] = React.useState<FileList | null>(null)
  const [progress, setProgress] = React.useState(0)
  const [progressStep, setProgressStep] = React.useState('')
  const [isHoveringName, setIsHoveringName] = React.useState(false)
  const [uploading, setUploading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const hasFiles = React.useMemo(() => {
    return files && files.length > 0
  }, [files])

  const reset = () => {
    setCurrentStep('upload')
    setFiles(null)
    setProgress(0)
    setProgressStep('')
    setUploading(false)
    setError(null)
  }

  const handleCancel = () => {
    if (uploading) return
    reset()
    onOpenChange(false)
  }

  const handleSubmit = async () => {
    if (!files || files.length === 0) {
      return
    }

    setCurrentStep('uploading')
    setUploading(true)
    setProgress(0)
    setError(null)

    try {
      const timestamp = new Date().toLocaleString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
      const newName = `${submissionName} (Updated ${timestamp})`

      const result = await analysisService.submitAnalysisMetadata({
        studyId: projectId,
        name: newName,
        files,
        technology: technology || 'Unknown',
        genomicFormat: genomicFormat || 'multi',
        onProgress: (progressValue: number, step: string) => {
          setProgress(progressValue)
          setProgressStep(step)
        },
      })

      if (result.analysisId && result.studyId) {
        onSubmit?.({
          files,
          analysisId: result.analysisId,
          studyId: result.studyId,
        })
        
        navigate({
          to: '/projects/$id/submission/$submissionId',
          params: {
            id: projectId,
            submissionId: result.analysisId
          },
          search: {
            studyId: result.studyId
          }
        })
        
        onOpenChange(false)
        reset()
        return
      }
      
      onOpenChange(false)
      reset()
      navigate({
        to: '/projects/$id/submissions',
        params: { id: projectId }
      })

    } catch (error) {
      console.error('Upload error:', error)
      
      try {
        queryClient.invalidateQueries({ queryKey: ['projects'] })
        queryClient.invalidateQueries({ queryKey: ['user-and-organization'] })
        queryClient.invalidateQueries({ queryKey: ['user-info'] })
        
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('invalidate-user-info'))
        }
      } catch (cleanupError) {
        console.warn('Failed to clean up state after upload error:', cleanupError)
      }
      
      const errorMessage = error instanceof Error ? error.message : 'Upload failed'
      setError(errorMessage)
      
      onSubmit?.({
        files,
        error: errorMessage,
      })
      
      setCurrentStep('upload')
      setUploading(false)
      setProgress(0)
      setProgressStep('')
    }
  }

  return (
    <DialogShell
      open={open}
      onOpenChange={(v) => currentStep !== 'uploading' && onOpenChange(v)}
      title={currentStep === 'uploading' ? 'Adding Files' : 'Add Files to Submission'}
      busy={submitting}
      maxWidthClassName="sm:max-w-3xl"
      footer={
        currentStep === 'uploading' ? null : (
          <>
            <Button variant="outline" onClick={handleCancel} disabled={submitting || uploading}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!files || files.length === 0 || submitting || uploading}
              className="bg-green-800 hover:bg-green-800/90 dark:bg-green-700 dark:hover:bg-green-700/90 text-white flex items-center gap-2"
            >
              <Upload className="h-4 w-4" />
              {submitting || uploading ? 'Uploading…' : 'Add Files'}
            </Button>
          </>
        )
      }
    >
      <div className="flex-1 overflow-y-auto -mx-6 px-6">
        <div className="space-y-6 pb-6">
          {currentStep !== 'uploading' && (
            <div className="py-4 space-y-6">
              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md p-4">
                  <h4 className="text-sm font-semibold text-red-800 dark:text-red-400 mb-2">
                    Error
                  </h4>
                  <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                </div>
              )}
              <div className="space-y-6 pt-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                    Title
                  </label>
                  <div className="relative">
                    <Input
                      value={submissionName}
                      disabled
                      className="flex h-10 w-full rounded-md border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-sm text-gray-500 dark:text-gray-400 cursor-not-allowed"
                      onMouseEnter={() => setIsHoveringName(true)}
                      onMouseLeave={() => setIsHoveringName(false)}
                    />
                    {isHoveringName && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        <Ban className="h-4 w-4 text-gray-400" />
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg flex items-center justify-between">
                  <div className="space-y-1">
                    <h4 className="font-semibold text-gray-900 dark:text-gray-100">Metadata Template</h4>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Download our XLSX template. Please export as a TSV file before uploading.
                    </p>
                  </div>
                  <a 
                    href="#" 
                    download="AGARI_Metadata_Template.xlsx" 
                    className="inline-flex items-center rounded-md text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 justify-center border border-gray-200 bg-white text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:border-gray-800 dark:bg-slate-900 dark:text-gray-400 dark:hover:bg-slate-800 dark:hover:text-gray-50 h-9 rounded-md px-3"
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Download
                  </a>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">Upload Files</label>
                  <div 
                    className="relative border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors border-gray-300 dark:border-gray-600 hover:border-green-500" 
                    onClick={() => document.getElementById('file-upload-input')?.click()}
                    onDragEnter={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                    }}
                    onDragOver={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      e.dataTransfer.dropEffect = 'copy'
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                    }}
                    onDrop={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      
                      const droppedFiles = e.dataTransfer.files
                      if (droppedFiles.length === 0) return
                      
                      const filesArray = Array.from(droppedFiles)
                      const validFiles = filesArray.filter(file => {
                        const name = file.name.toLowerCase()
                        return name.endsWith('.tsv') || name.endsWith('.fasta') || name.endsWith('.fa')
                      })
                      
                      if (validFiles.length > 0) {
                        const dt = new DataTransfer()
                        
                        if (files) {
                          Array.from(files).forEach(file => dt.items.add(file))
                        }
                        
                        validFiles.forEach(file => dt.items.add(file))
                        
                        setFiles(dt.files)
                      }
                    }}
                  >
                    <input
                      id="file-upload-input"
                      type="file"
                      multiple
                      accept=".tsv,.fasta,.fa"
                      onChange={(e) => {
                        if (e.target.files && e.target.files.length > 0) {
                          const dt = new DataTransfer()
                          if (files) {
                            Array.from(files).forEach(file => dt.items.add(file))
                          }
                          Array.from(e.target.files).forEach(file => dt.items.add(file))
                          setFiles(dt.files)
                          
                          e.target.value = ''
                        }
                      }}
                      disabled={submitting}
                      className="sr-only"
                    />
                    <div className="flex flex-col items-center justify-center text-gray-500 dark:text-gray-400">
                      <Upload className="h-12 w-12 mb-3" />
                      <p className="font-semibold text-gray-700 dark:text-gray-300">
                        Drag & drop files or click to browse
                      </p>
                      <p className="text-xs mt-1">
                        Supports .tsv for metadata and .fasta/.fa for sequences.
                      </p>
                    </div>
                  </div>

                  {files && files.length > 0 && (
                    <div className="pt-2 space-y-2">
                      {(() => {
                        const filesArray = Array.from(files)
                        const metadataFiles = filesArray.filter(file => file.name.toLowerCase().endsWith('.tsv'))
                        const sequenceFiles = filesArray.filter(file => 
                          file.name.toLowerCase().endsWith('.fasta') || file.name.toLowerCase().endsWith('.fa')
                        )
                        
                        return (
                          <>
                            {/* Metadata Files */}
                            {metadataFiles.map((file, index) => (
                              <div key={`metadata-${index}`} className="flex items-center justify-between p-3 rounded-lg bg-slate-100 dark:bg-slate-800">
                                <div className="flex items-center gap-3 min-w-0">
                                  <FileText className="h-6 w-6 text-blue-500 flex-shrink-0" />
                                  <div className="min-w-0">
                                    <p className="font-semibold text-sm text-gray-800 dark:text-gray-200">
                                      Metadata File
                                    </p>
                                    <p className="text-xs text-gray-600 dark:text-gray-400 truncate" title={file.name}>
                                      {file.name}
                                    </p>
                                  </div>
                                </div>
                                <button
                                  onClick={() => {
                                    const newFiles = filesArray.filter(f => f !== file)
                                    const dt = new DataTransfer()
                                    newFiles.forEach(f => dt.items.add(f))
                                    setFiles(dt.files.length > 0 ? dt.files : null)
                                  }}
                                  disabled={submitting}
                                  className="inline-flex items-center rounded-md text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 justify-center text-gray-700 dark:text-gray-400 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-gray-50 h-7 w-7 flex-shrink-0"
                                >
                                  <X className="h-4 w-4" />
                                  <span className="sr-only">Remove metadata file</span>
                                </button>
                              </div>
                            ))}
                            
                            {/* Sequence Files (grouped) */}
                            {sequenceFiles.length > 0 && (
                              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-100 dark:bg-slate-800">
                                <div className="flex items-center gap-3 min-w-0">
                                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-dna h-6 w-6 text-green-500 flex-shrink-0">
                                    <path d="m10 16 1.5 1.5"></path>
                                    <path d="m14 8-1.5-1.5"></path>
                                    <path d="M15 2c-1.798 1.998-2.518 3.995-2.807 5.993"></path>
                                    <path d="m16.5 10.5 1 1"></path>
                                    <path d="m17 6-2.891-2.891"></path>
                                    <path d="M2 15c6.667-6 13.333 0 20-6"></path>
                                    <path d="m20 9 .891.891"></path>
                                    <path d="M3.109 14.109 4 15"></path>
                                    <path d="m6.5 12.5 1 1"></path>
                                    <path d="m7 18 2.891 2.891"></path>
                                    <path d="M9 22c1.798-1.998 2.518-3.995 2.807-5.993"></path>
                                  </svg>
                                  <div className="min-w-0">
                                    <p className="font-semibold text-sm text-gray-800 dark:text-gray-200">
                                      Sequence File(s)
                                    </p>
                                    <p className="text-xs text-gray-600 dark:text-gray-400">
                                      {sequenceFiles.length} file(s)
                                    </p>
                                  </div>
                                </div>
                                <button
                                  onClick={() => {
                                    const newFiles = filesArray.filter(file => 
                                      !file.name.toLowerCase().endsWith('.fasta') && 
                                      !file.name.toLowerCase().endsWith('.fa')
                                    )
                                    const dt = new DataTransfer()
                                    newFiles.forEach(f => dt.items.add(f))
                                    setFiles(dt.files.length > 0 ? dt.files : null)
                                  }}
                                  disabled={submitting}
                                  className="inline-flex items-center rounded-md text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 justify-center text-gray-700 dark:text-gray-400 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-gray-50 h-7 w-7 flex-shrink-0"
                                >
                                  <X className="h-4 w-4" />
                                  <span className="sr-only">Remove sequence files</span>
                                </button>
                              </div>
                            )}
                          </>
                        )
                      })()}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {currentStep === 'uploading' && (
            <div className="flex flex-col items-center justify-center h-full min-h-[400px] text-center py-12">
              <Spinner className="h-12 w-12 mb-6" color="secondary" />
              <h3 className="text-xl font-semibold mb-3">Adding files to submission...</h3>
              <p className="text-gray-500 dark:text-gray-400 mb-8">
                Please wait while your files are being uploaded.
              </p>
              <div className="w-full max-w-sm space-y-2">
                <Progress value={progress} className="h-2" />
                <p className="text-xs text-gray-500 dark:text-gray-400">{progressStep}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </DialogShell>
  )
}