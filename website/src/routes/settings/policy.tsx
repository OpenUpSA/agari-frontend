import * as React from 'react'
import axios from 'axios'
import { toast } from 'sonner'
import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery } from '@tanstack/react-query'
import { PolicySettingsPanel, type PolicyForm } from '@/components/custom/settings/PolicySettingsPanel'
import { SettingsSkeleton } from '@/components/custom/settings/SettingsSkeleton'

type PolicyApi = PolicyForm

const fetchPolicy = async (): Promise<PolicyApi> => {
  const res = await axios.get('http://localhost:3001/org/policy')
  return res.data as PolicyApi
}

function PolicySettingsRoute() {
  const policyQuery = useQuery({
    queryKey: ['org', 'policy'],
    queryFn: fetchPolicy,
  })

  const saveMutation = useMutation({
    mutationFn: async (data: PolicyForm) => {
      const res = await axios.patch('http://localhost:3001/org/policy', data, {
        headers: { 'Content-Type': 'application/json' },
      })
      return res.data as PolicyApi
    },
    onSuccess: () => {
      toast.success('Policy settings saved')
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.error || 'Failed to save policy')
    },
  })

  if (policyQuery.isLoading) {
    return <SettingsSkeleton />
  }

  const initial = policyQuery.data

  return (
    <div className="space-y-4">
      <PolicySettingsPanel
        initial={initial}
        saving={saveMutation.isPending}
        onSave={(data) => saveMutation.mutate(data)}
      />
    </div>
  )
}

export const Route = createFileRoute('/settings/policy')({
  component: PolicySettingsRoute,
})