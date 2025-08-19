import * as React from 'react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { SectionHeader } from '@/components/custom/SectionHeader'
import { LabeledField } from '@/components/custom/forms/LabeledField'
import { FormActions } from '@/components/custom/FormActions'
import { useFormState } from '@/hooks/useFormState'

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

  const { form, onChange, isDirty, reset } = useFormState<OrgForm>(initial ?? defaultForm, { resyncOnInitialChange: true })
  const handleSave = () => onSave(form)
  const handleReset = () => reset()

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Organisation settings"
        description="Manage your organisation profile and default contact details."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <LabeledField label="Organisation name">
          <Input
            value={form.name}
            onChange={(e) => onChange({ name: e.target.value })}
            placeholder="e.g. Global Health Initiative"
            disabled={saving}
          />
        </LabeledField>

        <LabeledField label="Slug / ID">
          <Input
            value={form.slug}
            onChange={(e) => onChange({ slug: e.target.value })}
            placeholder="e.g. ghi"
            disabled={saving}
          />
        </LabeledField>

        <LabeledField label="Primary contact name">
          <Input
            value={form.contactName}
            onChange={(e) => onChange({ contactName: e.target.value })}
            placeholder="e.g. Dr Jane Doe"
            disabled={saving}
          />
        </LabeledField>

        <LabeledField label="Primary contact email">
          <Input
            type="email"
            value={form.contactEmail}
            onChange={(e) => onChange({ contactEmail: e.target.value })}
            placeholder="jane@example.org"
            disabled={saving}
          />
        </LabeledField>

        <LabeledField label="Region" className="md:col-span-2">
          <Select value={form.region} onValueChange={(v) => onChange({ region: v })}>
            <SelectTrigger className="w-full md:w-80" disabled={saving}>
              <SelectValue placeholder="Select a region" />
            </SelectTrigger>
            <SelectContent>
              {regions.map((r) => (
                <SelectItem key={r} value={r}>{r}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </LabeledField>

        <LabeledField label="Description" className="md:col-span-2">
          <Textarea
            rows={5}
            value={form.description}
            onChange={(e) => onChange({ description: e.target.value })}
            placeholder="Brief description of your organisation..."
            disabled={saving}
          />
        </LabeledField>
      </div>

      <FormActions saving={saving} isDirty={isDirty} onSave={handleSave} onReset={handleReset} />
    </div>
  )
}