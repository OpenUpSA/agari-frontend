import { toast } from 'sonner'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import React from 'react'
import { OrganizationSettingsSkeleton } from '@/components/custom/settings/OrganizationSettingsSkeleton'
import { EmptyState } from '@/components/custom/EmptyState'
import { AlertTriangle, RefreshCw, Building, Users, Activity } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { organisationService } from '@/services/organisationService'
import { platformApi } from '@/utils/apiClient'
import { OrganisationConfigurationSection } from '@/components/custom/settings/OrganisationConfigurationSection'
import { MembersSection } from '@/components/custom/settings/MembersSection'
import { OrganisationActivityLogSection } from '@/components/custom/settings/OrganisationActivityLogSection'
import { OrganisationInviteMembersDialog, type OrganisationInviteRole } from '@/components/custom/settings/OrganisationInviteMembersDialog'
import { ManageRoleDialog } from '@/components/custom/project/ManageRoleDialog'
import { usePermissions } from '@/hooks/usePermissions'
import { useUser } from '@/components/providers/UserProvider'
import { getPendingOrgInvitesFromActivityLog, type PendingInvite } from '@/utils/invitationHelpers'

export type OrgForm = {
  name: string
  slug: string
  region: string
  contactName: string
  contactEmail: string
  description: string
  url?: string
}

export type ProjectMember = {
  id: string
  name: string
  email: string
  role: string
  status: string
  projectCount?: number
  isMixed?: boolean
  showAllProjects?: boolean
}

type OrgApi = {
  id: string
  name: string
  abbreviation?: string
  about?: string
  country?: string
  city?: string
  address?: string
  url?: string
  contact_email?: string
}

const allSettingsNav = [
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
    description: (api as any).about ?? '',
    url: (api as any).url ?? '',
  }
}

