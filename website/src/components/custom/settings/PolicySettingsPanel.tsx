import * as React from 'react'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Switch } from '@/components/ui/switch'
import { SectionHeader } from '@/components/custom/SectionHeader'
import { LabeledField } from '@/components/custom/forms/LabeledField'
import { SettingToggleRow } from '@/components/custom/forms/SettingToggleRow'
import { FormActions } from '@/components/custom/FormActions'
import { useFormState } from '@/hooks/useFormState'

export type PolicyForm = {
  dataAccess: { externalSharing: boolean; embargoDays: number }
  privacy: { requireConsent: boolean; popiaCompliant: boolean }
  retention: { years: number }
  qc: { minCoverage: number; minPhred: number }
}

const retentionYears = [1, 3, 5, 7, 10]

export interface PolicySettingsPanelProps {
  initial?: PolicyForm
  saving?: boolean
  onSave: (data: PolicyForm) => void
}

export function PolicySettingsPanel({
  initial,
  saving = false,
  onSave,
}: PolicySettingsPanelProps) {
  const defaultPolicy: PolicyForm = {
    dataAccess: { externalSharing: false, embargoDays: 0 },
    privacy: { requireConsent: true, popiaCompliant: true },
    retention: { years: 5 },
    qc: { minCoverage: 30, minPhred: 20 },
  }

  const { form: policy, onChange, onChangeNested, isDirty, reset } = useFormState<PolicyForm>(initial ?? defaultPolicy, { resyncOnInitialChange: true })
  const handleSave = () => onSave(policy)
  const handleReset = () => reset()

  return (
    <div className="space-y-8">
      <SectionHeader
        title="Policy settings"
        description="Configure data access, privacy, retention and minimal QC thresholds for your organisation."
      />

      <section className="space-y-4">
        <div className="text-gray-900 dark:text-gray-50 text-xl font-semibold">Data Access</div>
        <SettingToggleRow
          title="Allow external data sharing"
          description="Enable sharing with third parties under governance agreements."
          control={
            <Switch
              checked={policy.dataAccess.externalSharing}
              onCheckedChange={(v) => onChangeNested('dataAccess', { externalSharing: Boolean(v) })}
              disabled={saving}
            />
          }
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <LabeledField label="Embargo (days)">
            <Input
              type="number"
              min={0}
              value={policy.dataAccess.embargoDays}
              onChange={(e) => onChangeNested('dataAccess', { embargoDays: Number(e.target.value) || 0 })}
              className="max-w-xs"
              disabled={saving}
            />
          </LabeledField>
        </div>
      </section>

      <section className="space-y-4">
        <div className="text-gray-900 dark:text-gray-50 text-xl font-semibold">Privacy</div>
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-sm text-gray-900 dark:text-gray-100">
            <Checkbox
              checked={policy.privacy.requireConsent}
              onCheckedChange={(v) => onChangeNested('privacy', { requireConsent: Boolean(v) })}
              disabled={saving}
            />
            Require informed consent
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-900 dark:text-gray-100">
            <Checkbox checked={policy.privacy.popiaCompliant} onCheckedChange={() => {}} disabled />
            POPIA compliant (enforced)
          </label>
        </div>
      </section>

      <section className="space-y-4">
        <div className="text-gray-900 dark:text-gray-50 text-xl font-semibold">Retention</div>
        <LabeledField label="Retention period">
          <Select
            value={String(policy.retention.years)}
            onValueChange={(v) => onChangeNested('retention', { years: Number(v) })}
          >
            <SelectTrigger className="w-40" disabled={saving}>
              <SelectValue placeholder="Select years" />
            </SelectTrigger>
            <SelectContent>
              {retentionYears.map((y) => (
                <SelectItem key={y} value={String(y)}>
                  {y} year{y > 1 ? 's' : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </LabeledField>
      </section>

      <section className="space-y-4">
        <div className="text-gray-900 dark:text-gray-50 text-xl font-semibold">Minimum QC thresholds</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <LabeledField label="Coverage (X)">
            <Input
              type="number"
              min={0}
              value={policy.qc.minCoverage}
              onChange={(e) => onChangeNested('qc', { minCoverage: Number(e.target.value) || 0 })}
              className="max-w-xs"
              disabled={saving}
            />
          </LabeledField>
          <LabeledField label="Minimum Phred score">
            <Input
              type="number"
              min={0}
              value={policy.qc.minPhred}
              onChange={(e) => onChangeNested('qc', { minPhred: Number(e.target.value) || 0 })}
              className="max-w-xs"
              disabled={saving}
            />
          </LabeledField>
        </div>
      </section>

      <FormActions saving={saving} isDirty={isDirty} onSave={handleSave} onReset={handleReset} />
    </div>
  )
}