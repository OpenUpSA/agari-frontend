import { toast } from 'sonner'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { SettingsSkeleton } from '@/components/custom/settings/SettingsSkeleton'
import { EmptyState } from '@/components/custom/EmptyState'
import { InlineLoading } from '@/components/custom/empty/InlineLoading'
import { AlertTriangle, RefreshCw, Building, Users, Activity } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { organisationService } from '@/services/organisationService'
import { folioApi } from '@/utils/apiClient'
import { OrganisationConfigurationSection } from '@/components/custom/settings/OrganisationConfigurationSection'
import { MembersSection } from '@/components/custom/settings/MembersSection'
import { OrganisationActivityLogSection } from '@/components/custom/settings/OrganisationActivityLogSection'
import { OrganisationInviteMembersDialog, type OrganisationInviteRole } from '@/components/custom/settings/OrganisationInviteMembersDialog'
import { ManageRoleDialog } from '@/components/custom/project/ManageRoleDialog'
import { useState } from 'react'

export type OrgForm = {
  name: string
  slug: string
  region: string
  contactName: string
  contactEmail: string
  description: string
}

export type ProjectMember = {
  id: string
  name: string
  email: string
  role: string
  status: string
}

type OrgApi = {
  id: string
  name: string
  abbreviation?: string
  description?: string
  country?: string
  city?: string
  address?: string
  website?: string
  contact_email?: string
}

const settingsNav = [
  { id: 'organisation', title: 'Organisation', icon: Building },
  { id: 'members', title: 'Members', icon: Users },
  { id: 'activity', title: 'Activity Log', icon: Activity },
]

function mapApiToForm(api: OrgApi): OrgForm {
  return {
    name: api.name ?? '',
    slug: api.abbreviation ?? '',
    region: api.country ?? '',
    contactName: '',
    contactEmail: api.contact_email ?? '',
    description: api.description ?? '',
  }
}

