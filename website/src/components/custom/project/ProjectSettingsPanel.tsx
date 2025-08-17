import * as React from 'react'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { Text } from '@/components/custom'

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
  const [baseline, setBaseline] = React.useState<ProjectSettingsForm>(initial ?? defaultForm)
  const [form, setForm] = React.useState<ProjectSettingsForm>(initial ?? defaultForm)

  React.useEffect(() => {
    if (initial) {
      setBaseline(initial)
      setForm(initial)
    }
  }, [initial?.allowUploads, initial?.requireApproval, initial?.notifyOnUpload])

  const isDirty = React.useMemo(
    () => JSON.stringify(form) !== JSON.stringify(baseline),
    [form, baseline]
  )

  const onChange = (patch: Partial<ProjectSettingsForm>) => setForm(prev => ({ ...prev, ...patch }))
  const handleSave = () => onSave(form)
  const handleReset = () => setForm(baseline)

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <Text as="h3" variant="h3" className="text-gray-900 dark:text-gray-50">Project settings</Text>
        <Text as="p" variant="body" className="text-gray-600 dark:text-gray-300">
          Configure upload and approval preferences for project <span className="font-mono">{projectId}</span>.
        </Text>
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between rounded-md border border-gray-200 p-4 dark:border-gray-800">
          <div>
            <div className="text-sm font-medium text-gray-900 dark:text-gray-100">Allow uploads</div>
            <div className="text-xs text-gray-600 dark:text-gray-400">Enable team members to upload new submissions.</div>
          </div>
          <Switch
            checked={form.allowUploads}
            onCheckedChange={(v) => onChange({ allowUploads: Boolean(v) })}
            disabled={saving}
          />
        </div>

        <div className="flex items-center justify-between rounded-md border border-gray-200 p-4 dark:border-gray-800">
          <div>
            <div className="text-sm font-medium text-gray-900 dark:text-gray-100">Require approval</div>
            <div className="text-xs text-gray-600 dark:text-gray-400">New submissions require review before publishing.</div>
          </div>
          <Switch
            checked={form.requireApproval}
            onCheckedChange={(v) => onChange({ requireApproval: Boolean(v) })}
            disabled={saving}
          />
        </div>

        <div className="flex items-center justify-between rounded-md border border-gray-200 p-4 dark:border-gray-800">
          <div>
            <div className="text-sm font-medium text-gray-900 dark:text-gray-100">Notify on upload</div>
            <div className="text-xs text-gray-600 dark:text-gray-400">Send notifications to project owners on upload.</div>
          </div>
          <Switch
            checked={form.notifyOnUpload}
            onCheckedChange={(v) => onChange({ notifyOnUpload: Boolean(v) })}
            disabled={saving}
          />
        </div>
      </section>

      <div className="flex items-center gap-3">
        <Button
          disabled={!isDirty || saving}
          className="bg-[#348f41] hover:bg-[#2a7334] text-white disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={handleSave}
        >
          {saving ? 'Saving…' : 'Save changes'}
        </Button>
        <Button variant="outline" disabled={!isDirty || saving} onClick={handleReset}>Reset</Button>
      </div>

      <div className="text-xs text-gray-500 dark:text-gray-400">
        TODO: Wire to mock-service (GET /projects/:id/settings, PATCH /projects/:id/settings) or fold into /projects/:id as appropriate.
      </div>
    </div>
  )
}