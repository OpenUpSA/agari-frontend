import * as React from 'react'
import { useNavigate } from '@tanstack/react-router'
import { DialogShell } from '@/components/custom'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Spinner } from '@/components/custom/Spinner'
import { FileText, Upload, Download, X, Files, File } from 'lucide-react'
import { folioApi } from '@/utils/apiClient'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { analysisService, ValidationError } from '@/services/analysisService'
import { pathogenService } from '@/services/pathogenService'

export interface NewUploadDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  projectId: string
  pathogenId?: string
  isOverwrite?: boolean
  submissionName?: string
  submissionId?: string
  studyId?: string
  technology?: string
  genomicFormat?: 'single' | 'multi'
  onSubmit?: (payload: {
    name?: string
    files?: FileList | null
    analysisId?: string
    studyId?: string
    error?: string
  }) => void
  submitting?: boolean
}

const ProgressBar: React.FC<{ currentStep: 1 | 2 | 'uploading' }> = ({ currentStep }) => {
  return (
    <div className="flex items-center w-full space-x-4">
      <div className="h-2 flex-1 rounded-md transition-colors duration-300 bg-green-800 dark:bg-green-700"></div>
      <div
        className={`h-2 flex-1 rounded-md transition-colors duration-300 ${
          currentStep === 2 || currentStep === 'uploading'
            ? 'bg-green-800 dark:bg-green-700'
            : 'bg-gray-200 dark:bg-gray-700'
        }`}
      ></div>
    </div>
  )
}

