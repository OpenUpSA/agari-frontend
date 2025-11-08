import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Plus, MoreHorizontal } from 'lucide-react';
import { ManageRoleDialog } from '@/components/custom/project/ManageRoleDialog';
import { folioApi } from '@/utils/apiClient';
import { projectService } from '@/services/projectService';
import { toast } from 'sonner';

export type ProjectMember = {
  id: string;
  name: string;
  email: string;
  role: 'Owner' | 'Organisation Admin' | 'Organisation Contributor' | 'Organisation Viewer' | 'Admin' | 'Contributor' | 'Viewer' | 'Mixed';
  status?: 'Active' | 'Pending' | 'Inactive';
}

interface ProjectMembersSectionProps {
  projectId?: string;
  onInviteMembers?: () => void;
  onManageRole?: (memberId: string) => void;
  onDisableUser?: (memberId: string) => void;
  onDeleteUser?: (memberId: string) => void;
  refreshTrigger?: number;
}

const getRoleDescription = (role: string): string => {
  const descriptions = {
    'Owner': 'Has full access to the organization and all projects.',
    'Organisation Admin': 'This user is disabled on the project.',
    'Admin': 'Can edit project details, add members, and upload data to this project.',
    'Contributor': 'Can upload data to this project.',
    'Viewer': 'Can view and download data from this project.'
  };
  return descriptions[role as keyof typeof descriptions] || '';
};

const getStatusDescription = (status: string): string => {
  const descriptions = {
    'Active': 'This user is active on the project.',
    'Pending': 'This user has a pending invitation.',
    'Inactive': 'This user is disabled on the project.'
  };
  return descriptions[status as keyof typeof descriptions] || '';
};

