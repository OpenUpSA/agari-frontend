import React, { useState, useEffect, useMemo } from 'react';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Shield, Pencil, Eye, Search, ChevronDown } from 'lucide-react';

export interface ProjectRole {
  projectId: string;
  role: 'Admin' | 'Contributor' | 'Viewer';
  active: boolean;
}

export interface Project {
  id: string;
  title: string;
  organization?: string;
}

export interface ManageRoleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  memberName: string;
  currentRole: string;
  isActive: boolean;
  projectRoles?: ProjectRole[];
  availableProjects: Project[];
  projectId?: string;
  showAllProjectsOption?: boolean;
  onSave: (role: string, isActive: boolean, projectRoles?: ProjectRole[]) => Promise<void>;
}

type OrgRole = 'org-owner' | 'org-admin' | 'org-contributor' | 'org-viewer';
type AccessType = 'all_projects' | 'specific_projects';
type ProjectRoleType = 'Admin' | 'Contributor' | 'Viewer';

const orgRoleOptions: { role: Exclude<OrgRole, 'org-owner'>; icon: React.FC<any>; description: string; displayName: string }[] = [
  {
    role: 'org-admin',
    icon: Shield,
    displayName: 'Organisation Admin',
    description: 'Can manage organisation settings, members, and all projects.'
  },
  {
    role: 'org-contributor',
    icon: Pencil,
    displayName: 'Organisation Contributor',
    description: 'Can upload data to all current and future projects.'
  },
  {
    role: 'org-viewer',
    icon: Eye,
    displayName: 'Organisation Viewer',
    description: 'Can view data from all projects.'
  }
];

const projectRoleOptions: { role: ProjectRoleType; icon: React.FC<any>; description: string }[] = [
  {
    role: 'Admin',
    icon: Shield,
    description: 'Can edit project details, add members, and upload data to this project.'
  },
  {
    role: 'Contributor',
    icon: Pencil,
    description: 'Can upload data to this project.'
  },
  {
    role: 'Viewer',
    icon: Eye,
    description: 'Can view data from this project.'
  }
];

interface RoleDropdownProps {
  value: ProjectRoleType;
  onChange: (role: ProjectRoleType) => void;
  disabled?: boolean;
}

