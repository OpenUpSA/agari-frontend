import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Plus, MoreHorizontal, Pencil } from 'lucide-react';
import { ManageRoleDialog } from '@/components/custom/project/ManageRoleDialog';
import { folioApi } from '@/utils/apiClient';
import { projectService } from '@/services/projectService';
import { organisationService } from '@/services/organisationService';
import { toast } from 'sonner';

export type ProjectMember = {
  id: string;
  name: string;
  email: string;
  role: 'Owner' | 'Organisation Admin' | 'Admin' | 'Contributor' | 'Viewer';
  organizationRole?: 'org-owner' | 'org-admin' | 'org-contributor' | 'org-viewer';
  status?: 'Active' | 'Invited' | 'Inactive';
}

interface MembersTableProps {
  members: ProjectMember[];
  projectId: string;
  organisationId?: string;
  onInviteMembers: () => void;
  onManageRole?: (memberId: string) => void;
  onDisableUser?: (memberId: string) => void;
  onDeleteUser?: (memberId: string) => void;
  onMemberUpdated?: () => void;
  onError?: (message: string) => void;
  refreshTrigger?: number;
  onMemberAccepted?: () => void;
}

const getRoleDescription = (role: string): string => {
  const descriptions = {
    'Owner': 'Has full access to the organization and all projects.',
    'Organisation Admin': 'Can manage organisation settings, members, and all projects.',
    'Organisation Contributor': 'Can upload data to all current and future projects.',
    'Organisation Viewer': 'Can view data from all projects.',
    'Admin': 'Can edit project details, add members, and upload data to this project.',
    'Contributor': 'Can upload data to this project.',
    'Viewer': 'Can view and download data from this project.',
    'Mixed': 'This user has different roles across multiple projects.'
  };
  return descriptions[role as keyof typeof descriptions] || '';
};

