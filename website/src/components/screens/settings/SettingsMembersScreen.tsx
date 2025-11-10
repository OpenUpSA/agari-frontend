import * as React from 'react'
import axios from 'axios'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { OrganizationMembersTable, type OrgMember } from '@/components/custom/settings/OrganizationMembersTable'
import { InviteMembersDialog } from '@/components/custom/settings/InviteMembersDialog'
import { ManageRoleDialog } from '@/components/custom/project/ManageRoleDialog'
import { SettingsSkeleton } from '@/components/custom/settings/SettingsSkeleton'
import { organisationService } from '@/services/organisationService'
import { folioApi } from '@/utils/apiClient'
import { toast } from 'sonner'

interface SettingsMembersScreenProps {
  organisationId: string;
}

const fetchMembers = async (orgId: string): Promise<OrgMember[]> => {
  try {
    const members = await organisationService.listOrganisationMembers(orgId)
    
    const mappedMembers = members
      .filter(member => member.role)
      .map(member => ({
        id: member.user_id,
        name: member.name ? `${member.name}${member.surname ? ` ${member.surname}` : ''}` : member.username || member.email?.split('@')[0] || 'Unknown User',
        email: member.email,
        role: member.role!,
        status: 'Active'
      }))
    
    return mappedMembers
  } catch (error) {
    console.error('Error fetching members:', error)
    throw error
  }
}

export function SettingsMembersScreen({ organisationId }: SettingsMembersScreenProps) {
  const queryClient = useQueryClient()
  const [inviteOpen, setInviteOpen] = React.useState(false)
  const [manageRoleDialog, setManageRoleDialog] = React.useState<{
    open: boolean;
    member: OrgMember | null;
    projectRoles: Array<{projectId: string; role: 'Admin' | 'Contributor' | 'Viewer'; active: boolean}>;
    availableProjects: Array<{id: string; title: string}>;
  }>({ open: false, member: null, projectRoles: [], availableProjects: [] });
  const [loadingRoles, setLoadingRoles] = React.useState(false);


  // Load members
  const membersQuery = useQuery({
    queryKey: ['org', 'members', organisationId],
    queryFn: () => fetchMembers(organisationId),
    enabled: !!organisationId,
  })

  // Change role
  const roleMutation = useMutation({
    mutationFn: async (payload: { id: string; role: OrgMember['role'] }) => {
      const res = await axios.patch(`http://localhost:3001/org/members/${payload.id}/role`, {
        role: payload.role,
      })
      return res.data as OrgMember
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['org', 'members'] })
    },
  })

  // Remove member
  const removeMutation = useMutation({
    mutationFn: async (memberId: string) => {
      const res = await axios.delete(`http://localhost:3001/org/members/${memberId}`)
      return res.data as { success: boolean }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['org', 'members'] })
    },
  })

  const handleRoleChange = (memberId: string, role: OrgMember['role']) => {
    roleMutation.mutate({ id: memberId, role })
  }

  const handleRemove = (memberId: string) => {
    removeMutation.mutate(memberId)
  }

  if (membersQuery.isLoading) {
    return <SettingsSkeleton loading={membersQuery.isLoading} delay={250} />
  }

  const members = membersQuery.data ?? []

  const handleManageMember = React.useCallback(async (member: OrgMember) => {
    if (member.role === 'Owner') {
      return;
    }
    
    setLoadingRoles(true);
    
    try {
      let userData: any = null;
      
      try {
        const orgResponse = await folioApi.listOrganisationMembers(organisationId);
        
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
              const response = await folioApi.getProject(projectId);
              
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
              return r.value;
            } else {

              const projectId = userAssignedProjectIds[index];
              return { id: projectId, title: `Project ${projectId}` };
            }
          })
          .filter(project => project !== null);
        userAssignedProjects.push(...validResults);
      }
      
      setManageRoleDialog({
        open: true,
        member,
        projectRoles: userRoles,
        availableProjects: userAssignedProjects
      });
      
    } catch (error) {
      console.error('Failed to fetch user project roles:', error);
      toast.error('Failed to load user project roles');
    } finally {
      setLoadingRoles(false);
    }
  }, [organisationId]);

  const handleSaveRole = React.useCallback(async (newRole: string, isActive: boolean, projectRoles?: any[]) => {
    if (!manageRoleDialog.member) return;
    
    const memberName = manageRoleDialog.member.name;
    
    try {
      const isOrgOwnerRole = newRole === 'org-owner';
      const isOrgRole = newRole === 'org-admin' || newRole === 'org-contributor' || newRole === 'org-viewer';
      
      if (isOrgOwnerRole) {
        const currentOwner = members.find(m => m.role === 'Owner');
        if (!currentOwner) {
          toast.error('Cannot change ownership: Current owner not found');
          return;
        }
        
        await organisationService.changeOrganisationOwnership(
          organisationId,
          currentOwner.id,
          manageRoleDialog.member.id
        );
        
      } else if (isOrgRole) {
        await organisationService.updateOrganisationMemberRole(
          organisationId,
          manageRoleDialog.member.id,
          newRole as 'org-admin' | 'org-contributor' | 'org-viewer'
        );
        
      } else if (projectRoles && projectRoles.length > 0) {
        const batchSize = 3;
        for (let i = 0; i < projectRoles.length; i += batchSize) {
          const batch = projectRoles.slice(i, i + batchSize);
          await Promise.allSettled(
            batch.map(async (projectRole) => {
              if (projectRole.active) {
                try {
                  await folioApi.updateProjectUserRole(projectRole.projectId, {
                    user_id: manageRoleDialog.member!.id,
                    role: projectRole.role,
                    redirect_uri: window.location.origin,
                    force_role: true
                  });
                } catch (error) {
                  console.warn(`Failed to update role for project ${projectRole.projectId}:`, error);
                }
              }
            })
          );
        }
      }
      
      toast.success(`Successfully updated role for ${memberName}`);
      setManageRoleDialog({ open: false, member: null, projectRoles: [], availableProjects: [] });
      
      queryClient.invalidateQueries({ queryKey: ['org', 'members', organisationId] });
      
    } catch (error) {
      console.error('Failed to update member role:', error);
      toast.error(`Failed to update role for ${memberName}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      setManageRoleDialog({ open: false, member: null, projectRoles: [], availableProjects: [] });
    }
  }, [manageRoleDialog.member, organisationId, queryClient]);

  return (
    <div className="space-y-4">
      <OrganizationMembersTable
        members={members}
        saving={roleMutation.isPending || removeMutation.isPending}
        onInviteMembers={() => setInviteOpen(true)}
        onManageMember={handleManageMember}
      />

      <InviteMembersDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        defaultRole="Member"
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['org', 'members', organisationId] })
        }}
      />

      <ManageRoleDialog
        open={manageRoleDialog.open}
        onOpenChange={(open) => setManageRoleDialog({ open, member: manageRoleDialog.member, projectRoles: [], availableProjects: [] })}
        memberName={manageRoleDialog.member?.name || ''}
        currentRole={manageRoleDialog.member?.role || ''}
        isActive={manageRoleDialog.member?.status === 'Active'}
        projectRoles={manageRoleDialog.projectRoles}
        availableProjects={manageRoleDialog.availableProjects}
        projectId={undefined}
        onSave={handleSaveRole}
      />
    </div>
  )
}
