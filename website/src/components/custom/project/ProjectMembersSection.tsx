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
  role: 'Owner' | 'Organisation Admin' | 'Admin' | 'Contributor' | 'Viewer';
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
        
        const usersResponse = await folioApi.listProjectUsers(projectId);
        
        let confirmedUsers: ProjectMember[] = [];
        if (usersResponse.ok) {
          const usersData = await usersResponse.json();
          
          const admins = (usersData.project_admins || []).map((user: any) => ({
            id: user.id || user.user_id,
            name: user.name || user.username || user.full_name || user.email?.split('@')[0] || 'Unknown User',
            email: user.email,
            role: 'Admin',
            status: 'Active'
          }));
          
          const contributors = (usersData.project_contributors || []).map((user: any) => ({
            id: user.id || user.user_id,
            name: user.name || user.username || user.full_name || user.email?.split('@')[0] || 'Unknown User',
            email: user.email,
            role: 'Contributor',
            status: 'Active'
          }));
          
          const viewers = (usersData.project_viewers || []).map((user: any) => ({
            id: user.id || user.user_id,
            name: user.name || user.username || user.full_name || user.email?.split('@')[0] || 'Unknown User',
            email: user.email,
            role: 'Viewer',
            status: 'Active'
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

  const handleManageRole = async (member: ProjectMember) => {
    setLoadingRoles(true);
    
    try {
      const userResponse = await folioApi.getUser(member.id);
      if (!userResponse.ok) throw new Error('Failed to fetch user');
      
      const userData = await userResponse.json();
      const attributes = userData.attributes || {};
      
      const userRoles: Array<{projectId: string; role: 'Admin' | 'Contributor' | 'Viewer'; active: boolean}> = [];
      const projectRoleMap = new Map<string, 'Admin' | 'Contributor' | 'Viewer'>();

      ['project-viewer', 'project-contributor', 'project-admin'].forEach(attrKey => {
        if (attributes[attrKey] && Array.isArray(attributes[attrKey])) {
          const role = attrKey === 'project-admin' ? 'Admin' : 
                      attrKey === 'project-contributor' ? 'Contributor' : 'Viewer';
          attributes[attrKey].forEach((projectId: string) => {
            // Always overwrite with the current role (later processed roles win)
            projectRoleMap.set(projectId, role);
          });
        }
      });

      projectRoleMap.forEach((role, projectId) => {
        userRoles.push({ projectId, role, active: true });
      });
      
      const projectsResponse = await folioApi.listProjects({ limit: 1000 });
      const projectsData = await projectsResponse.json();
      let allProjects = (projectsData.projects || []).map((p: any) => ({
        id: p.id,
        title: p.name
      }));
      
      const availableIds = new Set(allProjects.map((p: any) => p.id));
      const missingIds = userRoles.map(ur => ur.projectId).filter(id => !availableIds.has(id));
      
      if (missingIds.length > 0) {
        const fetchedProjects = await Promise.all(
          missingIds.map(async (projectId) => {
            try {
              const response = await folioApi.getProject(projectId);
              if (response.ok) {
                const projectData = await response.json();
                return { id: projectData.id, title: projectData.name || 'Untitled' };
              }
            } catch (error) {
              console.warn(`Failed to fetch project ${projectId}`);
            }
            return null;
          })
        );
        
        const validProjects = fetchedProjects.filter((p): p is {id: string; title: string} => p !== null);
        allProjects = [...allProjects, ...validProjects];
      }
      
      setManageRoleDialog({
        open: true,
        member,
        projectRoles: userRoles,
        availableProjects: allProjects
      });
      
    } catch (error) {
      console.error('Failed to fetch user project roles:', error);
      toast.error('Failed to load user project roles');
    } finally {
      setLoadingRoles(false);
    }
  };

  const handleSaveRole = async (newRole: string, isActive: boolean, projectRoles?: any[]) => {
    if (!manageRoleDialog.member || !projectId) return;
    
    const memberName = manageRoleDialog.member.name;
    
    try {
      if (projectRoles && projectRoles.length > 0) {
        for (const projectRole of projectRoles) {
          if (projectRole.active) {
            try {
              await projectService.changeUserRole(
                projectRole.projectId, 
                manageRoleDialog.member.id, 
                projectRole.role,
                true
              );
            } catch (error) {
              console.warn(`Failed to update role for project ${projectRole.projectId}:`, error);
            }
          }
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
      if (usersResponse.ok) {
        const usersData = await usersResponse.json();
        const admins = (usersData.project_admins || []).map((user: any) => ({
          id: user.id || user.user_id,
          name: user.name || user.username || user.full_name || user.email?.split('@')[0] || 'Unknown User',
          email: user.email,
          role: 'Admin',
          status: 'Active'
        }));
        const contributors = (usersData.project_contributors || []).map((user: any) => ({
          id: user.id || user.user_id,
          name: user.name || user.username || user.full_name || user.email?.split('@')[0] || 'Unknown User',
          email: user.email,
          role: 'Contributor',
          status: 'Active'
        }));
        const viewers = (usersData.project_viewers || []).map((user: any) => ({
          id: user.id || user.user_id,
          name: user.name || user.username || user.full_name || user.email?.split('@')[0] || 'Unknown User',
          email: user.email,
          role: 'Viewer',
          status: 'Active'
        }));
        setMembers([...admins, ...contributors, ...viewers]);
      }
    } catch (error) {
      toast.error(`Failed to update role for ${memberName}`);
      setManageRoleDialog({ open: false, member: null, projectRoles: [], availableProjects: [] });
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'Admin':
        return (
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-gray-500 dark:text-gray-400">
            <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path>
          </svg>
        );
      case 'Contributor':
        return (
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-gray-500 dark:text-gray-400">
            <path d="m12 19 7-7 3 3-7 7-3-3z"></path>
            <path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"></path>
            <path d="m2 2 7.586 7.586"></path>
            <circle cx="11" cy="11" r="2"></circle>
          </svg>
        );
      case 'Viewer':
        return (
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-gray-500 dark:text-gray-400">
            <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path>
            <circle cx="12" cy="12" r="3"></circle>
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
                        <div className="text-sm font-medium text-gray-900 dark:text-gray-100">{member.name}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">{member.email}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        {getRoleIcon(member.role)}
                        <div>
                          <div className="text-sm text-gray-900 dark:text-gray-100">{member.role}</div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">All projects</div>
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
                          {member.role !== 'Owner' && (
                            <DropdownMenuItem onClick={() => handleManageRole(member)} className="cursor-pointer" disabled={loadingRoles}>
                              {loadingRoles ? 'Loading...' : 'Manage role'}
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onClick={() => onDisableUser(member.id)} className="cursor-pointer">
                            Disable user
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => onDeleteUser(member.id)} className="cursor-pointer text-red-600">
                            Delete user
                          </DropdownMenuItem>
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