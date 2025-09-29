import axios from 'axios'
import { toast } from 'sonner'
import { useMutation, useQuery } from '@tanstack/react-query'
import { OrganisationSettingsPanel, type OrgForm } from '@/components/custom/settings/OrganisationSettingsPanel'
import { SettingsSkeleton } from '@/components/custom/settings/SettingsSkeleton'
import { EmptyState } from '@/components/custom/EmptyState'
import { InlineLoading } from '@/components/custom/empty/InlineLoading'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'

type OrgApi = {
  id: string
  name: string
  slug: string
  region: string
  contact: { name: string; email: string }
  description: string
}

const fetchOrg = async (): Promise<OrgApi> => {
  return {
    id: "1",
    name: "NICD South Africa",
    slug: "nicd",
    region: "South Africa", 
    contact: { name: "Admin", email: "admin@yourorg.com" },
    description: "Organization description"
  }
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

export function SettingsOrganizationScreen() {
  const orgQuery = useQuery({
    queryKey: ['org'],
    queryFn: fetchOrg,
    retry: 1, // Only retry once
    staleTime: 5 * 60 * 1000, // Consider data fresh for 5 minutes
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
      const res = await axios.patch('http://localhost:3000/org', payload, {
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
    return (
      <div className="min-h-screen bg-neutral-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">Settings</h1>
            <InlineLoading>Loading organization settings…</InlineLoading>
          </div>
          <SettingsSkeleton />
        </div>
      </div>
    )
  }

  if (orgQuery.isError) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">Settings</h1>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Unable to load organization settings.
            </p>
          </div>
          
          <EmptyState
            title="Failed to load settings"
            description="Unable to connect to the organization settings service. Please check your connection and try again."
            icon={<AlertTriangle className="h-8 w-8" />}
            action={
              <Button 
                onClick={() => orgQuery.refetch()} 
                variant="outline"
                className="mt-2"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Retry
              </Button>
            }
          />
        </div>
      </div>
    )
  }

  const initial = orgQuery.data ? mapApiToForm(orgQuery.data) : undefined
  const orgName = orgQuery.data?.name
  
  return (
    <div className="min-h-screen bg-neutral-50">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">Settings</h1>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Manage settings for {orgName}.
          </p>
        </div>
        
        <OrganisationSettingsPanel
          initial={initial}
          saving={saveMutation.isPending}
          onSave={(data) => saveMutation.mutate(data)}
        />
      </div>
    </div>
  )
}