export const ProjectMembersSection: React.FC<ProjectMembersSectionProps> = ({
  projectId,
  onInviteMembers,
  onManageRole = () => {},
  onDisableUser = () => {},
  onDeleteUser = () => {},
  refreshTrigger = 0
}) => {
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [manageRoleDialog, setManageRoleDialog] = useState<{
    open: boolean;
    member: ProjectMember | null;
    projectRoles: Array<{projectId: string; role: 'Admin' | 'Contributor' | 'Viewer'; active: boolean}>;
    availableProjects: Array<{id: string; title: string}>;
  }>({ open: false, member: null, projectRoles: [], availableProjects: [] });
  const [hoveredRole, setHoveredRole] = useState<string | null>(null);
  const [hoveredStatus, setHoveredStatus] = useState<string | null>(null);
  const [loadingRoles, setLoadingRoles] = useState(false);

  useEffect(() => {
    const fetchMembers = async () => {
      if (!projectId) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        
        const [usersResponse, orgResponse] = await Promise.all([
          folioApi.listProjectUsers(projectId),
          folioApi.listOrganisationMembers('47a832e3-5ab2-495e-9120-dfdc382a55fd')
        ]);
        
        let confirmedUsers: ProjectMember[] = [];
        
        if (usersResponse.ok) {
          const usersData = await usersResponse.json();
          
          let orgMembers: any[] = [];
          if (orgResponse.ok) {
            const orgData = await orgResponse.json();
            orgMembers = Array.isArray(orgData) ? orgData : orgData.members || orgData.users || [];
          }
          
          const orgRoleMap = new Map<string, { role: string; isOrgMember: boolean }>();
          orgMembers.forEach((orgMember: any) => {
            let displayRole = '';
            if (orgMember.roles?.includes('agari-org-owner')) {
              displayRole = 'Owner';
            } else if (orgMember.roles?.includes('agari-org-admin')) {
              displayRole = 'Organisation Admin';
            } else if (orgMember.roles?.includes('agari-org-contributor')) {
              displayRole = 'Organisation Contributor';  
            } else if (orgMember.roles?.includes('agari-org-viewer')) {
              displayRole = 'Organisation Viewer';
            }
            
            if (displayRole) {
              const emailKey = orgMember.email;
              const userIdKey = orgMember.user_id;
              const combinedKey = `${orgMember.user_id}:${orgMember.email}`;
              
              orgRoleMap.set(emailKey, { role: displayRole, isOrgMember: true });
              orgRoleMap.set(userIdKey, { role: displayRole, isOrgMember: true });
              orgRoleMap.set(combinedKey, { role: displayRole, isOrgMember: true });
            }
          });
          
          const determineHighestRole = (user: any, projectRole: 'Admin' | 'Contributor' | 'Viewer') => {
            const userId = user.id || user.user_id;
            const userEmail = user.email;
            const combinedKey = `${userId}:${userEmail}`;
            
            let orgInfo = orgRoleMap.get(userEmail) || orgRoleMap.get(userId) || orgRoleMap.get(combinedKey);
            
            if (orgInfo?.isOrgMember) {
              const roleHierarchy = ['Owner', 'Organisation Admin', 'Organisation Contributor', 'Organisation Viewer'];
              if (roleHierarchy.includes(orgInfo.role)) {
                return orgInfo.role as ProjectMember['role'];
              }
            }
            
            return projectRole;
          };
          
          const determineUserName = (user: any) => {
            const key = `${user.id || user.user_id}:${user.email}`;
            const orgMember = orgMembers.find((m: any) => 
              m.user_id === (user.id || user.user_id) && m.email === user.email
            );
            
            if (orgMember) {
              const firstName = orgMember.attributes?.name?.[0] || '';
              const lastName = orgMember.attributes?.surname?.[0] || '';
              const fullName = `${firstName} ${lastName}`.trim();
              
              if (fullName) {
                return fullName;
              }
              
              if (orgMember.username && orgMember.username !== orgMember.email) {
                return orgMember.username;
              }
            }
            
            if (user.attributes) {
              const firstName = user.attributes.name?.[0] || '';
              const lastName = user.attributes.surname?.[0] || '';
              const fullName = `${firstName} ${lastName}`.trim();
              
              if (fullName) {
                return fullName;
              }
            }
            
            if (user.name && user.name !== user.email) {
              return user.name;
            }
            if (user.full_name && user.full_name !== user.email) {
              return user.full_name;
            }
            if (user.username && user.username !== user.email) {
              return user.username;
            }
            
            return user.email?.split('@')[0] || 'Unknown User';
          };
          
          const admins = (usersData.project_admins || []).map((user: any) => ({
            id: user.id || user.user_id,
            name: determineUserName(user),
            email: user.email,
            role: determineHighestRole(user, 'Admin'),
            status: 'Active' as const
          }));
          
          const contributors = (usersData.project_contributors || []).map((user: any) => ({
            id: user.id || user.user_id,
            name: determineUserName(user),
            email: user.email,
            role: determineHighestRole(user, 'Contributor'),
            status: 'Active' as const
          }));
          
          const viewers = (usersData.project_viewers || []).map((user: any) => ({
            id: user.id || user.user_id,
            name: determineUserName(user),
            email: user.email,
            role: determineHighestRole(user, 'Viewer'),
            status: 'Active' as const
          }));
          
          confirmedUsers = [...admins, ...contributors, ...viewers];
        }
        
        setMembers(confirmedUsers);
        
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load members');
      } finally {
        setLoading(false);
      }
    };

    fetchMembers();
  }, [projectId, refreshTrigger]);

  const handleManageRole = React.useCallback(async (member: ProjectMember) => {
    if (member.role === 'Owner') {
      return;
    }
    
    setLoadingRoles(true);
    
    try {
      let userData: any = null;
      
      try {
        const orgResponse = await folioApi.listOrganisationMembers('47a832e3-5ab2-495e-9120-dfdc382a55fd');
        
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
        const userRoles = [{ projectId: projectId!, role: member.role as 'Admin' | 'Contributor' | 'Viewer', active: true }];
        
        let currentProject: {id: string; title: string} | null = null;
        try {
          const response = await folioApi.getProject(projectId!);
          if (response.ok) {
            const projectData = await response.json();
            currentProject = { id: projectData.id, title: projectData.name || 'Current Project' };
          }
        } catch (error) {
        }
        
        setManageRoleDialog({
          open: true,
          member,
          projectRoles: userRoles,
          availableProjects: currentProject ? [currentProject] : []
        });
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
      
      setManageRoleDialog({
        open: true,
        member,
        projectRoles: userRoles,
        availableProjects: userAssignedProjects
      });
      
    } catch (error) {
      toast.error('Failed to load user project roles');
    } finally {
      setLoadingRoles(false);
    }
  }, []);

  const handleSaveRole = React.useCallback(async (newRole: string, isActive: boolean, projectRoles?: any[]) => {
    if (!manageRoleDialog.member || !projectId) return;
    
    const memberName = manageRoleDialog.member.name;
    
    try {
      const isOrgRole = newRole === 'project-admin' || newRole === 'project-contributor' || newRole === 'project-viewer';
      
      if (isOrgRole) {
        const orgRoleMap = {
          'project-admin': 'org-admin',
          'project-contributor': 'org-contributor', 
          'project-viewer': 'org-viewer'
        };
        
        const orgRole = orgRoleMap[newRole as keyof typeof orgRoleMap];
        
        await folioApi.addMemberToOrganisation('47a832e3-5ab2-495e-9120-dfdc382a55fd', {
          user_id: manageRoleDialog.member.id,
          email: manageRoleDialog.member.email,
          role: orgRole,
          redirect_uri: window.location.origin,
          send_email: false
        });
        
      } else if (projectRoles && projectRoles.length > 0) {
        const batchSize = 3;
        for (let i = 0; i < projectRoles.length; i += batchSize) {
          const batch = projectRoles.slice(i, i + batchSize);
          await Promise.allSettled(
            batch.map(async (projectRole) => {
              if (projectRole.active) {
                try {
                  await projectService.changeUserRole(
                    projectRole.projectId, 
                    manageRoleDialog.member!.id, 
                    projectRole.role,
                    true
                  );
                } catch (error) {
                }
              }
            })
          );
        }
      } else {
        await projectService.changeUserRole(
          projectId, 
          manageRoleDialog.member.id, 
          newRole, 
          true
        );
      }
      
      toast.success(`Successfully updated role for ${memberName}`);
      setManageRoleDialog({ open: false, member: null, projectRoles: [], availableProjects: [] });
      
      const usersResponse = await folioApi.listProjectUsers(projectId);
      
      let confirmedUsers: ProjectMember[] = [];
      
      if (usersResponse.ok) {
        const usersData = await usersResponse.json();
        
        const mapUserData = (users: any[], role: ProjectMember['role']) => 
          (users || []).map((user: any) => ({
            id: user.id || user.user_id,
            name: user.name || user.username || user.full_name || user.email?.split('@')[0] || 'Unknown User',
            email: user.email,
            role,
            status: 'Active' as const
          }));

        const admins = mapUserData(usersData.project_admins, 'Admin');
        const contributors = mapUserData(usersData.project_contributors, 'Contributor');
        const viewers = mapUserData(usersData.project_viewers, 'Viewer');
        
        confirmedUsers = [...admins, ...contributors, ...viewers];
      }
      
      setMembers(confirmedUsers);
    } catch (error) {
      toast.error(`Failed to update role for ${memberName}`);
      setManageRoleDialog({ open: false, member: null, projectRoles: [], availableProjects: [] });
    }
  }, [manageRoleDialog.member, projectId]);

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'Owner':
        return (
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-gray-500 dark:text-gray-400">
            <path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z"></path>
          </svg>
        );
      case 'Organisation Admin':
      case 'Admin':
        return (
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-gray-500 dark:text-gray-400">
            <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path>
          </svg>
        );
      case 'Organisation Contributor':
      case 'Contributor':
        return (
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-gray-500 dark:text-gray-400">
            <path d="m12 19 7-7 3 3-7 7-3-3z"></path>
            <path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"></path>
            <path d="m2 2 7.586 7.586"></path>
            <circle cx="11" cy="11" r="2"></circle>
          </svg>
        );
      case 'Organisation Viewer':
      case 'Viewer':
        return (
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-gray-500 dark:text-gray-400">
            <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path>
            <circle cx="12" cy="12" r="3"></circle>
          </svg>
        );
      case 'Mixed':
        return (
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-gray-500 dark:text-gray-400">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
            <circle cx="9" cy="7" r="4"></circle>
            <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
          </svg>
        );
      default:
        return <div className="h-4 w-4 rounded-full border border-gray-300 dark:border-gray-600"></div>;
    }
  };

  const getStatusBadge = (status: string) => {
    const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium";
    switch (status) {
      case 'Active':
        return `${baseClasses} bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200`;
      case 'Inactive':
        return `${baseClasses} bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200`;
      case 'Pending':
        return `${baseClasses} bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200`;
      default:
        return `${baseClasses} bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200`;
    }
  };

  if (error) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Members</CardTitle>
          <CardDescription>Manage who has access to this project.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-sm text-red-600 dark:text-red-400 mb-4">{error}</p>
            <Button onClick={() => window.location.reload()} variant="outline">
              Try Again
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="w-full">
        <CardHeader>
          <div className="flex justify-between items-start">
            <div className="flex flex-col space-y-1.5">
              <CardTitle>Members</CardTitle>
              <CardDescription>Manage who has access to this project.</CardDescription>
            </div>
            <Button onClick={onInviteMembers} className="bg-green-800 hover:bg-green-900 text-white">
              <Plus className="mr-2 h-4 w-4" />
              Invite Members
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-800">
                  <th className="h-12 px-4 text-left align-middle text-sm font-medium text-gray-500 dark:text-gray-400">Name</th>
                  <th className="h-12 px-4 text-left align-middle text-sm font-medium text-gray-500 dark:text-gray-400">Role</th>
                  <th className="h-12 px-4 text-left align-middle text-sm font-medium text-gray-500 dark:text-gray-400">Status</th>
                  <th className="h-12 px-4 text-right align-middle text-sm font-medium text-gray-500 dark:text-gray-400">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                {members.map((member) => (
                  <tr key={member.id} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                    <td className="px-6 py-4">
                      <div>
                        <div className="text-base font-medium text-gray-900 dark:text-gray-100">{member.name}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">{member.email}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        {getRoleIcon(member.role)}
                        <div>
                          <div className="text-base font-medium text-gray-900 dark:text-gray-100">{member.role}</div>
                          {(member.role === 'Owner' || member.role === 'Organisation Admin' || member.role === 'Organisation Contributor' || member.role === 'Organisation Viewer') && (
                            <div className="text-sm text-gray-500 dark:text-gray-400">
                              All projects
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={getStatusBadge(member.status || 'Active')}>
                        {member.status || 'Active'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40 z-50">
                          {member.status !== 'Pending' && (
                            <DropdownMenuItem 
                              onClick={() => handleManageRole(member)} 
                              className={member.role === 'Owner' ? 'cursor-not-allowed text-gray-400' : 'cursor-pointer'}
                              disabled={loadingRoles || member.role === 'Owner'}
                            >
                              {loadingRoles ? 'Loading...' : 'Manage role'}
                            </DropdownMenuItem>
                          )}
                          {member.status === 'Pending' ? (
                            <>
                              <DropdownMenuItem className="cursor-pointer">
                                Resend invitation
                              </DropdownMenuItem>
                              <DropdownMenuItem className="cursor-pointer text-red-600">
                                Cancel invitation
                              </DropdownMenuItem>
                            </>
                          ) : (
                            <>
                              <DropdownMenuItem 
                                onClick={() => onDisableUser(member.id)} 
                                className={member.role === 'Owner' ? 'cursor-not-allowed text-gray-400' : 'cursor-pointer'}
                                disabled={member.role === 'Owner'}
                              >
                                Disable user
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={() => onDeleteUser(member.id)} 
                                className={member.role === 'Owner' ? 'cursor-not-allowed text-gray-400' : 'cursor-pointer text-red-600'}
                                disabled={member.role === 'Owner'}
                              >
                                Delete user
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <ManageRoleDialog
      open={manageRoleDialog.open}
      onOpenChange={(open) => setManageRoleDialog({ open, member: manageRoleDialog.member, projectRoles: [], availableProjects: [] })}
      memberName={manageRoleDialog.member?.name || ''}
      currentRole={manageRoleDialog.member?.role || ''}
      isActive={manageRoleDialog.member?.status === 'Active'}
      projectRoles={manageRoleDialog.projectRoles}
      availableProjects={manageRoleDialog.availableProjects}
      projectId={projectId}
      onSave={handleSaveRole}
    />
    </>
  );
};