export const ProjectMembersTable: React.FC<MembersTableProps> = ({ 
  members, 
  projectId,
  organisationId,
  onInviteMembers,
  onManageRole = () => {},
  onDisableUser = () => {},
  onDeleteUser = () => {},
  onMemberUpdated = () => {},
  onError = () => {},
  refreshTrigger = 0,
  onMemberAccepted
}) => {
  const [manageRoleDialog, setManageRoleDialog] = useState<{
    open: boolean;
    member: ProjectMember | null;
  }>({ open: false, member: null });
  const [availableProjects, setAvailableProjects] = useState<Array<{id: string; title: string}>>([]);
  const [userProjectRoles, setUserProjectRoles] = useState<Array<{projectId: string; role: 'Admin' | 'Contributor' | 'Viewer'; active: boolean}>>([]);
  const [loadingRoles, setLoadingRoles] = useState(false);
  const [userSpecificProjects, setUserSpecificProjects] = useState<Array<{id: string; title: string}>>([]);
  const [organizationMembers, setOrganizationMembers] = useState<Map<string, string>>(new Map());
  const [hoveredMember, setHoveredMember] = useState<string | null>(null);

  const [pendingInvites, setPendingInvites] = useState<Array<{
    email: string;
    role: string;
    invitedAt: number;
  }>>([]);

  React.useEffect(() => {
    if (projectId) {
      const storageKey = `agari_pending_project_invites_${projectId}`;
      const saved = localStorage.getItem(storageKey);
      
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          
          const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
          const validInvites = parsed.filter((invite: any) => 
            invite.invitedAt > thirtyDaysAgo
          );
          
          setPendingInvites(validInvites);
          
          if (validInvites.length !== parsed.length) {
            localStorage.setItem(storageKey, JSON.stringify(validInvites));
          }
        } catch (error) {
          console.error('Failed to load pending invites from localStorage:', error);
          localStorage.removeItem(storageKey);
        }
      }
    }
  }, [projectId, refreshTrigger]);

  React.useEffect(() => {
    if (projectId && pendingInvites.length >= 0) {
      const storageKey = `agari_pending_project_invites_${projectId}`;
      
      if (pendingInvites.length === 0) {
        localStorage.removeItem(storageKey);
      } else {
        localStorage.setItem(storageKey, JSON.stringify(pendingInvites));
      }
    }
  }, [pendingInvites, projectId]);

  React.useEffect(() => {
    if (members.length > 0 && pendingInvites.length > 0) {
      const memberEmails = new Set(members.map(m => m.email.toLowerCase()));
      
      const invitesToRemove = pendingInvites.filter(invite => 
        memberEmails.has(invite.email.toLowerCase())
      );
      
      if (invitesToRemove.length > 0) {
        setPendingInvites(prev => 
          prev.filter(invite => !memberEmails.has(invite.email.toLowerCase()))
        );
        
        if (onMemberAccepted) {
          onMemberAccepted();
        }
      }
    }
  }, [members, pendingInvites, onMemberAccepted]);

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const response = await folioApi.listProjects({ limit: 1000 });
        
        if (!response.ok) {
          throw new Error('Failed to fetch projects');
        }
        
        const projectsData = await response.json();
        const projects = (projectsData.projects || []).map((p: any) => ({
          id: p.id,
          title: p.name
        }));
        setAvailableProjects(projects);
      } catch (error) {
        console.error('Failed to fetch projects:', error);
        setAvailableProjects([]);
      }
    };

    fetchProjects();
  }, []);

  useEffect(() => {
    const fetchOrganizationMembers = async () => {
      if (!organisationId) return;
      
      try {
        const orgMembers = await organisationService.listOrganisationMembers(organisationId);
        const roleMap = new Map<string, string>();
        
        orgMembers.forEach(member => {
          if (member.role) {
            roleMap.set(member.user_id, member.role);
          }
        });
        
        setOrganizationMembers(roleMap);
      } catch (error) {
        if (error instanceof Error && (
          error.message.includes('FORBIDDEN_REQUEST') || 
          error.message.includes('403') || 
          error.message.includes('Access denied')
        )) {
          setOrganizationMembers(new Map());
        } else {
          console.error('Failed to fetch organization members:', error);
          setOrganizationMembers(new Map());
        }
      }
    };

    fetchOrganizationMembers();
  }, [organisationId]);

  const handleManageRole = async (member: ProjectMember) => {
    if (member.status === 'Invited') {
      return;
    }
    
    setLoadingRoles(true);
    setUserSpecificProjects([]);
    setUserProjectRoles([]);
    
    try {
      let userRoles: Array<{projectId: string; role: 'Admin' | 'Contributor' | 'Viewer'; active: boolean}> = [];
      if (organisationId) {
        try {
          const orgResponse = await folioApi.listOrganisationMembers(organisationId);
          if (orgResponse.ok) {
            const orgData = await orgResponse.json();
            const orgMembers = Array.isArray(orgData) ? orgData : orgData.members || orgData.users || [];
            
            const targetUser = orgMembers.find((m: any) => 
              m.user_id === member.id && m.email === member.email
            );
            
            if (targetUser) {
              const userAttributes = targetUser.attributes || {};
              
              if (userAttributes['project-admin'] && Array.isArray(userAttributes['project-admin'])) {
                userAttributes['project-admin'].forEach((projectId: string) => {
                  userRoles.push({ projectId, role: 'Admin', active: true });
                });
              }

              if (userAttributes['project-contributor'] && Array.isArray(userAttributes['project-contributor'])) {
                userAttributes['project-contributor'].forEach((projectId: string) => {
                  userRoles.push({ projectId, role: 'Contributor', active: true });
                });
              }
              
              if (userAttributes['project-viewer'] && Array.isArray(userAttributes['project-viewer'])) {
                userAttributes['project-viewer'].forEach((projectId: string) => {
                  userRoles.push({ projectId, role: 'Viewer', active: true });
                });
              }
            }
          }
        } catch (error) {
          if (error instanceof Error && (
            error.message.includes('FORBIDDEN_REQUEST') || 
            error.message.includes('403') || 
            error.message.includes('Access denied')
          )) {
          } else {
            console.warn('Failed to fetch organization members for role management:', error);
          }
        }
      }

      if (userRoles.length === 0) {
        let mappedRole: 'Admin' | 'Contributor' | 'Viewer' = 'Viewer';
        if (member.role === 'Admin') {
          mappedRole = 'Admin';
        } else if (member.role === 'Contributor') {
          mappedRole = 'Contributor';
        } else if (member.role === 'Viewer') {
          mappedRole = 'Viewer';
        }
        
        userRoles.push({ 
          projectId, 
          role: mappedRole, 
          active: member.status === 'Active' || !member.status 
        });
      }
      
      const availableProjectIds = new Set(availableProjects.map(p => p.id));
      const missingProjectIds = userRoles
        .map(ur => ur.projectId)
        .filter(id => !availableProjectIds.has(id));
      
      if (missingProjectIds.length > 0) {
        const fetchedProjects = await Promise.all(
          missingProjectIds.map(async (projectId) => {
            try {
              const response = await folioApi.getProject(projectId);
              if (response.ok) {
                const projectData = await response.json();
                return {
                  id: projectData.id,
                  title: projectData.name || projectData.title || 'Untitled Project'
                };
              }
            } catch (error) {
              console.warn(`Failed to fetch project ${projectId}:`, error);
            }
            return null;
          })
        );
        
        const newProjects = fetchedProjects.filter((p): p is {id: string; title: string} => p !== null);
        setUserSpecificProjects(newProjects);
      }
      
      setUserProjectRoles(userRoles);
      setManageRoleDialog({ open: true, member });
      
    } catch (error) {
      console.error('Failed to load user project roles:', error);
      toast.error('Failed to load user project roles');
    } finally {
      setLoadingRoles(false);
    }
  };

  const handleSaveRole = async (role: string, isActive: boolean, projectRoles?: any[]) => {
    if (!manageRoleDialog.member) return;
    
    const memberName = manageRoleDialog.member.name;
    const memberId = manageRoleDialog.member.id;
    
    try {
      if (projectRoles && projectRoles.length > 0) {
        for (const projectRole of projectRoles) {
          if (projectRole.active) {
            try {
              await projectService.changeUserRole(
                projectRole.projectId, 
                memberId, 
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
          memberId, 
          role, 
          true
        );
      }

      if (typeof window !== 'undefined') {
        try {
          const invalidateEvent = new CustomEvent('invalidate-user-info', { 
            detail: { projectId, userId: memberId, reason: 'role_changed' } 
          });
          window.dispatchEvent(invalidateEvent);
          
          window.dispatchEvent(new Event('refetch-user'));
          
        } catch (error) {
        }
      }
      
      toast(
        <div className="flex items-start">
          <div className="flex-shrink-0 pt-0.5 text-green-600 dark:text-green-400">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <path d="m9 11 3 3L22 4"></path>
            </svg>
          </div>
          <div className="ml-3 flex-1">
            <p className="text-sm font-semibold">Successfully updated role for {memberName}</p>
          </div>
        </div>
      );
      
      setManageRoleDialog({ open: false, member: null });
      
      onMemberUpdated();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update user role';
      onError(errorMessage);
      toast.error(`Failed to update role for ${memberName}`);
      console.error('Failed to change user role:', error);
    }
  };

  const handleDeleteMember = async (member: ProjectMember) => {
    if (member.id.startsWith('pending-')) {
      setPendingInvites(prev => 
        prev.filter(invite => invite.email !== member.email)
      );
      toast.success(`Removed pending invitation for ${member.email}`);
      return;
    }

    onDeleteUser(member.id);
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
      case 'Invited':
        return `${baseClasses} bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200`;
      default:
        return `${baseClasses} bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200`;
    }
  };

  const pendingMembersFromState: ProjectMember[] = pendingInvites.map(invite => ({
    id: `pending-${invite.email}`,
    name: invite.email && typeof invite.email === 'string' ? 
      invite.email.split('@')[0].charAt(0).toUpperCase() + invite.email.split('@')[0].slice(1) : 
      'Unknown User',
    email: invite.email || '',
    role: invite.role as any,
    status: 'Invited',
  }));
  
  const allMembers = [...pendingMembersFromState, ...members];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Members</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Manage who has access to this project.</p>
        </div>
        <Button onClick={onInviteMembers} className="bg-green-800 hover:bg-green-800 text-white">
          <Plus className="mr-2 h-4 w-4" />
          Invite Members
        </Button>
      </div>
      
      <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-visible">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-800">
              <th className="h-12 px-6 text-left align-middle font-medium text-gray-500 dark:text-gray-400 relative overflow-hidden">
                Name
              </th>
              <th className="h-12 px-6 text-left align-middle font-medium text-gray-500 dark:text-gray-400 relative overflow-hidden">
                Role
              </th>
              <th className="h-12 px-6 text-left align-middle font-medium text-gray-500 dark:text-gray-400 relative overflow-hidden">
                Status
              </th>
              <th className="h-12 px-6 text-right align-middle font-medium text-gray-500 dark:text-gray-400 relative overflow-hidden">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
            {allMembers.length > 0 ? (
              allMembers.map((member) => (
                <tr key={member.id} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                  <td className="px-6 py-4">
                    <div>
                      <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {member.name}
                      </div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">
                        {member.email}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <div 
                        className="relative"
                        onMouseEnter={() => setHoveredMember(`${member.id}-${member.role.toLowerCase()}`)}
                        onMouseLeave={() => setHoveredMember(null)}
                      >
                        {getRoleIcon(member.role)}
                        {hoveredMember === `${member.id}-${member.role.toLowerCase()}` && (
                          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 text-sm text-white bg-gray-900 rounded-md whitespace-nowrap z-50 shadow-lg">
                            {getRoleDescription(member.role)}
                            <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                          </div>
                        )}
                      </div>
                      <div>
                        <div className="text-sm text-gray-900 dark:text-gray-100">
                          {member.role}
                        </div>
                        {member.status !== 'Invited' && (
                          <div className="text-sm text-gray-500 dark:text-gray-400">
                            {(() => {
                              const orgRole = organizationMembers.get(member.id);
                              if (orgRole && ['Owner', 'Organisation Admin', 'Organisation Contributor', 'Organisation Viewer'].includes(orgRole)) {
                                return 'All projects';
                              }
                              return 'Project specific';
                            })()}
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
                        {member.status !== 'Invited' && member.role !== 'Owner' && (
                          <DropdownMenuItem 
                            onClick={() => handleManageRole(member)}
                            className="cursor-pointer"
                            disabled={loadingRoles}
                          >
                            {loadingRoles ? 'Loading...' : 'Manage role'}
                          </DropdownMenuItem>
                        )}
                        {member.status === 'Invited' ? (
                          <DropdownMenuItem 
                            onClick={() => handleDeleteMember(member)}
                            className="cursor-pointer text-red-600 focus:text-red-600"
                          >
                            Revoke invitation
                          </DropdownMenuItem>
                        ) : (
                          <>
                            <DropdownMenuItem 
                              onClick={() => onDisableUser(member.id)}
                              className="cursor-pointer"
                            >
                              Disable user
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => handleDeleteMember(member)}
                              className="cursor-pointer text-red-600 focus:text-red-600"
                            >
                              Delete user
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} className="px-6 py-12 text-center text-sm text-gray-500 dark:text-gray-400">
                  No members found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <ManageRoleDialog
        open={manageRoleDialog.open}
        onOpenChange={(open) => setManageRoleDialog({ open, member: manageRoleDialog.member })}
        memberName={manageRoleDialog.member?.name || ''}
        currentRole={manageRoleDialog.member?.role || ''}
        isActive={manageRoleDialog.member?.status === 'Active'}
        projectRoles={userProjectRoles}
        availableProjects={[...availableProjects, ...userSpecificProjects]}
        projectId={projectId}
        onSave={handleSaveRole}
      />
    </div>
  );
};

export default ProjectMembersTable;
