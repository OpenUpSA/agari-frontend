import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Plus, MoreHorizontal, Slash } from 'lucide-react';
import { ManageRoleDialog } from '@/components/custom/project/ManageRoleDialog';
import { platformApi } from '@/utils/apiClient';
import { projectService } from '@/services/projectService';
import { organisationService } from '@/services/organisationService';
import { inviteService } from '@/services/inviteService';
import { usePermissions } from '@/hooks/usePermissions';
import { useUser } from '@/components/providers/UserProvider';
import { toast } from 'sonner';
import { getUserRoleInfo } from '@/utils/roleHelpers';
import { Spinner } from '@/components/custom';

export type ProjectMember = {
  id: string;
  name: string;
  email: string;
  role: 'Owner' | 'Organisation Admin' | 'Organisation Contributor' | 'Organisation Viewer' | 'Admin' | 'Contributor' | 'Viewer' | 'Mixed' | 'Disabled';
  status?: 'Active' | 'Invited' | 'Inactive';
  projectCount?: number;
  showAllProjects?: boolean;
  originalRole?: string;
  isInherited?: boolean;
}

interface ProjectMembersSectionProps {
  projectId?: string;
  organizationId?: string;
  onInviteMembers?: () => void;
  onManageRole?: (memberId: string) => void;
  onDisableUser?: (memberId: string) => void;
  onDeleteUser?: (memberId: string) => void;
  refreshTrigger?: number;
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
    'Mixed': 'This user has different roles across multiple projects.',
    'Disabled': 'This user is disabled and has no access to the platform.'
  };
  return descriptions[role as keyof typeof descriptions] || '';
};

const getStatusDescription = (status: string): string => {
  const descriptions = {
    'Active': 'This user is active on the project.',
    'Invited': 'This user has a pending invitation.',
    'Inactive': 'This user is disabled and has no access to the platform.'
  };
  return descriptions[status as keyof typeof descriptions] || '';
};

