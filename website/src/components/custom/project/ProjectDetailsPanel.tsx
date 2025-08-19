import * as React from 'react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { SectionHeader } from '@/components/custom/SectionHeader'
import { LabeledField } from '@/components/custom/forms/LabeledField'
import { FormActions } from '@/components/custom/FormActions'
import { useFormState } from '@/hooks/useFormState'

export type ProjectDetailsForm = {
  name: string
  description: string
  status: 'draft' | 'active' | 'archived'
  owner: string
}

export interface ProjectDetailsPanelProps {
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
}

export function ProjectDetailsPanel({
  projectId,
  initial,
  saving = false,
  onSave
}: ProjectDetailsPanelProps) {
  const { form, onChange, isDirty, reset } = useFormState<ProjectDetailsForm>(initial ?? defaultForm, { resyncOnInitialChange: true })
  const handleSave = () => onSave(form)
  const handleReset = () => reset()

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Project details"
        description={<>View and edit metadata for project <span className="font-mono">{projectId}</span>.</>}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <LabeledField label="Project name">
          <Input
            value={form.name}
            onChange={(e) => onChange({ name: e.target.value })}
            placeholder="e.g. Cholera Surveillance 2025"
            disabled={saving}
          />
        </LabeledField>

        <LabeledField label="Status">
          <Select value={form.status} onValueChange={(v) => onChange({ status: v as ProjectDetailsForm['status'] })}>
            <SelectTrigger className="w-full md:w-64" disabled={saving}>
              <SelectValue placeholder="Select status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
            </SelectContent>
          </Select>
        </LabeledField>

        <LabeledField label="Owner" className="md:col-span-2">
          <Input
            value={form.owner}
            onChange={(e) => onChange({ owner: e.target.value })}
            placeholder="e.g. Dr Jane Doe"
            disabled={saving}
          />
        </LabeledField>

        <LabeledField label="Description" className="md:col-span-2">
          <Textarea
            rows={6}
            value={form.description}
            onChange={(e) => onChange({ description: e.target.value })}
            placeholder="Brief description of the project..."
            disabled={saving}
          />
        </LabeledField>
      </div>

      <FormActions saving={saving} isDirty={isDirty} onSave={handleSave} onReset={handleReset} />

      <div className="text-xs text-gray-500 dark:text-gray-400">
        TODO: Wire to mock-service (GET /projects/:id, PATCH /projects/:id) with React Query.
      </div>
    </div>
  )
}