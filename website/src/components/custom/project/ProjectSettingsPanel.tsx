import * as React from 'react'
import { Switch } from '@/components/ui/switch'
import { SectionHeader } from '@/components/custom/SectionHeader'
import { SettingToggleRow } from '@/components/custom/forms/SettingToggleRow'
import { FormActions } from '@/components/custom/FormActions'
import { useFormState } from '@/hooks/useFormState'

export type ProjectSettingsForm = {
  allowUploads: boolean
  requireApproval: boolean
  notifyOnUpload: boolean
}

export interface ProjectSettingsPanelProps {
  projectId: string
  initial?: ProjectSettingsForm
  saving?: boolean
  onSave: (data: ProjectSettingsForm) => void
}

const defaultForm: ProjectSettingsForm = {
  allowUploads: true,
  requireApproval: true,
  notifyOnUpload: true,
}

export function ProjectSettingsPanel({
  projectId,
  initial,
  saving = false,
  onSave
}: ProjectSettingsPanelProps) {
  const { form, onChange, isDirty, reset } = useFormState<ProjectSettingsForm>(initial ?? defaultForm, { resyncOnInitialChange: true })
  const handleSave = () => onSave(form)
  const handleReset = () => reset()

  return (
    <div className="space-y-8">
      <SectionHeader
        title="Project settings"
        description={<>Configure upload and approval preferences for project <span className="font-mono">{projectId}</span>.</>}
      />

      <section className="space-y-4">
        <SettingToggleRow
          title="Allow uploads"
          description="Enable team members to upload new submissions."
          control={
            <Switch
              checked={form.allowUploads}
              onCheckedChange={(v) => onChange({ allowUploads: Boolean(v) })}
              disabled={saving}
            />
          }
        />
        <SettingToggleRow
          title="Require approval"
          description="New submissions require review before publishing."
          control={
            <Switch
              checked={form.requireApproval}
              onCheckedChange={(v) => onChange({ requireApproval: Boolean(v) })}
              disabled={saving}
            />
          }
        />
        <SettingToggleRow
          title="Notify on upload"
          description="Send notifications to project owners on upload."
          control={
            <Switch
              checked={form.notifyOnUpload}
              onCheckedChange={(v) => onChange({ notifyOnUpload: Boolean(v) })}
              disabled={saving}
            />
          }
        />
      </section>

      <FormActions saving={saving} isDirty={isDirty} onSave={handleSave} onReset={handleReset} />

      <div className="text-xs text-gray-500 dark:text-gray-400">
        TODO: Wire to mock-service (GET /projects/:id/settings, PATCH /projects/:id/settings) or fold into /projects/:id as appropriate.
      </div>
    </div>
  )
}