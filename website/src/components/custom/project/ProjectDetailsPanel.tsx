import * as React from 'react'
import { DialogShell } from '@/components/custom'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { SectionHeader } from '@/components/custom/SectionHeader'
import { LabeledField } from '@/components/custom/forms/LabeledField'
import { FormActions } from '@/components/custom/FormActions'
import { useFormState } from '@/hooks/useFormState'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { ChevronDown, Globe, Shield, ShieldHalf } from 'lucide-react'
import { SharingPolicySelector } from './SharingPolicySection'

const pathogens = ['Cholera', 'COVID-19', 'Malaria', 'Klebsiella Pneumoniae', 'Mpox', 'Tuberculosis']

export type ProjectDetailsForm = {
  name: string
  description: string
  status: 'draft' | 'active' | 'archived'
  owner: string
  pathogen: string
  sharingPolicy: 'public' | 'semi-private' | 'private'
}

export interface ProjectDetailsPanelProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  projectId: string
  initial?: ProjectDetailsForm
  saving?: boolean
  onSave: (data: ProjectDetailsForm) => void
}

const defaultForm: ProjectDetailsForm = {
  name: '',
  description: '',
  status: 'draft',
  owner: '',
  pathogen: '',
  sharingPolicy: 'semi-private',
}

const ProgressBar: React.FC<{ currentStep: number }> = ({ currentStep }) => {
  return (
    <div className="w-full flex gap-2 mb-8">
      <div className="flex-1 bg-green-800 dark:bg-green-700 rounded-full h-2"></div>
      <div className={`flex-1 rounded-full h-2 ${currentStep === 2 ? 'bg-green-800 dark:bg-green-700' : 'bg-gray-200'}`}></div>
    </div>
  )
}

export function ProjectDetailsPanel({
  open,
  onOpenChange,
  projectId,
  initial,
  saving = false,
  onSave
}: ProjectDetailsPanelProps) {
  const [currentStep, setCurrentStep] = React.useState(1)
  const { form, onChange, isDirty, reset } = useFormState<ProjectDetailsForm>(
    { ...defaultForm, ...initial }, 
    { resyncOnInitialChange: true }
  )

  const handleCancel = () => {
    if (saving) return
    reset()
    setCurrentStep(1)
    onOpenChange(false)
  }

  const handleNext = () => setCurrentStep(2)
  const handleBack = () => setCurrentStep(1)
  const handleCreateProject = () => onSave(form)

  const isStep1Valid = form.name.trim() !== '' && form.pathogen !== ''

  return (
    <DialogShell
      open={open}
      onOpenChange={(v) => !saving && onOpenChange(v)}
      title="Create a New Project"
      busy={saving}
      maxWidthClassName="sm:max-w-[800px]"
      footer={
        <>
          {currentStep === 1 && (
            <Button variant="outline" onClick={handleCancel} disabled={saving}>
              Cancel
            </Button>
          )}
          {currentStep > 1 && (
            <Button variant="outline" onClick={handleBack} disabled={saving}>
              Back
            </Button>
          )}
          {currentStep === 1 ? (
            <Button
              onClick={handleNext}
              disabled={!isStep1Valid}
              className="bg-green-800 hover:bg-green-800/90 dark:bg-green-700 dark:hover:bg-green-700/90 text-white"
            >
              Next
            </Button>
          ) : (
            <Button
              onClick={handleCreateProject}
              disabled={saving}
              className="bg-green-800 hover:bg-green-800/90 dark:bg-green-700 dark:hover:bg-green-700/90 text-white"
            >
              {saving ? 'Creating…' : 'Create Project'}
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-6">
        <ProgressBar currentStep={currentStep} />
        
        {currentStep === 1 && (
          <div className="space-y-6">
            <div className="space-y-1">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Project Details</h3>
            </div>
            
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  Project Name
                </label>
                <Input
                  value={form.name}
                  onChange={(e) => onChange({ name: e.target.value })}
                  placeholder="e.g., West African Cholera Surveillance"
                  disabled={saving}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  Pathogen
                </label>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="w-full justify-between font-normal" disabled={saving}>
                      {form.pathogen || <span className="text-gray-500 dark:text-gray-400">Select a pathogen</span>}
                      <ChevronDown className="h-4 w-4 opacity-50" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-[var(--radix-dropdown-menu-trigger-width)]">
                    {pathogens.map(pathogen => (
                      <DropdownMenuItem 
                        key={pathogen} 
                        onSelect={() => onChange({ pathogen })}
                      >
                        {pathogen}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  Description
                </label>
                <Textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) => onChange({ description: e.target.value })}
                  placeholder="Provide a brief description of your project."
                  disabled={saving}
                />
              </div>
            </div>
          </div>
        )}

        {currentStep === 2 && (
          <div className="space-y-6">
            <div className="space-y-1">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Sharing Policy</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">Control who can access this project's data.</p>
            </div>
            
            <SharingPolicySelector
              value={form.sharingPolicy}
              onChange={(policy) => onChange({ sharingPolicy: policy })}
              disabled={saving}
              showRecommended={true}
            />
          </div>
        )}
      </div>
    </DialogShell>
  )
}