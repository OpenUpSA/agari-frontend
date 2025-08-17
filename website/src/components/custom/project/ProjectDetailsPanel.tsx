import * as React from 'react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Text } from '@/components/custom'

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
  const [baseline, setBaseline] = React.useState<ProjectDetailsForm>(initial ?? defaultForm)
  const [form, setForm] = React.useState<ProjectDetailsForm>(initial ?? defaultForm)

  React.useEffect(() => {
    if (initial) {
      setBaseline(initial)
      setForm(initial)
    }
  }, [initial?.name, initial?.description, initial?.status, initial?.owner])

  const isDirty = React.useMemo(
    () => JSON.stringify(form) !== JSON.stringify(baseline),
    [form, baseline]
  )

  const onChange = (patch: Partial<ProjectDetailsForm>) => setForm(prev => ({ ...prev, ...patch }))
  const handleSave = () => onSave(form)
  const handleReset = () => setForm(baseline)

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Text as="h3" variant="h3" className="text-gray-900 dark:text-gray-50">Project details</Text>
        <Text as="p" variant="body" className="text-gray-600 dark:text-gray-300">
          View and edit metadata for project <span className="font-mono">{projectId}</span>.
        </Text>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Text as="label" className="text-sm font-medium text-gray-900 dark:text-gray-100">Project name</Text>
          <Input
            value={form.name}
            onChange={(e) => onChange({ name: e.target.value })}
            placeholder="e.g. Cholera Surveillance 2025"
            disabled={saving}
          />
        </div>

        <div className="space-y-2">
          <Text as="label" className="text-sm font-medium text-gray-900 dark:text-gray-100">Status</Text>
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
        </div>

        <div className="space-y-2 md:col-span-2">
          <Text as="label" className="text-sm font-medium text-gray-900 dark:text-gray-100">Owner</Text>
          <Input
            value={form.owner}
            onChange={(e) => onChange({ owner: e.target.value })}
            placeholder="e.g. Dr Jane Doe"
            disabled={saving}
          />
        </div>

        <div className="space-y-2 md:col-span-2">
          <Text as="label" className="text-sm font-medium text-gray-900 dark:text-gray-100">Description</Text>
          <Textarea
            rows={6}
            value={form.description}
            onChange={(e) => onChange({ description: e.target.value })}
            placeholder="Brief description of the project..."
            disabled={saving}
          />
        </div>
      </div>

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
        TODO: Wire to mock-service (GET /projects/:id, PATCH /projects/:id) with React Query.
      </div>
    </div>
  )
}