export function NewUploadDialog({
  open,
  onOpenChange,
  projectId,
  pathogenId,
  isOverwrite = false,
  submissionName = '',
  submissionId,
  studyId,
  technology = 'Unknown',
  genomicFormat: initialGenomicFormat = 'multi',
  onSubmit,
  submitting = false,
}: NewUploadDialogProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [currentStep, setCurrentStep] = React.useState<1 | 2 | 'uploading'>(1)
  const [genomicFormat, setGenomicFormat] = React.useState<'single' | 'multi' | ''>(
    isOverwrite ? initialGenomicFormat : ''
  )
  const [title, setTitle] = React.useState(submissionName)
  const [files, setFiles] = React.useState<FileList | null>(null)
  const [progress, setProgress] = React.useState(0)
  const [progressStep, setProgressStep] = React.useState('')
  const [uploading, setUploading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [validationErrors, setValidationErrors] = React.useState<Array<{ field: string; message: string }>>([])
  const [titleError, setTitleError] = React.useState<string | null>(null)
  const [fileError, setFileError] = React.useState<string | null>(null)

  const { data: pathogens } = useQuery({
    queryKey: ['pathogens'],
    queryFn: async () => {
      return pathogenService.getPathogens()
    },
    staleTime: 30 * 60 * 1000,
  })

  const getMalariaSchemaType = (): 'human' | 'vector' | undefined => {
    if (!pathogenId || !pathogens) {
      return undefined
    }
  
    let pathogen = pathogens.find(p => p.id === pathogenId)
    
    if (!pathogen) {
      pathogen = pathogens.find(p => p.name === pathogenId)
    }
    
    if (!pathogen) {
      return undefined
    }
    
    if (pathogen.name === 'Malaria - Human') {
      return 'human'
    }
    if (pathogen.name === 'Malaria - Vector') {
      return 'vector'
    }
    
    return undefined
  }

  const getTemplateForPathogenName = (name: string | undefined) => {
    if (!name) return null
    
    const pathogenTemplateMap: Record<string, string> = {
      'cholera': 'cholera',
      'mpox': 'mpox',
      'klebsiella': 'klebsiella_pneumoniae',
      'klebsiella_pneumoniae': 'klebsiella_pneumoniae',
      'klebsiella pneumoniae': 'klebsiella_pneumoniae',
      'covid-19': 'SARS-CoV-2_template_2',
      'covid19': 'SARS-CoV-2_template_2',
      'sars-cov-2': 'SARS-CoV-2_template_2',
      'malaria_human': 'malaria_human_template',
      'malaria-human': 'malaria_human_template',
      'malaria human': 'malaria_human_template',
      'malaria - human': 'malaria_human_template',
      'malaria_vector': 'malaria_vector_template',
      'malaria-vector': 'malaria_vector_template',
      'malaria vector': 'malaria_vector_template',
      'malaria - vector': 'malaria_vector_template',
    }
    
    const templateName = pathogenTemplateMap[name.toLowerCase()]
    if (!templateName) return null
    
    if (templateName === 'malaria_human_template' || templateName === 'malaria_vector_template' || templateName === 'SARS-CoV-2_template_2') {
      return [{
        url: `/templates/${templateName}.xlsx`,
        filename: `${templateName}.xlsx`
      }]
    }
    
    return [{
      url: `/templates/${templateName}_metadata_template.xlsx`,
      filename: `${templateName}_metadata_template.xlsx`
    }]
  }
  
  const templates = getTemplateForPathogenName(pathogenId)
  const templateUrl = templates?.[0]?.url
  const templateFilename = templates?.[0]?.filename || 'metadata_template.xlsx'

  const hasTsvFile = React.useMemo(() => {
    if (!files) return false
    return Array.from(files).some(file => file.name.toLowerCase().endsWith('.tsv'))
    }, [files])

    const hasFastaFiles = React.useMemo(() => {
    if (!files) return false
    return Array.from(files).some(file => {
      const name = file.name.toLowerCase()
      return name.endsWith('.fasta') || name.endsWith('.fa')
    })
  }, [files])

  const reset = () => {
    setCurrentStep(1)
    setGenomicFormat(isOverwrite ? initialGenomicFormat : '')
    setTitle(isOverwrite ? submissionName : '')
    setFiles(null)
    setProgress(0)
    setProgressStep('')
    setUploading(false)
    setError(null)
    setValidationErrors([])
    setTitleError(null)
    setFileError(null)
  }

  React.useEffect(() => {
    if (open) {
      setGenomicFormat(isOverwrite ? initialGenomicFormat : '')
      setTitle(isOverwrite ? submissionName : '')
    }
  }, [open, isOverwrite, initialGenomicFormat, submissionName])

  const handleCancel = () => {
    if (uploading) return
    reset()
    onOpenChange(false)
  }

  const handleNext = () => setCurrentStep(2)
  const handleBack = () => setCurrentStep(1)

  const handleSubmit = async () => {
    if (!title.trim()) {
      setTitleError('Title is required')
      return
    }

    if (!hasTsvFile) {
      setFileError('At least one TSV file is required')
      return
    }

    if (!hasFastaFiles) {
      setFileError('At least one FASTA file (.fasta or .fa) is required')
      return
    }
    
    setCurrentStep('uploading')
    setUploading(true)
    setProgress(0)
    setError(null)
    setValidationErrors([])
    setTitleError(null)
    setFileError(null)
  
    try {
      const malariaSchemaType = getMalariaSchemaType()
      
      const result = await analysisService.submitAnalysisMetadata({
        studyId: projectId,
        name: title.trim(),
        files: files!,
        technology: technology || 'Unknown',
        genomicFormat: genomicFormat as 'single' | 'multi',
        malariaSchemaType: malariaSchemaType,
        onProgress: (progressValue: number, step: string) => {
          setProgress(progressValue)
          setProgressStep(step)
        },
      })
  
      if (result.analysisId && result.studyId) {
        onSubmit?.({
          name: title.trim(),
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
      
      if (error instanceof ValidationError) {
        console.error('Validation errors:', error.fieldErrors)
        setValidationErrors(error.fieldErrors)
      } else {
        const userFriendlyError = 'There was an error with your submission. Please try again later.'
        
        onSubmit?.({
          files,
          error: userFriendlyError,
        })
      }
      
      setCurrentStep(2)
      setUploading(false)
      setProgress(0)
      setProgressStep('')
    }
  }

  const isStep1Valid = genomicFormat !== ''

  const dialogTitle = React.useMemo(() => {
    if (currentStep === 'uploading') {
      return isOverwrite ? 'Overwriting Submission' : 'Creating Submission'
    }
    return isOverwrite ? 'Overwrite Submission' : 'New Submission'
  }, [currentStep, isOverwrite])

  const submitButtonText = React.useMemo(() => {
    if (submitting || uploading) return 'Uploading…'
    return isOverwrite ? 'Save Changes' : 'Create Submission'
  }, [submitting, uploading, isOverwrite])

  const addFilesToState = (newFiles: File[]) => {
    const currentFilesArray = files ? Array.from(files) : []
    const currentTsvFiles = currentFilesArray.filter(f => f.name.toLowerCase().endsWith('.tsv'))
    const newTsvFiles = newFiles.filter(f => f.name.toLowerCase().endsWith('.tsv'))
    
    if (currentTsvFiles.length + newTsvFiles.length > 1) {
      setFileError('Only one TSV file is allowed. Please remove the existing TSV file before adding a new one.')
      return
    }
    
    const dt = new DataTransfer()
    currentFilesArray.forEach(file => dt.items.add(file))
    newFiles.forEach(file => dt.items.add(file))
    setFiles(dt.files)
    setFileError(null)
    setValidationErrors([])
  }

  return (
    <DialogShell
      open={open}
      onOpenChange={(v) => currentStep !== 'uploading' && onOpenChange(v)}
      title={dialogTitle}
      busy={submitting}
      maxWidthClassName="sm:max-w-3xl"
      footer={
        currentStep === 'uploading' ? null : (
          <>
            {currentStep === 1 ? (
              <>
                <Button variant="outline" onClick={handleCancel} disabled={submitting || uploading}>
                  Cancel
                </Button>
                <Button
                  onClick={handleNext}
                  disabled={!isStep1Valid}
                  className="bg-green-800 hover:bg-green-800/90 dark:bg-green-700 dark:hover:bg-green-700/90 text-white"
                >
                  Next
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" onClick={handleBack} disabled={submitting || uploading}>
                  Back
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={submitting || uploading}
                  className="bg-green-800 hover:bg-green-800/90 dark:bg-green-700 dark:hover:bg-green-700/90 text-white flex items-center gap-2"
                >
                  <Upload className="h-4 w-4" />
                  {submitButtonText}
              </Button>
              </>
            )}
          </>
        )
      }
    >
      <div className="overflow-y-auto -mx-6 px-6" style={{ maxHeight: 'calc(85vh - 200px)' }}>
        <div className="space-y-6 pb-6">
          {currentStep !== 'uploading' && (
            <div className="py-4">
              <ProgressBar currentStep={currentStep} />
            </div>
          )}

          {currentStep === 2 && validationErrors.length > 0 && (
            <div className="pb-4">
              <div className="bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md p-4">
                <div className="flex items-start justify-between mb-2">
                  <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    Validation Errors ({validationErrors.length})
                  </h4>
                  <button
                    onClick={() => setValidationErrors([])}
                    className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-sm text-gray-700 dark:text-gray-300 mb-2">
                  Please fix the following errors in your TSV file:
                </p>
                <div className="space-y-1">
                  {validationErrors.map((error, index) => (
                    <div key={index} className="text-xs text-gray-900 dark:text-gray-100 flex items-start gap-2">
                      <span className="font-mono bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded whitespace-nowrap">
                        {error.field}
                      </span>
                      <span>{error.message}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className={currentStep === 'uploading' ? 'py-4' : 'space-y-6'}>
            {currentStep === 1 && (
              <div className="space-y-6 pt-6">
                <div className="space-y-1">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Genomic Information Format</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">How is your genomic sequence data formatted?</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div
                    onClick={() => setGenomicFormat('single')}
                    className={`relative flex flex-col p-4 rounded-lg border-2 cursor-pointer transition-colors h-full ${
                      genomicFormat === 'single'
                        ? 'border-green-700 bg-green-50/50 dark:bg-green-900/20'
                        : 'border-gray-300 dark:border-gray-700 hover:border-gray-400 dark:hover:border-gray-500'
                    }`}
                  >
                    <Files className="h-6 w-6 text-gray-700 dark:text-gray-300 flex-shrink-0 mb-3" />
                    <h3 className="font-semibold text-base mb-1">Single Genome FASTAs</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      One or more FASTA files, one genome per FASTA file. (e.g. bacterial genomes)
                    </p>
                  </div>

                  <div
                    onClick={() => setGenomicFormat('multi')}
                    className={`relative flex flex-col p-4 rounded-lg border-2 cursor-pointer transition-colors h-full ${
                      genomicFormat === 'multi'
                        ? 'border-green-700 bg-green-50/50 dark:bg-green-900/20'
                        : 'border-gray-300 dark:border-gray-700 hover:border-gray-400 dark:hover:border-gray-500'
                    }`}
                  >
                    <File className="h-6 w-6 text-gray-700 dark:text-gray-300 flex-shrink-0 mb-3" />
                    <h3 className="font-semibold text-base mb-1">Multi-genome FASTAs</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Multiple genomes per file, one genome per record. (e.g. viral genomes)
                    </p>
                  </div>
                </div>
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-6 pt-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70" htmlFor="submission-title">
                    Title
                  </label>
                  <Input
                    id="submission-title"
                    value={title}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                      setTitle(e.target.value)
                      if (e.target.value.trim()) {
                        setTitleError(null)
                      }
                    }}
                    placeholder="e.g. Q1 2024 Cholera Samples"
                    disabled={submitting || uploading}
                    className={`flex h-10 w-full rounded-md border ${titleError ? 'border-red-500' : 'border-gray-200 dark:border-gray-800'} bg-white dark:bg-slate-900 px-3 py-2 text-sm text-gray-900 dark:text-gray-50 placeholder:text-gray-500 dark:placeholder:text-gray-400 focus-visible:bg-slate-50 dark:focus-visible:bg-slate-200 dark:focus-visible:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50`}
                  />
                  {titleError && (
                    <p className="text-sm text-red-500">{titleError}</p>
                  )}
                </div>

                <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg flex items-center justify-between">
                  <div className="space-y-1">
                    <h4 className="font-semibold text-gray-900 dark:text-gray-100">Metadata Template</h4>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Download our XLSX template. Please export as a TSV file before uploading.
                    </p>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    disabled={!templateUrl}
                    onClick={() => {
                      if (templates && templates[0]) {
                        const template = templates[0]
                        const link = document.createElement('a')
                        link.href = template.url
                        link.download = template.filename
                        document.body.appendChild(link)
                        link.click()
                        document.body.removeChild(link)
                      }
                    }}
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Download
                  </Button>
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
                        addFilesToState(validFiles)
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
                          addFilesToState(Array.from(e.target.files))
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
                        One TSV file required. Multiple FASTA/FA files allowed.
                      </p>
                    </div>
                  </div>

                  {fileError && (
                    <p className="text-sm text-red-500 mt-2">{fileError}</p>
                  )}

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
                                    setFileError(null)
                                    setValidationErrors([])
                                  }}
                                  disabled={submitting}
                                  className="inline-flex items-center rounded-md text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 justify-center text-gray-700 dark:text-gray-400 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-gray-50 h-7 w-7 flex-shrink-0"
                                >
                                  <X className="h-4 w-4" />
                                  <span className="sr-only">Remove metadata file</span>
                                </button>
                              </div>
                            ))}
                            
                            {sequenceFiles.map((file, index) => (
                              <div key={`sequence-${index}`} className="flex items-center justify-between p-3 rounded-lg bg-slate-100 dark:bg-slate-800">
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
                                      Sequence File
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
                                    setValidationErrors([])
                                  }}
                                  disabled={submitting}
                                  className="inline-flex items-center rounded-md text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 justify-center text-gray-700 dark:text-gray-400 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-gray-50 h-7 w-7 flex-shrink-0"
                                >
                                  <X className="h-4 w-4" />
                                  <span className="sr-only">Remove sequence file</span>
                                </button>
                              </div>
                            ))}
                          </>
                        )
                      })()}
                    </div>
                  )}
                </div>
              </div>
            )}

            {currentStep === 'uploading' && (
              <div className="flex flex-col items-center justify-center h-full min-h-[400px] text-center py-12">
                <Spinner className="h-12 w-12 mb-6" color="secondary" />
                <h3 className="text-xl font-semibold mb-3">
                  {isOverwrite ? 'Overwriting submission...' : 'Uploading and processing...'}
                </h3>
                <p className="text-gray-500 dark:text-gray-400 mb-8">
                  Please wait while your files are being processed.
                </p>
                <div className="w-full max-w-sm space-y-2">
                  <Progress value={progress} className="h-2" />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </DialogShell>
  )
}
