import * as React from 'react'
import { DialogShell } from '@/components/custom'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Progress } from '@/components/ui/progress'
import { Spinner } from '@/components/custom/Spinner'
import { FileText, Upload, Download, X, Files, File } from 'lucide-react'

export interface NewUploadDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  projectId: string
  onSubmit?: (payload: {
    name: string
    notes?: string
    technology: string
    files?: FileList | null
    genomicFormat?: 'single' | 'multi'
  }) => void
  submitting?: boolean
}

const technologies = ['Illumina', 'Oxford Nanopore', 'PacBio', 'Unknown']

const ProgressBar: React.FC<{ currentStep: 1 | 2 | 'uploading' }> = ({ currentStep }) => {
  return (
    <div className="flex items-center w-full space-x-4">
      <div className="h-2 flex-1 rounded-md transition-colors duration-300 bg-green-800 dark:bg-green-700"></div>
      <div className={`h-2 flex-1 rounded-md transition-colors duration-300 ${currentStep === 2 || currentStep === 'uploading' ? 'bg-green-800 dark:bg-green-700' : 'bg-gray-200'}`}></div>
    </div>
  )
}

export function NewUploadDialog({
  open,
  onOpenChange,
  projectId,
  onSubmit,
  submitting = false,
}: NewUploadDialogProps) {
  const [currentStep, setCurrentStep] = React.useState<1 | 2 | 'uploading'>(1)
  const [genomicFormat, setGenomicFormat] = React.useState<'single' | 'multi' | ''>('')
  const [name, setName] = React.useState('')
  const [notes, setNotes] = React.useState('')
  const [technology, setTechnology] = React.useState('Unknown')
  const [files, setFiles] = React.useState<FileList | null>(null)
  const [progress, setProgress] = React.useState(0)

  const reset = () => {
    setCurrentStep(1)
    setGenomicFormat('')
    setName('')
    setNotes('')
    setTechnology('Unknown')
    setFiles(null)
    setProgress(0)
  }

  const handleCancel = () => {
    if (currentStep === 'uploading') return
    reset()
    onOpenChange(false)
  }

  const handleNext = () => setCurrentStep(2)
  const handleBack = () => setCurrentStep(1)

  const handleSubmit = () => {
    if (!name.trim() || !genomicFormat) return
    
    setCurrentStep('uploading')

    setProgress(0)
    const interval = setInterval(() => {
      setProgress(prev => {
        const newProgress = prev + 10
        if (newProgress >= 100) {
          clearInterval(interval)
          
          onSubmit?.({ 
            name: name.trim(), 
            notes: notes.trim() || undefined, 
            technology, 
            files,
            genomicFormat: genomicFormat as 'single' | 'multi'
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

  const isStep1Valid = genomicFormat !== ''

  return (
    <DialogShell
      open={open}
      onOpenChange={(v) => currentStep !== 'uploading' && onOpenChange(v)}
      title={currentStep === 'uploading' ? 'Creating Submission' : 'New Submission'}
      busy={submitting}
      maxWidthClassName="sm:max-w-[750px]"
      footer={
        currentStep === 'uploading' ? null : (
          <>
            {currentStep === 1 ? (
              <>
                <Button variant="outline" onClick={handleCancel} disabled={submitting}>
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
                <Button variant="outline" onClick={handleBack} disabled={submitting}>
                  Back
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={!name.trim() || submitting}
                  className="bg-green-800 hover:bg-green-800/90 dark:bg-green-700 dark:hover:bg-green-700/90 text-white flex items-center gap-2"
                >
                  <Upload className="h-4 w-4" />
                  {submitting ? 'Creating…' : 'Create Submission'}
                </Button>
              </>
            )}
          </>
        )
      }
    >
      <div className="space-y-6">
        {currentStep !== 'uploading' && (
          <div className="space-y-6 min-h-[420px]">
            <ProgressBar currentStep={currentStep} />
            
            {currentStep === 1 && (
              <div className="space-y-8 pt-6">
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Genomic Information Format</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">How is your genomic sequence data formatted?</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                  <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70" htmlFor="submission-title">Title</label>
                  <Input
                    id="submission-title"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Q1 2024 Cholera Samples"
                    disabled={submitting}
                    className="flex h-10 w-full rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-gray-900 dark:text-gray-50 file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-gray-500 dark:placeholder:text-gray-400 focus-visible:bg-slate-50 dark:focus-visible:bg-slate-200 dark:focus-visible:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                  />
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
                  <div className="relative border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors border-gray-300 dark:border-gray-600 hover:border-green-500"onClick={() => document.getElementById('file-upload-input')?.click()}>
                    <input
                      id="file-upload-input"
                      type="file"
                      multiple
                      accept=".tsv,.fasta,.fa"
                      onChange={(e) => setFiles(e.target.files)}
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
                    <div className="pt-2 space-y-3">
                      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                            <FileText className="h-4 w-4 text-green-600 dark:text-green-400" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900 dark:text-gray-100">
                              Sequence File(s)
                            </p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                              {files.length} file(s)
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setFiles(null)}
                          disabled={submitting}
                          className="h-8 w-8 p-0 hover:bg-gray-200 dark:hover:bg-gray-700"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {currentStep === 'uploading' && (
          <div className="flex flex-col items-center justify-center min-h-[400px] text-center py-12">
            <div className="mb-8">
              <div className="w-12 h-12 border-2 border-gray-200 rounded-full relative">
                <div className="absolute inset-0 border-2 border-transparent border-t-gray-800 rounded-full transform rotate-[30deg]"></div>
              </div>
            </div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
              Uploading and processing...
            </h3>
            <p className="text-gray-500 dark:text-gray-400 mb-8">
              Please wait while your files are being processed.
            </p>
            <div className="w-full max-w-md">
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div 
                  className="bg-green-600 h-3 rounded-full transition-all duration-300 ease-out"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DialogShell>
  )
}