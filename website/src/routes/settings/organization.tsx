import * as React from 'react'
import axios from 'axios'
import { toast } from 'sonner'
import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery } from '@tanstack/react-query'
import { OrganisationSettingsPanel, type OrgForm } from '@/components/custom/settings/OrganisationSettingsPanel'
import { SettingsSkeleton } from '@/components/custom/settings/SettingsSkeleton'

type OrgApi = {
  id: string
  name: string
  slug: string
  region: string
  contact: { name: string; email: string }
  description: string
}

const fetchOrg = async (): Promise<OrgApi> => {
  const res = await axios.get('http://localhost:3001/org')
  return res.data as OrgApi
}

function mapApiToForm(api: OrgApi): OrgForm {
  return {
    name: api.name ?? '',
    slug: api.slug ?? '',
    region: api.region ?? '',
    contactName: api.contact?.name ?? '',
    contactEmail: api.contact?.email ?? '',
    description: api.description ?? '',
  }
}

function OrganizationSettingsRoute() {
  const orgQuery = useQuery({
    queryKey: ['org'],
    queryFn: fetchOrg,
  })

  const saveMutation = useMutation({
    mutationFn: async (form: OrgForm) => {
      const payload = {
        name: form.name,
        slug: form.slug,
        region: form.region,
        description: form.description,
        contact: {
          name: form.contactName,
          email: form.contactEmail,
        },
      }
      const res = await axios.patch('http://localhost:3001/org', payload, {
        headers: { 'Content-Type': 'application/json' },
      })
      return res.data as OrgApi
    },
    onSuccess: () => {
      toast.success('Organisation settings saved')
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.error || 'Failed to save settings')
    },
  })

  if (orgQuery.isLoading) {
    return <SettingsSkeleton />
  }

  const initial = orgQuery.data ? mapApiToForm(orgQuery.data) : undefined

  return (
    <div className="space-y-4">
      <OrganisationSettingsPanel
        initial={initial}
        saving={saveMutation.isPending}
        onSave={(data) => saveMutation.mutate(data)}
      />
    </div>
  )
}

export const Route = createFileRoute('/settings/organization')({
  component: OrganizationSettingsRoute,
})