export function SettingsOrganizationScreen() {
  const queryClient = useQueryClient()
  const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false)
  const [isManageRoleDialogOpen, setIsManageRoleDialogOpen] = useState(false)
  const [selectedMember, setSelectedMember] = useState<ProjectMember | null>(null)
  const [manageRoleData, setManageRoleData] = useState<{
    projectRoles: Array<{projectId: string; role: 'Admin' | 'Contributor' | 'Viewer'; active: boolean}>;
    availableProjects: Array<{id: string; title: string}>;
  }>({ projectRoles: [], availableProjects: [] })
  const [loadingRoles, setLoadingRoles] = useState(false)

  const userQuery = useQuery({
    queryKey: ['user-info'],
    queryFn: async () => {
      const response = await folioApi.getUserInfo()
      if (!response.ok) throw new Error('Failed to fetch user info')
      return await response.json()
    },
    staleTime: 10 * 60 * 1000,
  })

  const orgQuery = useQuery({
    queryKey: ['organisation', userQuery.data?.organisation_id?.[0]],
    queryFn: async () => {
      const orgId = userQuery.data?.organisation_id?.[0]
      if (!orgId) throw new Error('No organisation found')
      return await organisationService.getOrganisation(orgId)
    },
    enabled: !!userQuery.data?.organisation_id?.[0],
    retry: 1,
    staleTime: 5 * 60 * 1000,
  })

  const membersQuery = useQuery({
    queryKey: ['organisation-members', userQuery.data?.organisation_id?.[0]],
    queryFn: async () => {
      const orgId = userQuery.data?.organisation_id?.[0]
      if (!orgId) throw new Error('No organisation found')
      return await organisationService.listOrganisationMembers(orgId)
    },
    enabled: !!userQuery.data?.organisation_id?.[0],
    staleTime: 5 * 60 * 1000,
  })

  const saveMutation = useMutation({
    mutationFn: async (form: OrgForm) => {
      const orgId = userQuery.data?.organisation_id?.[0]
      if (!orgId) throw new Error('No organisation found')
  
      const payload = {
        name: form.name,
        abbreviation: form.slug,
        description: form.description,
        country: form.region,
        contact_email: form.contactEmail,
      }
  
      const result = await organisationService.updateOrganisation(orgId, payload)
      
      return result
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['organisation'] }),
        queryClient.invalidateQueries({ queryKey: ['organization'] }),
        queryClient.invalidateQueries({ queryKey: ['projects'] })
      ])
      toast.success('Organisation settings saved')
    },
    onError: (err: any) => {
      toast.error(err?.message || 'Failed to save settings')
    },
  })

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
    e.preventDefault()
    const element = document.getElementById(targetId)
    if (element) {
      element.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      })
    }
  }

  const handleSave = (data: OrgForm) => {
    saveMutation.mutate(data)
  }

  const handleMembersInvited = (invitedEmails: string[], selectedRole: OrganisationInviteRole) => {
    const orgId = userQuery.data?.organisation_id?.[0]
    if (orgId) {
      queryClient.invalidateQueries({ queryKey: ['organisation-members', orgId] })
    }
  }

  const handleInviteMembers = () => {
    setIsInviteDialogOpen(true)
  }

  const handleManageMember = async (member: ProjectMember) => {
    if (member.role === 'Owner') {
      return;
    }
    
    setLoadingRoles(true);
    setSelectedMember(member);
    
    try {
      let userData: any = null;
      
      try {
        const orgId = userQuery.data?.organisation_id?.[0];
        if (!orgId) {
          return;
        }
        
        const orgResponse = await folioApi.listOrganisationMembers(orgId);
        
        if (orgResponse.ok) {
          const orgData = await orgResponse.json();
          const orgMembers = Array.isArray(orgData) ? orgData : orgData.members || orgData.users || [];
          
          userData = orgMembers.find((m: any) => 
            m.user_id === member.id && m.email === member.email
          );
        }
      } catch (error) {
      }
      
      if (!userData) {
        toast.error('User data not found');
        return;
      }
      
      const attributes = userData.attributes || {};
      const userRoles: Array<{projectId: string; role: 'Admin' | 'Contributor' | 'Viewer'; active: boolean}> = [];
      
      if (attributes['project-admin'] && Array.isArray(attributes['project-admin'])) {
        attributes['project-admin'].forEach((projectId: string) => {
          userRoles.push({ projectId, role: 'Admin', active: true });
        });
      }

      if (attributes['project-contributor'] && Array.isArray(attributes['project-contributor'])) {
        attributes['project-contributor'].forEach((projectId: string) => {
          userRoles.push({ projectId, role: 'Contributor', active: true });
        });
      }
      
      if (attributes['project-viewer'] && Array.isArray(attributes['project-viewer'])) {
        attributes['project-viewer'].forEach((projectId: string) => {
          userRoles.push({ projectId, role: 'Viewer', active: true });
        });
      }
      
      const userAssignedProjectIds = userRoles.map(ur => ur.projectId);
      const userAssignedProjects: Array<{id: string; title: string}> = [];
      
      if (userAssignedProjectIds.length > 0) {
        const results = await Promise.allSettled(
          userAssignedProjectIds.map(async (projectId) => {
            try {
              const response = await folioApi.getProject(projectId);
              
              if (response.ok) {
                const projectData = await response.json();
                return { id: projectData.id, title: projectData.name || 'Untitled' };
              }
            } catch (error) {
            }
            return null;
          })
        );
        
        const validResults = results
          .filter((r): r is PromiseFulfilledResult<{id: string; title: string} | null> => 
            r.status === 'fulfilled' && r.value !== null)
          .map(r => r.value!);
        
        userAssignedProjects.push(...validResults);
      }
      
      setManageRoleData({
        projectRoles: userRoles,
        availableProjects: userAssignedProjects
      });
      
      setIsManageRoleDialogOpen(true);
      
    } catch (error) {
      toast.error('Failed to load user project roles');
    } finally {
      setLoadingRoles(false);
    }
  }

  const handleRoleSave = async (newRole: string, isActive: boolean, projectRoles?: any[]) => {
    if (!selectedMember) return;
    
    const orgId = userQuery.data?.organisation_id?.[0];
    if (!orgId) return;
    
    const memberName = selectedMember.name;
    
    try {
      const orgRoleMap: { [key: string]: 'org-owner' | 'org-admin' | 'org-contributor' | 'org-viewer' } = {
        'Organisation Admin': 'org-admin',
        'Organisation Contributor': 'org-contributor', 
        'Organisation Viewer': 'org-viewer',
        'Owner': 'org-owner',
        'org-admin': 'org-admin',
        'org-contributor': 'org-contributor',
        'org-viewer': 'org-viewer'
      };
      
      const mappedRole = orgRoleMap[newRole];
      if (!mappedRole) {
        throw new Error(`Invalid organization role: ${newRole}`);
      }
      
      await organisationService.updateOrganisationMemberRole(orgId, selectedMember.id, mappedRole);
      
      toast.success(`Successfully updated organization role for ${memberName}`);
      
      await queryClient.refetchQueries({ queryKey: ['organisation-members', orgId] });
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : `Failed to update role for ${memberName}`;
      toast.error(errorMessage);
    } finally {
      setIsManageRoleDialogOpen(false);
      setSelectedMember(null);
    }
  }

  const handleDeleteMember = async (member: ProjectMember) => {
    const orgId = userQuery.data?.organisation_id?.[0]
    if (!orgId) return

    const previousMembers = queryClient.getQueryData(['organisation-members', orgId])

    queryClient.setQueryData(['organisation-members', orgId], (old: any) => {
      if (!Array.isArray(old)) return old
      return old.filter((m: any) => (m.user_id || m.id) !== member.id)
    })

    try {
      const response = await organisationService.removeOrganisationMember(orgId, member.id)
    } catch (error) {
      queryClient.setQueryData(['organisation-members', orgId], previousMembers)
      
      const errorMessage = error instanceof Error ? error.message : 'Failed to remove member'
      toast.error(errorMessage)
      throw error
    } finally {
      await queryClient.refetchQueries({ queryKey: ['organisation-members', orgId] })
    }
  }

  if (userQuery.isLoading || orgQuery.isLoading) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <div className="max-w-[1440px] mx-auto px-6 py-6">
          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">Settings</h1>
          </div>
          <SettingsSkeleton />
        </div>
      </div>
    )
  }

  if (orgQuery.isError || userQuery.isError) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <div className="max-w-[1440px] mx-auto px-6 py-6">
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
                onClick={() => {
                  orgQuery.refetch()
                  userQuery.refetch()
                }} 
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
  const orgId = userQuery.data?.organisation_id?.[0] || ''

  const mappedMembers: ProjectMember[] = (membersQuery.data || [])
    .filter((member: any) => {
      const role = member.role || 'Member';
      const name = member.name || '';
      const email = member.email || '';
      
      return !role.toLowerCase().includes('system-admin') && 
             role !== 'System Admin' &&
             !name.toLowerCase().includes('system.admin') &&
             !email.toLowerCase().includes('system.admin');
    })
    .map((member: any) => {
      const fullName = member.name && member.surname 
        ? `${member.name} ${member.surname}` 
        : member.name || member.surname || member.email?.split('@')[0] || 'Unknown User';
      
      return {
        id: member.user_id || member.id,
        name: fullName,
        email: member.email,
        role: member.role || 'Member',
        status: 'Active'
      };
    })
  
  return (
    <div className="min-h-screen bg-neutral-50">
      <div className="max-w-[1440px] mx-auto px-6 py-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">Settings</h1>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Manage settings for {orgName}.
          </p>
        </div>
        
        <div className="flex flex-col md:flex-row gap-8 lg:gap-12">
          <nav className="md:w-56">
            <div className="sticky top-24 space-y-1">
              {settingsNav.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => handleNavClick(e, item.id)}
                  className="group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                >
                  <item.icon className="h-5 w-5 text-gray-500" />
                  <span>{item.title}</span>
                </a>
              ))}
            </div>
          </nav>

          <main className="flex-1 space-y-8 min-w-0">
            <OrganisationConfigurationSection
              currentOrg={initial || {
                name: '',
                slug: '',
                region: '',
                contactName: '',
                contactEmail: '',
                description: ''
              }}
              saving={saveMutation.isPending}
              onSave={handleSave}
            />
            
            <MembersSection
              members={mappedMembers}
              saving={false}
              onInviteMembers={handleInviteMembers}
              onManageMember={handleManageMember}
              onDeleteMember={handleDeleteMember}
              organisationId={orgId}
            />
            
            <OrganisationActivityLogSection />
          </main>
        </div>
      </div>

      <OrganisationInviteMembersDialog
        open={isInviteDialogOpen}
        onOpenChange={setIsInviteDialogOpen}
        organisationId={orgId}
        defaultRole="Organisation Viewer"
        onSuccess={handleMembersInvited}
      />

      {selectedMember && (
        <ManageRoleDialog
          open={isManageRoleDialogOpen}
          onOpenChange={setIsManageRoleDialogOpen}
          memberName={selectedMember.name}
          currentRole={selectedMember.role}
          isActive={selectedMember.status === 'Active'}
          projectRoles={manageRoleData.projectRoles}
          availableProjects={manageRoleData.availableProjects}
          projectId={undefined}
          onSave={handleRoleSave}
        />
      )}
    </div>
  )
}
