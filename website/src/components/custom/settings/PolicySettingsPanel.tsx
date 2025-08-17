import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Switch } from '@/components/ui/switch'
import { Text } from '@/components/custom'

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

  const [baseline, setBaseline] = React.useState<PolicyForm>(initial ?? defaultPolicy)
  const [policy, setPolicy] = React.useState<PolicyForm>(initial ?? defaultPolicy)

  React.useEffect(() => {
    if (initial) {
      setBaseline(initial)
      setPolicy(initial)
    }
  }, [
    initial?.dataAccess?.externalSharing,
    initial?.dataAccess?.embargoDays,
    initial?.privacy?.requireConsent,
    initial?.privacy?.popiaCompliant,
    initial?.retention?.years,
    initial?.qc?.minCoverage,
    initial?.qc?.minPhred,
  ])

  const isDirty = React.useMemo(
    () => JSON.stringify(policy) !== JSON.stringify(baseline),
    [policy, baseline]
  )

  const onChange = (patch: Partial<PolicyForm>) => {
    setPolicy((prev) => ({ ...prev, ...patch }))
  }

  const onChangeNested = <K extends keyof PolicyForm>(key: K, patch: Partial<PolicyForm[K]>) => {
    setPolicy((prev) => ({ ...prev, [key]: { ...prev[key], ...patch } }))
  }

  const handleSave = () => onSave(policy)
  const handleReset = () => setPolicy(baseline)

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <Text as="h3" variant="h3" className="text-gray-900 dark:text-gray-50">Policy settings</Text>
        <Text as="p" variant="body" className="text-gray-600 dark:text-gray-300">
          Configure data access, privacy, retention and minimal QC thresholds for your organisation.
        </Text>
      </div>

      {/* Data Access */}
      <section className="space-y-4">
        <Text as="h4" variant="h4" className="text-gray-900 dark:text-gray-50">Data Access</Text>
        <div className="flex items-center justify-between gap-6 rounded-md border border-gray-200 p-4 dark:border-gray-800">
          <div>
            <div className="text-sm font-medium text-gray-900 dark:text-gray-100">Allow external data sharing</div>
            <div className="text-xs text-gray-600 dark:text-gray-400">Enable sharing with third parties under governance agreements.</div>
          </div>
          <Switch
            checked={policy.dataAccess.externalSharing}
            onCheckedChange={(v) => onChangeNested('dataAccess', { externalSharing: Boolean(v) })}
            disabled={saving}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-900 dark:text-gray-100">Embargo (days)</label>
            <Input
              type="number"
              min={0}
              value={policy.dataAccess.embargoDays}
              onChange={(e) => onChangeNested('dataAccess', { embargoDays: Number(e.target.value) || 0 })}
              className="max-w-xs"
              disabled={saving}
            />
            <p className="text-xs text-gray-500 dark:text-gray-400">Delay before external release after submission approval.</p>
          </div>
        </div>
      </section>

      {/* Privacy */}
      <section className="space-y-4">
        <Text as="h4" variant="h4" className="text-gray-900 dark:text-gray-50">Privacy</Text>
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
            <Checkbox
              checked={policy.privacy.popiaCompliant}
              onCheckedChange={() => {}}
              disabled
            />
            POPIA compliant (enforced)
          </label>
        </div>
      </section>

      {/* Retention */}
      <section className="space-y-4">
        <Text as="h4" variant="h4" className="text-gray-900 dark:text-gray-50">Retention</Text>
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-900 dark:text-gray-100">Retention period</label>
          <Select
            value={String(policy.retention.years)}
            onValueChange={(v) => onChangeNested('retention', { years: Number(v) })}
          >
            <SelectTrigger className="w-40" disabled={saving}>
              <SelectValue placeholder="Select years" />
            </SelectTrigger>
            <SelectContent>
              {retentionYears.map((y) => (
                <SelectItem key={y} value={String(y)}>{y} year{y > 1 ? 's' : ''}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </section>

      {/* QC thresholds */}
      <section className="space-y-4">
        <Text as="h4" variant="h4" className="text-gray-900 dark:text-gray-50">Minimum QC thresholds</Text>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-900 dark:text-gray-100">Coverage (X)</label>
            <Input
              type="number"
              min={0}
              value={policy.qc.minCoverage}
              onChange={(e) => onChangeNested('qc', { minCoverage: Number(e.target.value) || 0 })}
              className="max-w-xs"
              disabled={saving}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-900 dark:text-gray-100">Minimum Phred score</label>
            <Input
              type="number"
              min={0}
              value={policy.qc.minPhred}
              onChange={(e) => onChangeNested('qc', { minPhred: Number(e.target.value) || 0 })}
              className="max-w-xs"
              disabled={saving}
            />
          </div>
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
    </div>
  )
}