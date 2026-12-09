import * as React from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { OrganizationMembersTable, type OrgMember } from '@/components/custom/settings/OrganizationMembersTable'
import { InviteMembersDialog } from '@/components/custom/settings/InviteMembersDialog'
import { ManageRoleDialog } from '@/components/custom/project/ManageRoleDialog'
import { SettingsSkeleton } from '@/components/custom/settings/SettingsSkeleton'
import { organisationService } from '@/services/organisationService'
import { platformApi } from '@/utils/apiClient'
import { toast } from 'sonner'

interface SettingsMembersScreenProps {
  organisationId: string;
}

const fetchMembers = async (orgId: string): Promise<OrgMember[]> => {
  try {
    const members = await organisationService.listOrganisationMembers(orgId)
    
    const mappedMembers = members
      .filter(member => member.role)
      .map(member => {
        let projectCount = 0;
        
        const memberWithAttributes = member as any;
        if (memberWithAttributes.attributes) {
          const adminProjects = memberWithAttributes.attributes['project-admin'] || [];
          const contributorProjects = memberWithAttributes.attributes['project-contributor'] || [];
          const viewerProjects = memberWithAttributes.attributes['project-viewer'] || [];
          
          const allProjects = new Set([
            ...adminProjects,
            ...contributorProjects,
            ...viewerProjects
          ]);
          
          projectCount = allProjects.size;
        }
        
        return {
          id: member.user_id,
          name: member.name ? `${member.name}${member.surname ? ` ${member.surname}` : ''}` : member.username || member.email?.split('@')[0] || 'Unknown User',
          email: member.email,
          role: member.role!,
          status: 'Active',
          projectCount
        };
      })
    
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

  const membersQuery = useQuery({
    queryKey: ['org', 'members', organisationId],
    queryFn: () => fetchMembers(organisationId),
    enabled: !!organisationId,
  })

  if (membersQuery.isLoading) {
    return <SettingsSkeleton loading={membersQuery.isLoading} delay={250} />
  }

  const members = membersQuery.data ?? []

  const handleManageMember = React.useCallback(async (member: OrgMember) => {
    if (member.role === 'Owner') {
      return;
    }
    
    try {
      let userData: any = null;
      
      try {
        const orgResponse = await platformApi.listOrganisationMembers(organisationId);
        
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
    }
  }, [organisationId]);

  const handleSaveRole = React.useCallback(async (newRole: string, _isActive: boolean, projectRoles?: any[]) => {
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
                  await platformApi.updateProjectUserRole(projectRole.projectId, {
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
  }, [manageRoleDialog.member, organisationId, queryClient, members]);

  const handleDisableMember = React.useCallback(async (member: OrgMember) => {
    try {
      await platformApi.disableUser(member.id);
      toast.success(`Successfully disabled ${member.name}`);
      queryClient.invalidateQueries({ queryKey: ['org', 'members', organisationId] });
    } catch (error) {
      console.error('Failed to disable user:', error);
      toast.error(`Failed to disable ${member.name}`);
    }
  }, [organisationId, queryClient]);

  const handleEnableMember = React.useCallback(async (member: OrgMember) => {
    try {
      await platformApi.enableUser(member.id);
      toast.success(`Successfully enabled ${member.name}`);
      queryClient.invalidateQueries({ queryKey: ['org', 'members', organisationId] });
    } catch (error) {
      console.error('Failed to enable user:', error);
      toast.error(`Failed to enable ${member.name}`);
    }
  }, [organisationId, queryClient]);

  const handleDeleteMember = React.useCallback(async (member: OrgMember) => {
    try {
      await platformApi.removeMemberFromOrganisation(organisationId, { user_id: member.id });
      toast.success(`Successfully removed ${member.name} from the organisation`);
      queryClient.invalidateQueries({ queryKey: ['org', 'members', organisationId] });
    } catch (error) {
      console.error('Failed to remove user from organisation:', error);
      toast.error(`Failed to remove ${member.name} from the organisation`);
    }
  }, [organisationId, queryClient]);

  return (
    <div className="space-y-4">
      <OrganizationMembersTable
        members={members}
        saving={false}
        onInviteMembers={() => setInviteOpen(true)}
        onManageMember={handleManageMember}
        onDisableMember={handleDisableMember}
        onEnableMember={handleEnableMember}
        onDeleteMember={handleDeleteMember}
        organizationId={organisationId}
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
