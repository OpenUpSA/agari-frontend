import * as React from 'react'
import { DialogShell } from '@/components/custom'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { FileText, Upload, Download, X, Ban } from 'lucide-react'

export interface UploadNewVersionDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  submissionName: string
  onSubmit?: (payload: {
    files?: FileList | null
  }) => void
  submitting?: boolean
}

export function UploadNewVersionDialog({
  open,
  onOpenChange,
  submissionName,
  onSubmit,
  submitting = false,
}: UploadNewVersionDialogProps) {
  const [currentStep, setCurrentStep] = React.useState<'upload' | 'uploading'>('upload')
  const [files, setFiles] = React.useState<FileList | null>(null)
  const [progress, setProgress] = React.useState(0)
  const [isHoveringName, setIsHoveringName] = React.useState(false)

  const reset = () => {
    setCurrentStep('upload')
    setFiles(null)
    setProgress(0)
  }

  const handleCancel = () => {
    if (currentStep === 'uploading') return
    reset()
    onOpenChange(false)
  }

  const handleSubmit = () => {
    setCurrentStep('uploading')

    setProgress(0)
    const interval = setInterval(() => {
      setProgress(prev => {
        const newProgress = prev + 10
        if (newProgress >= 100) {
          clearInterval(interval)
          
          onSubmit?.({ 
            files
          })

          setTimeout(() => {
            reset()
            onOpenChange(false)
          }, 500)
          
          return 100
        }
        return newProgress
      })
    }, 200)
  }

  return (
    <DialogShell
      open={open}
      onOpenChange={(v) => currentStep !== 'uploading' && onOpenChange(v)}
      title={currentStep === 'uploading' ? 'Uploading New Version' : 'Upload New Version'}
      busy={submitting}
      maxWidthClassName="sm:max-w-3xl"
      footer={
        currentStep === 'uploading' ? null : (
          <>
            <Button variant="outline" onClick={handleCancel} disabled={submitting}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!files || files.length === 0 || submitting}
              className="bg-green-800 hover:bg-green-800/90 dark:bg-green-700 dark:hover:bg-green-700/90 text-white flex items-center gap-2"
            >
              <Upload className="h-4 w-4" />
              {submitting ? 'Uploading…' : 'Save Changes'}
            </Button>
          </>
        )
      }
    >
      <div className="flex-1 overflow-y-auto -mx-6 px-6">
        <div className="space-y-6 pb-6">
          {currentStep !== 'uploading' && (
            <div className="py-4 space-y-6">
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
                        
                        // Add existing files first
                        if (files) {
                          Array.from(files).forEach(file => dt.items.add(file))
                        }
                        
                        // Add new valid files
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
                          // Combine with existing files if any
                          const dt = new DataTransfer()
                          if (files) {
                            Array.from(files).forEach(file => dt.items.add(file))
                          }
                          Array.from(e.target.files).forEach(file => dt.items.add(file))
                          setFiles(dt.files)
                          
                          // Reset the input so the same files can be selected again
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
            <div className="px-6 py-8">
              {/* Spinner */}
              <div className="flex justify-center mb-6">
                <div className="w-8 h-8 border-2 border-gray-300 dark:border-gray-600 border-t-gray-900 dark:border-t-gray-100 rounded-full animate-spin"></div>
              </div>

              {/* Progress Text */}
              <div className="text-center mb-6">
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                  Uploading new version...
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Please wait while your files are being processed.
                </p>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div 
                  className="bg-green-600 h-2 rounded-full transition-all duration-300 ease-out"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
            </div>
          )}
        </div>
      </div>
    </DialogShell>
  )
}