export const ProjectMembersSection: React.FC<ProjectMembersSectionProps> = ({
  projectId,
  organizationId,
  onInviteMembers,
  onManageRole = () => {},
  onDisableUser = () => {},
  onDeleteUser = () => {},
  refreshTrigger = 0
}) => {
  const permissions = usePermissions();
  const { currentUser } = useUser();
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
  
  const [enrichedPendingMembers, setEnrichedPendingMembers] = useState<ProjectMember[]>([]);
  
  const [activityLog, setActivityLog] = useState<any[]>([]);

  const [projectCache, setProjectCache] = useState<Map<string, {id: string; title: string}>>(new Map());

  const batchFetchProjects = useCallback(async (projectIds: string[]): Promise<Array<{id: string; title: string}>> => {
    if (projectIds.length === 0) return [];

    const cached: Array<{id: string; title: string}> = [];
    const uncachedIds: string[] = [];
    
    projectIds.forEach(id => {
      const cachedProject = projectCache.get(id);
      if (cachedProject) {
        cached.push(cachedProject);
      } else {
        uncachedIds.push(id);
      }
    });
    
    if (uncachedIds.length === 0) return cached;
    
    const BATCH_SIZE = 3;
    const results: Array<{id: string; title: string}> = [];
    
    for (let i = 0; i < uncachedIds.length; i += BATCH_SIZE) {
      const batch = uncachedIds.slice(i, i + BATCH_SIZE);
      
      const batchResults = await Promise.allSettled(
        batch.map(async (projectId) => {
          try {
            const response = await platformApi.getProject(projectId);
            if (response.ok) {
              const projectData = await response.json();
              const project = { id: projectData.id, title: projectData.name || 'Untitled' };
              setProjectCache(prev => new Map(prev).set(projectId, project));
              return project;
            }
          } catch (error) {
            console.warn(`Failed to fetch project ${projectId}:`, error);
          }
          return null;
        })
      );
      
      const validResults = batchResults
        .filter((r): r is PromiseFulfilledResult<{id: string; title: string} | null> => 
          r.status === 'fulfilled' && r.value !== null)
        .map(r => r.value!);
      
      results.push(...validResults);
    }
    
    return [...cached, ...results];
  }, [projectCache]);

  const allMembers = useMemo(() => {
    return [...enrichedPendingMembers, ...members];
  }, [enrichedPendingMembers, members]);

  const isCurrentUser = useCallback((member: ProjectMember): boolean => {
    if (!currentUser) return false;
    return member.id === currentUser.id || 
           (member.email && typeof member.email === 'string' && 
            currentUser.email && typeof currentUser.email === 'string' && 
            member.email.toLowerCase() === currentUser.email.toLowerCase()) || false;
  }, [currentUser]);

  const canDisableUser = useCallback((): boolean => {
    if (!permissions.ready || !organizationId) return false;
    return permissions.canManageOrgMembers(organizationId);
  }, [permissions.ready, organizationId, permissions]);

  React.useEffect(() => {
    const loadActivityLog = async () => {
      if (!projectId) return;
      
      try {
        const response = await platformApi.getActivityLog(projectId);
        if (!response.ok) {
          console.warn('Failed to fetch activity log');
          return;
        }
        
        const data = await response.json();
        setActivityLog(data);
      } catch (error) {
        console.error('Failed to load activity log:', error);
      }
    };
    
    loadActivityLog();
    
    const interval = setInterval(loadActivityLog, 30000);
    return () => clearInterval(interval);
  }, [projectId, refreshTrigger]);

  React.useEffect(() => {
    const loadAndEnrichInvites = async () => {
      if (!projectId) return;
      
      try {
        const invitedUsers = new Map<string, any>();
        const acceptedEmails = new Set<string>();

      if (activityLog.length > 0) {
        activityLog.forEach(entry => {
          if (entry.log_type === 'user_accepted' || entry.log_type === 'user_added') {
            try {
              const logData = JSON.parse(entry.log_entry);
              const email = logData.email || logData.user_email || logData.target_email;
              if (email) {
                acceptedEmails.add(email.toLowerCase());
              }
            } catch (error) {}
          }
        });

        activityLog.forEach(entry => {
          if (entry.log_type === 'user_invited') {
            try {
              const logData = JSON.parse(entry.log_entry);
              const email = logData.email || logData.target_email || logData.user_email;
              const role = logData.role || 'Viewer';

              if (email && !acceptedEmails.has(email.toLowerCase())) {
                const existingInvite = invitedUsers.get(email.toLowerCase());
                if (!existingInvite || new Date(entry.created_at) > new Date(existingInvite.invitedAt)) {
                  invitedUsers.set(email.toLowerCase(), {
                    email,
                    role,
                    invitedAt: entry.created_at
                  });
                }
              }
            } catch (error) {}
          }
        });
        }
        const storageKey = `agari_pending_project_invites_${projectId}`;
        const storedInvites = localStorage.getItem(storageKey);
        
        if (storedInvites) {
          try {
            const parsedInvites = JSON.parse(storedInvites);
            const recentInvites = parsedInvites.filter((invite: any) => {
              const inviteTime = new Date(invite.invitedAt).getTime();
              const tenMinutesAgo = Date.now() - (10 * 60 * 1000);
              return inviteTime > tenMinutesAgo;
            });
            
            recentInvites.forEach((invite: any) => {
              if (invite.email && !acceptedEmails.has(invite.email.toLowerCase())) {
                const existingInvite = invitedUsers.get(invite.email.toLowerCase());
                if (!existingInvite || new Date(invite.invitedAt) > new Date(existingInvite.invitedAt)) {
                  invitedUsers.set(invite.email.toLowerCase(), {
                    email: invite.email,
                    role: invite.role,
                    invitedAt: invite.invitedAt
                  });
                }
              }
            });
          } catch (error) {
            console.warn('Failed to parse stored invites:', error);
          }
        }

        const pendingInvites = Array.from(invitedUsers.values());
        
        if (organizationId && pendingInvites.length > 0) {
          try {
            const orgResponse = await platformApi.listOrganisationMembers(organizationId);
            
            if (orgResponse.ok) {
              const orgData = await orgResponse.json();
              const orgMembers = Array.isArray(orgData) ? orgData : orgData.members || orgData.users || [];
              
              const enrichedMembers = pendingInvites.map((invite, index) => {
                const emailStr = String(invite.email || '');
                const roleStr = String(invite.role || 'Viewer');
                
                const existingUser = orgMembers.find((m: any) => 
                  m.email?.toLowerCase() === emailStr.toLowerCase()
                );
                
                let displayName = emailStr.split('@')[0].charAt(0).toUpperCase() + emailStr.split('@')[0].slice(1);
                
                if (existingUser) {
                  const firstName = existingUser.attributes?.name?.[0] || '';
                  const lastName = existingUser.attributes?.surname?.[0] || '';
                  const fullName = `${firstName} ${lastName}`.trim();
                  
                  if (fullName) {
                    displayName = fullName;
                  } else if (existingUser.username && existingUser.username !== existingUser.email) {
                    displayName = existingUser.username;
                  }
                }
                
                return {
                  id: `pending-${emailStr}-${new Date(invite.invitedAt).getTime()}-${index}`,
                  name: displayName,
                  email: emailStr,
                  role: roleStr as ProjectMember['role'],
                  status: 'Invited' as const,
                  projectCount: 0,
                  showAllProjects: false,
                };
              });
              
              // Filter out users who are already in the confirmed members list
              const confirmedEmails = new Set(
                members.map(m => m.email?.toLowerCase()).filter(Boolean)
              );
              
              const filteredEnrichedMembers = enrichedMembers.filter(
                member => !confirmedEmails.has(member.email?.toLowerCase())
              );
              
              setEnrichedPendingMembers(filteredEnrichedMembers);
              return;
            }
          } catch (error) {
            console.error('Failed to enrich pending invites with user data:', error);
          }
        }
        
        const basicMembers = pendingInvites.map((invite, index) => {
          const emailStr = String(invite.email || '');
          const roleStr = String(invite.role || 'Viewer');
          
          return {
            id: `pending-${emailStr}-${new Date(invite.invitedAt).getTime()}-${index}`,
            name: emailStr ? 
              emailStr.split('@')[0].charAt(0).toUpperCase() + emailStr.split('@')[0].slice(1) : 
              'Unknown User',
            email: emailStr,
            role: roleStr as ProjectMember['role'],
            status: 'Invited' as const,
            projectCount: 0,
            showAllProjects: false,
          };
        });
        
        // Filter out users who are already in the confirmed members list
        const confirmedEmails = new Set(
          members.map(m => m.email?.toLowerCase()).filter(Boolean)
        );
        
        const filteredBasicMembers = basicMembers.filter(
          member => !confirmedEmails.has(member.email?.toLowerCase())
        );
        
        setEnrichedPendingMembers(filteredBasicMembers);
        
      } catch (error) {
        console.error('Failed to load pending invites:', error instanceof Error ? error.message : 'Unknown error');
      }
    };
    
    loadAndEnrichInvites();
  }, [projectId, organizationId, activityLog, refreshTrigger, members]);

useEffect(() => {
    const fetchMembers = async () => {
      if (!projectId) {
        setLoading(false);
        return;
      }
  
      try {
        setLoading(true);
        setError(null);
        
        const usersResponse = await platformApi.listProjectUsers(projectId);
        
        let confirmedUsers: ProjectMember[] = [];
        
        if (!usersResponse.ok) {
          throw new Error(`Failed to load project members: ${usersResponse.status}`);
        }
        
        const usersData = await usersResponse.json();
        
        const mapUserData = (user: any, projectRole: 'Admin' | 'Contributor' | 'Viewer') => {
          const userId = user.id || user.user_id;
          
          let displayName = user.email?.split('@')[0] || 'Unknown User';
          if (user.attributes) {
            const firstName = user.attributes.name?.[0] || '';
            const lastName = user.attributes.surname?.[0] || '';
            const fullName = `${firstName} ${lastName}`.trim();
            if (fullName) displayName = fullName;
          }
          
          let finalRole: ProjectMember['role'] = projectRole;
          let projectCount = 1;
          let showAllProjects = false;
          let isInherited = false;
          
          // Check for org-level roles (these are inherited)
          if (user.roles && Array.isArray(user.roles)) {
            if (user.roles.includes('agari-org-owner')) {
              finalRole = 'Owner';
              showAllProjects = true;
              isInherited = true;
            } else if (user.roles.includes('agari-org-admin')) {
              finalRole = 'Organisation Admin';
              showAllProjects = true;
              isInherited = true;
            } else if (user.roles.includes('agari-org-contributor')) {
              finalRole = 'Organisation Contributor';
              showAllProjects = true;
              isInherited = true;
            } else if (user.roles.includes('agari-org-viewer')) {
              finalRole = 'Organisation Viewer';
              showAllProjects = true;
              isInherited = true;
            }
          }
          
          // Check if explicitly assigned to THIS specific project
          if (!isInherited && user.attributes) {
            const adminProjects = user.attributes['project-admin'] || [];
            const contributorProjects = user.attributes['project-contributor'] || [];
            const viewerProjects = user.attributes['project-viewer'] || [];
            
            // If not explicitly in this project's attributes, they're inherited
            const hasExplicitProjectRole = 
              adminProjects.includes(projectId) ||
              contributorProjects.includes(projectId) ||
              viewerProjects.includes(projectId);
            
            if (!hasExplicitProjectRole) {
              isInherited = true;
            }
            
            const allProjects = new Set([
              ...adminProjects,
              ...contributorProjects,
              ...viewerProjects
            ]);
            
            projectCount = allProjects.size;
            
            if (projectCount > 1) {
              const rolesInProjects = [];
              if (adminProjects.length > 0) rolesInProjects.push('Admin');
              if (contributorProjects.length > 0) rolesInProjects.push('Contributor');
              if (viewerProjects.length > 0) rolesInProjects.push('Viewer');
              
              if (rolesInProjects.length > 1) {
                finalRole = 'Mixed';
              }
            }
          }
          
          return {
            id: userId,
            name: displayName,
            email: user.email,
            role: finalRole,
            status: 'Active' as const,
            projectCount,
            showAllProjects,
            isInherited
          };
        };
        
        const admins = (usersData.project_admins || []).map((user: any) => mapUserData(user, 'Admin'));
        const contributors = (usersData.project_contributors || []).map((user: any) => mapUserData(user, 'Contributor'));
        const viewers = (usersData.project_viewers || []).map((user: any) => mapUserData(user, 'Viewer'));
        
        confirmedUsers = [...admins, ...contributors, ...viewers];
        
        setMembers(confirmedUsers);
        setLoading(false);

        if (organizationId) {
          setTimeout(async () => {
            try {
              const orgResponse = await platformApi.listOrganisationMembers(organizationId);
              
              if (orgResponse.ok) {
                const orgData = await orgResponse.json();
                const orgMembersData = Array.isArray(orgData) ? orgData : orgData.members || orgData.users || [];
                
                const orgMemberMap = new Map<string, any>();
                orgMembersData.forEach((orgMember: any) => {
                  const key = `${orgMember.user_id}:${orgMember.email}`;
                  orgMemberMap.set(key, orgMember);
                });
                
                const enrichUser = (user: any, projectRole: 'Admin' | 'Contributor' | 'Viewer') => {
                  const userId = user.id || user.user_id;
                  const key = `${userId}:${user.email}`;
                  const orgMember = orgMemberMap.get(key);
                  
                  let displayName = user.email?.split('@')[0] || 'Unknown User';
                  
                  if (orgMember?.attributes) {
                    const firstName = orgMember.attributes.name?.[0] || '';
                    const lastName = orgMember.attributes.surname?.[0] || '';
                    const fullName = `${firstName} ${lastName}`.trim();
                    if (fullName) displayName = fullName;
                  } else if (user.attributes) {
                    const firstName = user.attributes.name?.[0] || '';
                    const lastName = user.attributes.surname?.[0] || '';
                    const fullName = `${firstName} ${lastName}`.trim();
                    if (fullName) displayName = fullName;
                  }
                  
                  let roleInfo;
                  if (orgMember) {
                    roleInfo = getUserRoleInfo(orgMember);
                  } else {
                    let finalRole: ProjectMember['role'] = projectRole;
                    let projectCount = 1;
                    let showAllProjects = false;
                    
                    if (user.roles && Array.isArray(user.roles)) {
                      if (user.roles.includes('agari-org-owner')) {
                        finalRole = 'Owner';
                        showAllProjects = true;
                      } else if (user.roles.includes('agari-org-admin')) {
                        finalRole = 'Organisation Admin';
                        showAllProjects = true;
                      } else if (user.roles.includes('agari-org-contributor')) {
                        finalRole = 'Organisation Contributor';
                        showAllProjects = true;
                      } else if (user.roles.includes('agari-org-viewer')) {
                        finalRole = 'Organisation Viewer';
                        showAllProjects = true;
                      }
                    }
                    
                    roleInfo = { displayRole: finalRole, projectCount, showAllProjects };
                  }
                  
                  return {
                    id: userId,
                    name: displayName,
                    email: user.email,
                    role: roleInfo.displayRole,
                    status: 'Active' as const,
                    projectCount: roleInfo.projectCount,
                    showAllProjects: roleInfo.showAllProjects
                  };
                };
                
                const enrichedAdmins = (usersData.project_admins || []).map((user: any) => enrichUser(user, 'Admin'));
                const enrichedContributors = (usersData.project_contributors || []).map((user: any) => enrichUser(user, 'Contributor'));
                const enrichedViewers = (usersData.project_viewers || []).map((user: any) => enrichUser(user, 'Viewer'));
                
                setMembers([...enrichedAdmins, ...enrichedContributors, ...enrichedViewers]);
              }
            } catch (orgError) {
              console.warn('Failed to load org enrichment:', orgError);
            }
          }, 500);
        }
        
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load members');
        setLoading(false);
      }
    };
  
    fetchMembers();
  }, [projectId, organizationId, refreshTrigger]);

  const handleManageRole = React.useCallback(async (member: ProjectMember) => {
    if (member.role === 'Owner' || member.status === 'Invited') return;
    
    setLoadingRoles(true);
    
    try {
      let userData: any = null;
      
      if (organizationId) {
        try {
          const orgResponse = await platformApi.listOrganisationMembers(organizationId);
          
          if (orgResponse.ok) {
            const orgData = await orgResponse.json();
            const orgMembers = Array.isArray(orgData) ? orgData : orgData.members || orgData.users || [];
            
            userData = orgMembers.find((m: any) => 
              m.user_id === member.id && m.email === member.email
            );
          }
        } catch (error) {}
      }
      
      if (!userData) {
        try {
          const currentProjectResponse = await platformApi.listProjectUsers(projectId!);
          if (currentProjectResponse.ok) {
            const currentProjectData = await currentProjectResponse.json();
            
            const allUsers = [
              ...(currentProjectData.project_admins || []).map((u: any) => ({ ...u, currentRole: 'Admin' })),
              ...(currentProjectData.project_contributors || []).map((u: any) => ({ ...u, currentRole: 'Contributor' })),
              ...(currentProjectData.project_viewers || []).map((u: any) => ({ ...u, currentRole: 'Viewer' }))
            ];
            
            const fullUserData = allUsers.find((u: any) => u.email === member.email);
            
            if (fullUserData && fullUserData.attributes) {
              const attributes = fullUserData.attributes;
              const userRoles: Array<{projectId: string; role: 'Admin' | 'Contributor' | 'Viewer'; active: boolean}> = [];
              
              if (attributes['project-admin'] && Array.isArray(attributes['project-admin'])) {
                attributes['project-admin'].forEach((pid: string) => {
                  userRoles.push({ projectId: pid, role: 'Admin', active: true });
                });
              }

              if (attributes['project-contributor'] && Array.isArray(attributes['project-contributor'])) {
                attributes['project-contributor'].forEach((pid: string) => {
                  userRoles.push({ projectId: pid, role: 'Contributor', active: true });
                });
              }
              
              if (attributes['project-viewer'] && Array.isArray(attributes['project-viewer'])) {
                attributes['project-viewer'].forEach((pid: string) => {
                  userRoles.push({ projectId: pid, role: 'Viewer', active: true });
                });
              }
            
              const userAssignedProjectIds = userRoles.map(ur => ur.projectId);
              const userAssignedProjects = await batchFetchProjects(userAssignedProjectIds);
              
              setManageRoleDialog({
                open: true,
                member,
                projectRoles: userRoles,
                availableProjects: userAssignedProjects
              });
              return;
            }
          }
        } catch (error) {}
        
        const userRoles = [{ projectId: projectId!, role: member.role === 'Mixed' ? 'Admin' : member.role as 'Admin' | 'Contributor' | 'Viewer', active: true }];
        
        let currentProject: {id: string; title: string} | null = null;
        try {
          const response = await platformApi.getProject(projectId!);
          if (response.ok) {
            const projectData = await response.json();
            currentProject = { id: projectData.id, title: projectData.name || 'Current Project' };
          }
        } catch (error) {}
        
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
      const userAssignedProjects = await batchFetchProjects(userAssignedProjectIds);
      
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
  }, [projectId]);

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
        
        if (!organizationId) {
          throw new Error('Organization ID is required for organization role changes');
        }

        await platformApi.addMemberToOrganisation(organizationId, {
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
                } catch (error) {}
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
      
      const usersResponse = await platformApi.listProjectUsers(projectId);
      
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

  const handleRemoveFromProject = async (member: ProjectMember) => {
    if (!projectId) return;

    try {
      await projectService.removeUserFromProject(projectId, member.id);
      
      toast.success(`Successfully removed ${member.name} from the project`);
      
      const usersResponse = await platformApi.listProjectUsers(projectId);
      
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
      toast.error(`Failed to remove ${member.name} from the project`);
    }
  };

  const handleDeleteMember = async (member: ProjectMember) => {
    if (!projectId) return;

    if (member.id.startsWith('pending-')) {
      toast.error('Cannot revoke pending invitations. They will expire automatically or be removed when accepted.');
      return;
    }
  };

  const getRoleIcon = (role: string, status?: string) => {
    if (role === 'Disabled' || status === 'Inactive') {
      return <Slash className="h-4 w-4 text-gray-500 dark:text-gray-400" />;
    }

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
      case 'Invited':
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

  const handleInviteMembers = () => {
    if (onInviteMembers) {
      onInviteMembers();
    }
  };

  return (
    <>
      <div className="relative">
        <Card className="w-full">
          <CardHeader>
            <div className="flex justify-between items-start">
              <div className="flex flex-col space-y-1.5">
                <CardTitle>Members</CardTitle>
                <CardDescription>Manage who has access to this project.</CardDescription>
              </div>
              {permissions.ready && projectId && permissions.canManageProjectMembers(projectId, organizationId) && (
                <Button onClick={handleInviteMembers} className="bg-green-800 hover:bg-green-900 text-white">
                  <Plus className="mr-2 h-4 w-4" />
                  Invite Members
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-visible">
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
                  {loading ? (
                    Array.from({ length: 4 }).map((_, index) => (
                      <tr key={`loading-${index}`} className="animate-pulse">
                        <td className="px-6 py-4">
                          <div className="space-y-2">
                            <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-32"></div>
                            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-48"></div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-2">
                            <div className="w-4 h-4 bg-gray-300 dark:bg-gray-600 rounded"></div>
                            <div className="space-y-2">
                              <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-24"></div>
                              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-20"></div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="h-6 bg-gray-300 dark:bg-gray-600 rounded-full w-16"></div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="h-8 w-8 bg-gray-300 dark:bg-gray-600 rounded ml-auto"></div>
                        </td>
                      </tr>
                    ))
                  ) : allMembers.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                        No members found
                      </td>
                    </tr>
                  ) : (
                    allMembers.map((member) => (
                      <tr key={member.id} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                        <td className="px-6 py-4">
                          <div>
                            <div className="text-base font-medium text-gray-900 dark:text-gray-100">{String(member.name || 'Unknown User')}</div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">{String(member.email || '')}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-2">
                            <div 
                              className="relative"
                              onMouseEnter={() => setHoveredRole(`${member.id}-${member.role?.toLowerCase() || ''}`)}
                              onMouseLeave={() => setHoveredRole(null)}
                            >
                              {getRoleIcon(member.role, member.status)}
                              {hoveredRole === `${member.id}-${member.role?.toLowerCase() || ''}` && (
                                <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 text-sm text-white bg-gray-900 rounded-md whitespace-nowrap z-50 shadow-lg">
                                  {member.status === 'Inactive' ? getStatusDescription(member.status) : getRoleDescription(member.role)}
                                  <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                                </div>
                              )}
                            </div>
                            <div>
                              <div className="text-base font-medium text-gray-900 dark:text-gray-100">{member.role}</div>
                              {member.role === 'Disabled' ? (
                                <div className="text-sm text-gray-500 dark:text-gray-400">No platform access</div>
                              ) : member.status !== 'Invited' && (
                                <div className="text-sm text-gray-500 dark:text-gray-400">
                                  {member.showAllProjects 
                                    ? 'All projects'
                                    : (member.projectCount && member.projectCount > 1) 
                                      ? `${member.projectCount} projects` 
                                      : null}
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
                            <DropdownMenuContent align="end" className="w-48 z-50">
                              {member.status !== 'Invited' && (
                                <>
                                  <DropdownMenuItem 
                                    onClick={isCurrentUser(member) ? undefined : () => handleManageRole(member)} 
                                    className={member.role === 'Owner' || isCurrentUser(member) ? 'cursor-not-allowed text-gray-400' : 'cursor-pointer'}
                                    disabled={loadingRoles || member.role === 'Owner' || isCurrentUser(member)}
                                  >
                                    {loadingRoles ? 'Loading...' : 'Manage role'}
                                  </DropdownMenuItem>
                                  <DropdownMenuItem 
                                    onClick={isCurrentUser(member) || member.isInherited ? undefined : () => handleRemoveFromProject(member)} 
                                    className={member.role === 'Owner' || isCurrentUser(member) || member.isInherited ? 'cursor-not-allowed text-gray-400 text-red-600' : 'cursor-pointer text-red-600'}
                                    disabled={member.role === 'Owner' || isCurrentUser(member) || member.isInherited}
                                  >
                                    {member.isInherited ? 'Cannot remove (org access)' : 'Remove from project'}
                                  </DropdownMenuItem>
                                </>
                              )}
                              {member.status === 'Invited' && (
                                <DropdownMenuItem 
                                  onClick={isCurrentUser(member) ? undefined : () => handleDeleteMember(member)}
                                  className={isCurrentUser(member) ? 'cursor-not-allowed text-gray-400' : 'cursor-pointer text-red-600'}
                                  disabled={isCurrentUser(member)}
                                >
                                  Revoke invitation
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {loading && (
          <div className="absolute inset-0 bg-white/60 dark:bg-slate-950/60 backdrop-blur-[2px] z-50 flex items-center justify-center">
            <div className="flex flex-col items-center gap-4">
              <Spinner size="lg" />
              <p className="text-lg font-medium text-gray-900 dark:text-gray-100">Loading members...</p>
            </div>
          </div>
        )}
      </div>

      <ManageRoleDialog
        open={manageRoleDialog.open}
        onOpenChange={(open) => setManageRoleDialog({ open, member: manageRoleDialog.member, projectRoles: [], availableProjects: [] })}
        memberName={manageRoleDialog.member?.name || ''}
        currentRole={manageRoleDialog.member?.role || ''}
        isActive={manageRoleDialog.member?.status === 'Active'}
        projectRoles={manageRoleDialog.projectRoles}
        availableProjects={manageRoleDialog.availableProjects}
        projectId={projectId}
        showAllProjectsOption={false}
        onSave={handleSaveRole}
      />
    </>
  );
};