export function SettingsOrganizationScreen() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const permissions = usePermissions()
  const { currentUser } = useUser()
  const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false)
  const [isManageRoleDialogOpen, setIsManageRoleDialogOpen] = useState(false)
  const [selectedMember, setSelectedMember] = useState<ProjectMember | null>(null)
  const [manageRoleData, setManageRoleData] = useState<{
    projectRoles: Array<{projectId: string; role: 'Admin' | 'Contributor' | 'Viewer'; active: boolean}>;
    availableProjects: Array<{id: string; title: string}>;
  }>({ projectRoles: [], availableProjects: [] })
  const [pendingNewOwnerEmail, setPendingNewOwnerEmail] = useState<string>('')

  const [showExtendedSkeleton, setShowExtendedSkeleton] = React.useState(true);

  const userQuery = useQuery({
    queryKey: ['user-info'],
    queryFn: async () => {
      const response = await platformApi.getUserInfo()
      if (!response.ok) throw new Error('Failed to fetch user info')
      return await response.json()
    },
    staleTime: 10 * 60 * 1000,
  })

  const orgId = userQuery.data?.organisation_id?.[0] || ''

  const orgQuery = useQuery({
    queryKey: ['organisation', orgId],
    queryFn: async () => {
      if (!orgId) throw new Error('No organisation found')
      return await organisationService.getOrganisation(orgId)
    },
    enabled: !!orgId,
    retry: 1,
    staleTime: 5 * 60 * 1000,
  })

  const membersQuery = useQuery({
    queryKey: ['organisation-members', orgId],
    queryFn: async () => {
      if (!orgId) throw new Error('No organisation found')
      return await organisationService.listOrganisationMembers(orgId)
    },
    enabled: !!orgId,
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
  })

  const orgActivityLogQuery = useQuery({
    queryKey: ['activity-log', orgId],
    queryFn: async () => {
      if (!orgId) throw new Error('No organisation found');
      const response = await platformApi.getActivityLog(orgId, { page: 1, limit: 50 });
      if (!response.ok) throw new Error('Failed to fetch activity log');
      const data = await response.json();
      return Array.isArray(data) ? data : (data.logs || []);
    },
    enabled: !!orgId,
    refetchInterval: 30000,
    staleTime: 10000,
  });

  const pendingOrgInvites = React.useMemo(() => {
    if (!orgActivityLogQuery.data) return [];
    return getPendingOrgInvitesFromActivityLog(orgActivityLogQuery.data);
  }, [orgActivityLogQuery.data]);

  useEffect(() => {
    if (permissions.ready && orgId) {
      if (!permissions.canAccessOrgSettings(orgId)) {
        toast.error('You do not have permission to access organisation settings')
        navigate({ to: '/projects' })
      }
    }
  }, [permissions.ready, orgId, permissions, navigate])

  const saveMutation = useMutation({
    mutationFn: async (form: OrgForm) => {
      if (!orgId) throw new Error('No organisation found')
      
      if (!permissions.canManageOrgSettings(orgId)) {
        throw new Error('You do not have permission to manage organisation settings')
      }
  
      const payload = {
        name: form.name,
        abbreviation: form.slug,
        about: form.description,
        country: form.region,
        contact_email: form.contactEmail,
        url: form.url,
      }
  
      const result = await organisationService.updateOrganisation(orgId, payload)
      
      return result
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['organisation', orgId] }),
        queryClient.invalidateQueries({ queryKey: ['organization', orgId] }),
        queryClient.invalidateQueries({ queryKey: ['projects', 'all'] }),
        queryClient.invalidateQueries({ queryKey: ['user-and-organization'] })
      ])
      toast.success('Organisation settings saved')
    },
    onError: (err: any) => {
      toast.error(err?.message || 'Failed to save settings')
    },
  })

  const transferOwnershipMutation = useMutation({
    mutationFn: async (email: string) => {
      if (!orgId) throw new Error('No organisation found')
      
      if (!permissions.canTransferOrgOwnership(orgId)) {
        throw new Error('You do not have permission to transfer ownership')
      }
      
      const currentOwner = membersQuery.data?.find(member => 
        member.role === 'Owner' || member.role === 'agari-org-owner'
      )
      
      if (!currentOwner) {
        throw new Error('Current owner not found')
      }
      
      let newOwnerId: string
      
      try {
        const createUserResponse = await platformApi.createUser({
          email,
          redirect_uri: window.location.origin,
          send_email: false
        })

        if (!createUserResponse.ok) {
          throw new Error('Failed to create user')
        }

        const userData = await createUserResponse.json()
        newOwnerId = userData.user_id
      } catch (error) {
        const existingMember = membersQuery.data?.find(m => m.email === email)
        if (existingMember) {
          newOwnerId = existingMember.user_id
        } else {
          throw new Error('Failed to find or create new owner')
        }
      }
      
      await organisationService.changeOrganisationOwnership(
        orgId,
        currentOwner.user_id,
        newOwnerId
      )
      
      return email
    },
    onSuccess: (email: string) => {
      setPendingNewOwnerEmail(email)
      toast.success(`Ownership transfer invitation sent to ${email}`)
      
      if (orgId) {
        queryClient.invalidateQueries({ queryKey: ['organisation-members', orgId] })
        queryClient.invalidateQueries({ queryKey: ['activity-log', orgId] })
      }
    },
    onError: (err: any) => {
      console.error('Transfer ownership error:', err)
      toast.error(err?.message || 'Failed to transfer ownership')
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

  const handleMembersInvited = () => {
    if (orgId) {
      queryClient.invalidateQueries({ queryKey: ['activity-log', orgId] })
      queryClient.invalidateQueries({ queryKey: ['organisation-members', orgId] })
    }
  }

  const handleInviteMembers = () => {
    setIsInviteDialogOpen(true)
  }

  const handleMemberUpdated = React.useCallback(async () => {
    if (orgId) {
      await queryClient.invalidateQueries({ queryKey: ['organisation-members', orgId] });
    }
  }, [orgId, queryClient]);

  const handleManageMember = React.useCallback(async (member: ProjectMember) => {
    if (member.role === 'Owner') {
      return;
    }
    
    if (currentUser && (
      member.id === currentUser.id || 
      (member.email && currentUser.email && 
       member.email.toLowerCase() === currentUser.email.toLowerCase())
    )) {
      return;
    }
    
    try {
      let userData: any = null;
      
      try {
        const orgResponse = await platformApi.listOrganisationMembers(orgId);
        
        if (orgResponse.ok) {
          const orgData = await orgResponse.json();
          const orgMembers = Array.isArray(orgData) ? orgData : orgData.members || orgData.users || [];
          
          userData = orgMembers.find((m: any) => 
            m.user_id === member.id && m.email === member.email
          );
        }
      } catch (error) {
        console.warn('Failed to get user from organization endpoint:', error);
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
              const response = await platformApi.getProject(projectId);
              
              if (response.ok) {
                const projectData = await response.json();
                
                const projectTitle = projectData.name || 
                                   projectData.title || 
                                   projectData.display_name || 
                                   projectData.project_name ||
                                   projectData.displayName ||
                                   projectData.projectName ||
                                   'Untitled Project';
                                   
                return { id: projectData.id || projectId, title: projectTitle };
              } else {
                return { id: projectId, title: `Project ${projectId}` };
              }
            } catch (error) {
              return { id: projectId, title: `Project ${projectId}` };
            }
          })
        );
        
        const validResults = results
        .map((r, index) => {
          if (r.status === 'fulfilled' && r.value !== null) {
            const projectId = userAssignedProjectIds[index];
            const isFallbackTitle = r.value.title === `Project ${projectId}`;
            if (!isFallbackTitle) {
              return r.value;
            }
          }
          return null;
        })
        .filter((project): project is {id: string; title: string} => project !== null);
        userAssignedProjects.push(...validResults);
      }
      
      const validProjectIds = new Set(userAssignedProjects.map(p => p.id));
      const filteredUserRoles = userRoles.filter(role => validProjectIds.has(role.projectId));
      
      setManageRoleData({
        projectRoles: filteredUserRoles,
        availableProjects: userAssignedProjects
      });
      
      setSelectedMember(member);
      setIsManageRoleDialogOpen(true);
      
    } catch (error) {
      console.error('Failed to fetch user project roles:', error);
      toast.error('Failed to load user project roles');
    }
  }, [orgId, currentUser]);

  const handleRoleSave = async (newRole: string, _isActive: boolean, _projectRoles?: any[]) => {
    if (!selectedMember) return;
    
    if (!orgId) return;
    
    if (!permissions.canManageOrgMembers(orgId)) {
      toast.error('You do not have permission to manage organisation members');
      return;
    }
    
    const memberName = selectedMember.name;
    
    try {
      const orgRoleMap: { [key: string]: 'org-admin' | 'org-contributor' | 'org-viewer' } = {
        'Organisation Admin': 'org-admin',
        'Organisation Contributor': 'org-contributor', 
        'Organisation Viewer': 'org-viewer',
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
    if (!orgId) return

    if (member.id.startsWith('pending-')) {
      toast.error('Cannot delete pending invitations. They will expire automatically or be removed when accepted.');
      return;
    }

    if (!permissions.canManageOrgMembers(orgId)) {
      toast.error('You do not have permission to remove organisation members');
      return;
    }

    const previousMembers = queryClient.getQueryData(['organisation-members', orgId])

    queryClient.setQueryData(['organisation-members', orgId], (old: any) => {
      if (!Array.isArray(old)) return old
      return old.filter((m: any) => (m.user_id || m.id) !== member.id)
    })

    try {
      await organisationService.removeOrganisationMember(orgId, member.id)
    } catch (error) {
      queryClient.setQueryData(['organisation-members', orgId], previousMembers)
      
      const errorMessage = error instanceof Error ? error.message : 'Failed to remove member'
      toast.error(errorMessage)
      throw error
    } finally {
      await queryClient.refetchQueries({ queryKey: ['organisation-members', orgId] })
    }
  }

  const handleAssignNewOwner = (email: string) => {
    transferOwnershipMutation.mutate(email)
  }

  const handleCancelOwnerChange = () => {
    setPendingNewOwnerEmail('')
    toast.info('Ownership transfer cancelled')
  }

  React.useEffect(() => {
    if (userQuery.data && orgQuery.data && permissions.ready) {
      const timer = setTimeout(() => {
        setShowExtendedSkeleton(false);
      }, 500);
      
      return () => clearTimeout(timer);
    }
  }, [userQuery.data, orgQuery.data, permissions.ready]);

  const mappedMembers: ProjectMember[] = React.useMemo(() => {
    return (membersQuery.data || [])
      .filter((member: any) => {
        const role = member.role || '';
        const email = member.email || '';
        
        return !role.includes('system-admin') &&
               !email.toLowerCase().includes('system.admin');
      })
      .map((member: any) => {
        let fullName = '';

        if (member.name && member.surname) {
          fullName = `${member.name} ${member.surname}`;
        } else if (member.name) {
          fullName = member.name;
        } else if (member.surname) {
          fullName = member.surname;
        }
        
        if (!fullName) {
          if (member.email) {
            const emailName = member.email.split('@')[0];
            fullName = emailName.charAt(0).toUpperCase() + emailName.slice(1);
          } else {
            fullName = 'Unknown User';
          }
        }
      
        const isDisabled = member.account_enabled === false;
        
        let displayRole = member.role;
        let projectCount = 0;
        
        if (member.role === 'agari-org-partial' && member.attributes) {
          const attributes = member.attributes;
          const roles = [];
          
          if (attributes['project-admin'] && Array.isArray(attributes['project-admin'])) {
            projectCount += attributes['project-admin'].length;
            roles.push('Admin');
          }
          if (attributes['project-contributor'] && Array.isArray(attributes['project-contributor'])) {
            projectCount += attributes['project-contributor'].length;
            roles.push('Contributor');
          }
          if (attributes['project-viewer'] && Array.isArray(attributes['project-viewer'])) {
            projectCount += attributes['project-viewer'].length;
            roles.push('Viewer');
          }
          
          if (roles.length > 0) {
            if (roles.includes('Admin')) {
              displayRole = 'Admin';
            } else if (roles.includes('Contributor')) {
              displayRole = 'Contributor';
            } else {
              displayRole = 'Viewer';
            }
            
            if (roles.length > 1) {
              displayRole = 'Mixed';
            }
          }
        }
        
        const userId = member.user_id || member.id;
        
        return {
          id: userId,
          name: fullName,
          email: member.email,
          role: displayRole,
          status: isDisabled ? 'Disabled' : 'Active',
          projectCount: projectCount || member.projectCount || 0,
          showAllProjects: member.showAllProjects || false,
        };
      });
  }, [membersQuery.data, membersQuery.dataUpdatedAt]);

  const pendingMembersFromActivityLog: ProjectMember[] = React.useMemo(() => {
    return pendingOrgInvites.map((invite: PendingInvite) => {
      const roleMap: Record<string, string> = {
        'org-admin': 'Organisation Admin',
        'org-contributor': 'Organisation Contributor',
        'org-viewer': 'Organisation Viewer',
        'Admin': 'Organisation Admin',
        'Contributor': 'Organisation Contributor',
        'viewer': 'Organisation Viewer',
        'Viewer': 'Organisation Viewer',
      };
  
      const displayRole = roleMap[invite.role] || invite.role;
  
      return {
        id: `pending-${invite.email}`,
        name: invite.email.split('@')[0].charAt(0).toUpperCase() + invite.email.split('@')[0].slice(1),
        email: invite.email,
        role: displayRole,
        status: 'Invited',
        projectCount: 0,
        showAllProjects: displayRole.includes('Admin') || 
                        displayRole.includes('Contributor') ||
                        displayRole.includes('Viewer'),
      };
    });
  }, [pendingOrgInvites]);
  
  const allMappedMembers = React.useMemo(() => {
    return [...pendingMembersFromActivityLog, ...mappedMembers];
  }, [pendingMembersFromActivityLog, mappedMembers]);

  if (userQuery.isLoading || orgQuery.isLoading || showExtendedSkeleton) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <div className="max-w-[1440px] mx-auto px-6 py-6">
          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">Settings</h1>
          </div>
          <OrganizationSettingsSkeleton loading={userQuery.isLoading || orgQuery.isLoading || showExtendedSkeleton} delay={250} />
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

  const visibleNav = allSettingsNav.filter(item => {
    if (item.id === 'organisation') {
      return permissions.canManageOrgSettings(orgId)
    }
    if (item.id === 'members') {
      return permissions.canManageOrgMembers(orgId)
    }
    if (item.id === 'activity') {
      return permissions.canViewOrgActivityLog(orgId)
    }
    return false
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
              {visibleNav.map((item) => (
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
            {permissions.canManageOrgSettings(orgId) && (
              <OrganisationConfigurationSection
                currentOrg={initial || {
                  name: '',
                  slug: '',
                  region: '',
                  contactName: '',
                  contactEmail: '',
                  description: '',
                  url: ''
                }}
                members={allMappedMembers}
                currentUser={{ id: userQuery.data?.user_id || '' }}
                saving={saveMutation.isPending}
                onSave={handleSave}
                pendingNewOwnerEmail={pendingNewOwnerEmail}
                onAssignNewOwner={handleAssignNewOwner}
                onCancelOwnerChange={handleCancelOwnerChange}
                canManageSettings={permissions.canManageOrgSettings(orgId)}
                canTransferOwnership={permissions.canTransferOrgOwnership(orgId)}
                loading={membersQuery.isLoading}
              />
            )}
            
            {permissions.canManageOrgMembers(orgId) && (
              <MembersSection
                activeMembers={mappedMembers}
                pendingInvitations={pendingMembersFromActivityLog}
                saving={false}
                loading={membersQuery.isLoading}
                onInviteMembers={handleInviteMembers}
                onManageMember={handleManageMember}
                onDeleteMember={handleDeleteMember}
                onMemberUpdated={handleMemberUpdated}
                organisationId={orgId}
                canManageMembers={permissions.canManageOrgMembers(orgId)}
              />
            )}
            
            {permissions.canViewOrgActivityLog(orgId) && (
              <OrganisationActivityLogSection 
                organisationId={orgId}
              />
            )}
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
