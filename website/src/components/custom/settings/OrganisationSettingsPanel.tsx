import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Text } from '@/components/custom'

export type OrgForm = {
  name: string
  slug: string
  region: string
  contactName: string
  contactEmail: string
  description: string
}

const regions = ['Global', 'Africa', 'Americas', 'Asia', 'Europe', 'Oceania']

export interface OrganisationSettingsPanelProps {
  initial?: OrgForm
  saving?: boolean
  onSave: (data: OrgForm) => void
}

export function OrganisationSettingsPanel({
  initial,
  saving = false,
  onSave
}: OrganisationSettingsPanelProps) {
  const defaultForm: OrgForm = {
    name: '',
    slug: '',
    region: '',
    contactName: '',
    contactEmail: '',
    description: '',
  }

  const [baseline, setBaseline] = React.useState<OrgForm>(initial ?? defaultForm)
  const [form, setForm] = React.useState<OrgForm>(initial ?? defaultForm)

  // Update when initial changes (e.g. after first load)
  React.useEffect(() => {
    if (initial) {
      setBaseline(initial)
      setForm(initial)
    }
  }, [initial?.name, initial?.slug, initial?.region, initial?.contactName, initial?.contactEmail, initial?.description])

  const isDirty = React.useMemo(
    () => JSON.stringify(form) !== JSON.stringify(baseline),
    [form, baseline]
  )

  const onChange = (patch: Partial<OrgForm>) => setForm(prev => ({ ...prev, ...patch }))
  const handleSave = () => onSave(form)
  const handleReset = () => setForm(baseline)

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Text as="h3" variant="h3" className="text-gray-900 dark:text-gray-50">Organisation settings</Text>
        <Text as="p" variant="body" className="text-gray-600 dark:text-gray-300">
          Manage your organisation profile and default contact details.
        </Text>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Text as="label" className="text-sm font-medium text-gray-900 dark:text-gray-100">Organisation name</Text>
          <Input
            value={form.name}
            onChange={(e) => onChange({ name: e.target.value })}
            placeholder="e.g. Global Health Initiative"
            disabled={saving}
          />
        </div>

        <div className="space-y-2">
          <Text as="label" className="text-sm font-medium text-gray-900 dark:text-gray-100">Slug / ID</Text>
          <Input
            value={form.slug}
            onChange={(e) => onChange({ slug: e.target.value })}
            placeholder="e.g. ghi"
            disabled={saving}
          />
        </div>

        <div className="space-y-2">
          <Text as="label" className="text-sm font-medium text-gray-900 dark:text-gray-100">Primary contact name</Text>
          <Input
            value={form.contactName}
            onChange={(e) => onChange({ contactName: e.target.value })}
            placeholder="e.g. Dr Jane Doe"
            disabled={saving}
          />
        </div>

        <div className="space-y-2">
          <Text as="label" className="text-sm font-medium text-gray-900 dark:text-gray-100">Primary contact email</Text>
          <Input
            type="email"
            value={form.contactEmail}
            onChange={(e) => onChange({ contactEmail: e.target.value })}
            placeholder="jane@example.org"
            disabled={saving}
          />
        </div>

        <div className="space-y-2 md:col-span-2">
          <Text as="label" className="text-sm font-medium text-gray-900 dark:text-gray-100">Region</Text>
          <Select value={form.region} onValueChange={(v) => onChange({ region: v })}>
            <SelectTrigger className="w-full md:w-80" disabled={saving}>
              <SelectValue placeholder="Select a region" />
            </SelectTrigger>
            <SelectContent>
              {regions.map(r => (
                <SelectItem key={r} value={r}>{r}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2 md:col-span-2">
          <Text as="label" className="text-sm font-medium text-gray-900 dark:text-gray-100">Description</Text>
          <Textarea
            rows={5}
            value={form.description}
            onChange={(e) => onChange({ description: e.target.value })}
            placeholder="Brief description of your organisation..."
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
    </div>
  )
}