const RoleDropdown: React.FC<RoleDropdownProps> = ({ value, onChange, disabled = false }) => {
  const currentRole = projectRoleOptions.find(option => option.role === value);
  const CurrentIcon = currentRole?.icon || Eye;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="w-full justify-between"
          disabled={disabled}
        >
          <span className="flex items-center gap-2">
            <CurrentIcon className="h-4 w-4 text-gray-500 dark:text-gray-400" />
            {value}
          </span>
          <ChevronDown className="h-4 w-4 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-2 space-y-1 z-[100]" sideOffset={5}>
        {projectRoleOptions.map(({ role, description }) => (
          <DropdownMenuItem
            key={role}
            onSelect={() => onChange(role)}
            className="p-0 h-auto cursor-pointer"
          >
            <div className="w-full p-2">
              <p className="font-medium">{role}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">{description}</p>
            </div>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const RoleBadge: React.FC<{ role: ProjectRoleType }> = ({ role }) => {
  const roleConfig = projectRoleOptions.find(option => option.role === role);
  const Icon = roleConfig?.icon || Eye;

  return (
    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
      <Icon className="h-4 w-4 text-gray-500 dark:text-gray-400" />
      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{role}</span>
    </div>
  );
};

export function ManageRoleDialog({
  open,
  onOpenChange,
  memberName,
  currentRole,
  projectRoles = [],
  availableProjects = [],
  projectId,
  showAllProjectsOption = true,
  onSave
}: ManageRoleDialogProps) {
  const [selectedRole, setSelectedRole] = useState<OrgRole>('org-viewer');
  const [accessType, setAccessType] = useState<AccessType>('all_projects');
  const [tempProjectRoles, setTempProjectRoles] = useState<ProjectRole[]>([]);
  const [projectSearch, setProjectSearch] = useState('');

  const [initialRole, setInitialRole] = useState<OrgRole>('org-viewer');
  const [initialAccessType, setInitialAccessType] = useState<AccessType>('all_projects');
  const [initialProjectRoles, setInitialProjectRoles] = useState<ProjectRole[]>([]);

  const isOrgSettings = projectId === undefined;

  useEffect(() => {
    if (open) {
      let role: OrgRole = 'org-viewer';
      let accessTypeToSet: AccessType;

      if (currentRole.startsWith('org-')) {
        role = currentRole as OrgRole;
      }
      
      if (!showAllProjectsOption) {
        accessTypeToSet = 'specific_projects';
      } else {
        if (currentRole.startsWith('org-') && projectRoles.length === 0) {
          accessTypeToSet = 'all_projects';
        } else {
          accessTypeToSet = 'specific_projects';
        }
      }
      
      setSelectedRole(role);
      setInitialRole(role);
      setAccessType(accessTypeToSet);
      setInitialAccessType(accessTypeToSet);
 
      let clonedProjectRoles: ProjectRole[] = [];
      if (projectRoles.length > 0) {
        clonedProjectRoles = projectRoles.map(pr => ({ ...pr }));
      } else if (projectId && !showAllProjectsOption) {
        clonedProjectRoles = [{
          projectId: projectId,
          role: 'Viewer',
          active: true
        }];
      }

      setTempProjectRoles(clonedProjectRoles);
      setInitialProjectRoles(JSON.parse(JSON.stringify(clonedProjectRoles)));
    }
  }, [open, currentRole, projectRoles, projectId, showAllProjectsOption]);

  const hasChanges = useMemo(() => {
    if (isOrgSettings) {
      if (initialAccessType !== accessType) return true;
      if (accessType === 'all_projects') {
        return initialRole !== selectedRole;
      }
      return false;
    }

    if (initialAccessType !== accessType) return true;
    if (accessType === 'all_projects') {
      return initialRole !== selectedRole;
    } else {
      if (!initialProjectRoles || !tempProjectRoles) return false;
      if (initialProjectRoles.length !== tempProjectRoles.length) return true;
      const sortedInitial = [...initialProjectRoles].sort((a, b) => a.projectId.localeCompare(b.projectId));
      const sortedTemp = [...tempProjectRoles].sort((a, b) => a.projectId.localeCompare(b.projectId));
      return JSON.stringify(sortedInitial) !== JSON.stringify(sortedTemp);
    }
  }, [initialRole, initialAccessType, initialProjectRoles, selectedRole, accessType, tempProjectRoles, isOrgSettings]);

  const filteredProjects = useMemo(() => {
    if (!availableProjects || !Array.isArray(availableProjects)) return [];

    const projectsToShow = availableProjects;

    const filtered = projectsToShow
      .filter(p => p && p.title && p.title.toLowerCase().includes(projectSearch.toLowerCase()));

    return filtered;
  }, [availableProjects, projectSearch]);

  const handleProjectRoleChange = (projectId: string, newRole: ProjectRoleType) => {
    setTempProjectRoles(currentRoles => {
      const existingRoleIndex = currentRoles.findIndex(pr => pr.projectId === projectId);
      if (existingRoleIndex > -1) {
        const updatedRoles = [...currentRoles];
        updatedRoles[existingRoleIndex].role = newRole;
        return updatedRoles;
      }
      return [...currentRoles, { projectId, role: newRole, active: true }];
    });
  };

  // Commented out as Access toggle is no longer needed
  // const handleProjectAccessToggle = (projectId: string, isActive: boolean) => {
  //   setTempProjectRoles(currentRoles => {
  //     const existingRoleIndex = currentRoles.findIndex(pr => pr.projectId === projectId);
  //     if (existingRoleIndex > -1) {
  //       const updatedRoles = [...currentRoles];
  //       updatedRoles[existingRoleIndex].active = isActive;
  //       return updatedRoles;
  //     } else if (isActive) {
  //       return [...currentRoles, { projectId, role: 'Viewer', active: true }];
  //     }
  //     return currentRoles;
  //   });
  // };

  const handleSave = async () => {
    try {
      if (accessType === 'all_projects') {
        await onSave(selectedRole, true);
      } else {
        if (projectId) {
          const projectRole = tempProjectRoles.find(pr => pr.projectId === projectId);
          if (projectRole) {
            const apiProjectRoles = [{
              projectId: projectRole.projectId,
              active: projectRole.active,
              role: projectRole.role === 'Admin' ? 'project-admin' as const :
                projectRole.role === 'Contributor' ? 'project-contributor' as const :
                  'project-viewer' as const
            }];
            await onSave(selectedRole, true, apiProjectRoles as any);
          }
        }
      }
      
      window.dispatchEvent(new CustomEvent('project-role-changed', {
        detail: { memberName, accessType, projectId }
      }));
      
      onOpenChange(false);
    } catch (error) {
      throw error;
    }
  };

  const handleCancel = () => {
    onOpenChange(false);
  };

  const showActionButtons = !isOrgSettings || accessType === 'all_projects';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] flex flex-col max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Manage role for {memberName}</DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto py-4 space-y-6">
          <div className="space-y-4">
            {/* All Projects Option */}
            <div className="rounded-md border border-gray-200 dark:border-gray-700 p-4">
              <div className="flex items-start space-x-3">
                <button
                  type="button"
                  onClick={() => setAccessType('all_projects')}
                  className="relative mt-1 cursor-pointer"
                >
                  <div className="h-4 w-4 rounded-full border-2 border-gray-300 dark:border-gray-600 relative">
                    {accessType === 'all_projects' && (
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-2 w-2 rounded-full bg-green-800 dark:bg-green-600"></div>
                    )}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setAccessType('all_projects')}
                  className="flex-1 text-left cursor-pointer"
                >
                  <span className="font-semibold text-gray-900 dark:text-gray-100">All projects</span>
                  <p className="text-sm font-normal text-gray-500 dark:text-gray-400">
                    Access to all current and future projects in the organisation.
                  </p>
                </button>
              </div>
            </div>

            {/* Specific Projects Option */}
            <div className="rounded-md border border-gray-200 dark:border-gray-700 p-4">
              <div className="flex items-start space-x-3">
                <button
                  type="button"
                  onClick={() => setAccessType('specific_projects')}
                  className="relative mt-1 cursor-pointer"
                >
                  <div className="h-4 w-4 rounded-full border-2 border-gray-300 dark:border-gray-600 relative">
                    {accessType === 'specific_projects' && (
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-2 w-2 rounded-full bg-green-800 dark:bg-green-600"></div>
                    )}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setAccessType('specific_projects')}
                  className="flex-1 text-left cursor-pointer"
                >
                  <span className="font-semibold text-gray-900 dark:text-gray-100">Specific projects</span>
                </button>
              </div>
            </div>
          </div>

          {/* Role Selection*/}
          {accessType === 'all_projects' && (
            <div className="space-y-3">
              {orgRoleOptions.map(({ role, icon: Icon, description, displayName }) => (
                <button
                  key={role}
                  onClick={() => setSelectedRole(role)}
                  className={`w-full text-left p-3 rounded-md border-2 transition-colors cursor-pointer ${selectedRole === role
                      ? 'border-green-700 bg-green-50/50 dark:bg-green-900/20'
                      : 'border-gray-200 dark:border-gray-700'
                    } hover:bg-gray-100/50 dark:hover:bg-gray-800/50`}
                >
                  <div className="flex items-start gap-3">
                    <Icon className="h-5 w-5 mt-0.5 text-gray-600 dark:text-gray-400" />
                    <div>
                      <p className="font-medium text-gray-900 dark:text-gray-50">{displayName}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">{description}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Specific Projects Table */}
          {accessType === 'specific_projects' && (
            <div className="space-y-4">
              {/* Search Input */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search projects..."
                  value={projectSearch}
                  onChange={(e) => setProjectSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 dark:border-gray-700 rounded-md bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:border-green-800 dark:focus:border-green-600"
                />
              </div>

              {/* Projects List */}
              <div className="space-y-4">
                {/* Headers */}
                <div className="flex justify-between items-center text-sm font-medium text-gray-700 dark:text-gray-300">
                  <span>Project</span>
                  <span className="w-40 text-right pr-3">Role</span>
                </div>

                {/* Project Items */}
                {isOrgSettings ? (
                  tempProjectRoles.length > 0 ? (
                    <div className="space-y-3">
                      {tempProjectRoles.map(projectRole => {
                        const project = availableProjects.find(p => p.id === projectRole.projectId);
                        const projectName = project?.title || `Project ${projectRole.projectId}`;

                        return (
                          <div key={projectRole.projectId} className="flex justify-between items-center">
                            <span className="font-medium text-gray-900 dark:text-gray-100">
                              {projectName}
                            </span>
                            <div className="w-40 flex justify-end">
                              <RoleBadge role={projectRole.role} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                      <p>This user has not been assigned to any specific projects.</p>
                    </div>
                  )
                ) : (
                  filteredProjects.length > 0 ? (
                    <div className="space-y-3">
                      {filteredProjects.map(project => {
                        const projectRole = tempProjectRoles.find(pr => pr.projectId === project.id);
                        const isActive = !!projectRole?.active;
                        const role = projectRole?.role || 'Viewer';

                        return (
                          <div key={project.id} className="flex justify-between items-center">
                            <span className="font-medium text-gray-900 dark:text-gray-100">{project.title}</span>
                            <div className="w-40">
                              <RoleDropdown
                                value={role}
                                onChange={(newRole) => handleProjectRoleChange(project.id, newRole)}
                                disabled={!isActive}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : tempProjectRoles.length > 0 ? (
                    <div className="space-y-3">
                      {tempProjectRoles.map(projectRole => {
                        const isActive = !!projectRole?.active;
                        const role = projectRole?.role || 'Viewer';

                        const project = availableProjects.find(p => p.id === projectRole.projectId);
                        const projectName = project?.title || `Project ${projectRole.projectId}`;

                        return (
                          <div key={projectRole.projectId} className="flex justify-between items-center">
                            <span className="font-medium text-gray-900 dark:text-gray-100">
                              {projectName}
                            </span>
                            <div className="w-40">
                              <RoleDropdown
                                value={role}
                                onChange={(newRole) => handleProjectRoleChange(projectRole.projectId, newRole)}
                                disabled={!isActive}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                      <p>
                        {tempProjectRoles.length === 0
                          ? "This user has not been invited to any projects yet."
                          : projectSearch
                            ? "No projects match your search criteria."
                            : "No projects available to display."
                        }
                      </p>
                    </div>
                  )
                )}
              </div>
            </div>
          )}
        </div>

        {showActionButtons && (
          <DialogFooter className="pt-4 border-t border-gray-200 dark:border-gray-800 bg-slate-50 dark:bg-slate-900/50">
            <Button variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={!hasChanges}
              className="bg-green-800 text-gray-50 hover:bg-green-800/90 dark:bg-green-700 dark:text-gray-50 dark:hover:bg-green-700/90"
            >
              Save Changes
            </Button>
          </DialogFooter>
        )}

      </DialogContent>
    </Dialog>
  );
}
