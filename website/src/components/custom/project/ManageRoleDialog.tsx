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

export function ManageRoleDialog({ 
  open, 
  onOpenChange, 
  memberName,
  currentRole,
  projectRoles = [],
  availableProjects = [],
  projectId,
  onSave 
}: ManageRoleDialogProps) {
  const [selectedRole, setSelectedRole] = useState<OrgRole>('org-viewer');
  const [accessType, setAccessType] = useState<AccessType>('all_projects');
  const [tempProjectRoles, setTempProjectRoles] = useState<ProjectRole[]>([]);
  const [projectSearch, setProjectSearch] = useState('');
  
  const [initialRole, setInitialRole] = useState<OrgRole>('org-viewer');
  const [initialAccessType, setInitialAccessType] = useState<AccessType>('all_projects');
  const [initialProjectRoles, setInitialProjectRoles] = useState<ProjectRole[]>([]);

  useEffect(() => {
    if (open) {
      
      const isOrgWideRole = currentRole === 'Owner' ||
                           currentRole === 'Organisation Admin' || 
                           currentRole === 'Organisation Contributor' || 
                           currentRole === 'Organisation Viewer';
      
      let role: OrgRole;
      let accessTypeToSet: AccessType;
      
      if (isOrgWideRole) {
        switch (currentRole) {
          case 'Owner':
            role = 'org-owner';
            break;
          case 'Organisation Admin':
            role = 'org-admin';
            break;
          case 'Organisation Contributor':
            role = 'org-contributor';
            break;
          case 'Organisation Viewer':
            role = 'org-viewer';
            break;
          default:
            role = 'org-viewer';
        }
        accessTypeToSet = 'all_projects';
      } else {
        role = 'org-viewer';
        accessTypeToSet = projectRoles.length > 0 ? 'specific_projects' : 'all_projects';
      }
      
      setSelectedRole(role);
      setInitialRole(role);
      setAccessType(accessTypeToSet);
      setInitialAccessType(accessTypeToSet);
      
      
      const clonedProjectRoles = projectRoles.length > 0 
        ? projectRoles.map(pr => ({ ...pr }))
        : [];

      setTempProjectRoles(clonedProjectRoles);
      setInitialProjectRoles(JSON.parse(JSON.stringify(clonedProjectRoles)));
    }
  }, [open, currentRole, projectRoles]);

  const hasChanges = useMemo(() => {
    if (initialAccessType !== accessType) return true;
    if (accessType === 'all_projects') {
      return initialRole !== selectedRole;
    } else {
      if (!initialProjectRoles || !tempProjectRoles) return false;
      if (initialProjectRoles.length !== tempProjectRoles.length) return true;
      const sortedInitial = [...initialProjectRoles].sort((a,b) => a.projectId.localeCompare(b.projectId));
      const sortedTemp = [...tempProjectRoles].sort((a,b) => a.projectId.localeCompare(b.projectId));
      return JSON.stringify(sortedInitial) !== JSON.stringify(sortedTemp);
    }
  }, [initialRole, initialAccessType, initialProjectRoles, selectedRole, accessType, tempProjectRoles]);

  const filteredProjects = useMemo(() => {
    if (!availableProjects || !Array.isArray(availableProjects)) return [];
    if (!tempProjectRoles || !Array.isArray(tempProjectRoles)) return [];
    
    const invitedProjectIds = tempProjectRoles.map(pr => pr.projectId);
    
    const filtered = availableProjects
      .filter(p => invitedProjectIds.includes(p.id))
      .filter(p => p && p.title && p.title.toLowerCase().includes(projectSearch.toLowerCase()));
    
    return filtered;
  }, [availableProjects, projectSearch, tempProjectRoles]);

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
    onOpenChange(false);
  };

  const handleCancel = () => {
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] flex flex-col max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Manage role for {memberName}</DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto py-4 space-y-6">
          <div className="space-y-4 rounded-md border border-gray-200 dark:border-gray-700 p-4">
            <div className="flex items-start space-x-3">
              <div className="relative mt-1 cursor-pointer" onClick={() => setAccessType('all_projects')}>
                <div className="h-4 w-4 rounded-full border-2 border-gray-300 dark:border-gray-600 relative">
                  {accessType === 'all_projects' && (
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-2 w-2 rounded-full bg-green-800 dark:bg-green-600"></div>
                  )}
                </div>
              </div>
              <label className="flex-1 cursor-pointer" onClick={() => setAccessType('all_projects')}>
                <span className="font-semibold text-gray-900 dark:text-gray-100">All projects</span>
                <p className="text-sm font-normal text-gray-500 dark:text-gray-400">
                  Access to all current and future projects in the organisation.
                </p>
              </label>
            </div>
            <div className="flex items-start space-x-3">
              <div className="relative mt-1 cursor-pointer" onClick={() => setAccessType('specific_projects')}>
                <div className="h-4 w-4 rounded-full border-2 border-gray-300 dark:border-gray-600 relative">
                  {accessType === 'specific_projects' && (
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-2 w-2 rounded-full bg-green-800 dark:bg-green-600"></div>
                  )}
                </div>
              </div>
              <label className="flex-1 cursor-pointer" onClick={() => setAccessType('specific_projects')}>
                <span className="font-semibold text-gray-900 dark:text-gray-100">Specific projects</span>
                <p className="text-sm font-normal text-gray-500 dark:text-gray-400">
                  Access is granted on a per-project basis.
                </p>
              </label>
            </div>
          </div>

          {/* Role Selection*/}
          {accessType === 'all_projects' && (
            <div className="space-y-3">
              {orgRoleOptions.map(({ role, icon: Icon, description, displayName }) => (
                <button
                  key={role}
                  onClick={() => setSelectedRole(role)}
                  className={`w-full text-left p-3 rounded-md border-2 transition-colors ${
                    selectedRole === role 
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
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 dark:text-gray-400" />
                <input
                  type="text"
                  placeholder="Search projects..."
                  value={projectSearch}
                  onChange={(e) => setProjectSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-md dark:border-gray-700 dark:bg-gray-800"
                />
              </div>

              {/* Projects Table */}
              <div className="rounded-md border border-gray-200 dark:border-gray-800 max-h-64 overflow-y-auto">
                {filteredProjects.length > 0 ? (
                  <table className="w-full">
                    <thead className="bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-gray-800">
                      <tr>
                        <th className="text-left py-3 px-4 font-medium text-sm text-gray-700 dark:text-gray-300">Project</th>
                        <th className="text-left py-3 px-4 font-medium text-sm text-gray-700 dark:text-gray-300 w-40">Role</th>
                        {/* <th className="text-center py-3 px-4 font-medium text-sm text-gray-700 dark:text-gray-300 w-24">Access</th> */}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProjects.map(project => {
                        const projectRole = tempProjectRoles.find(pr => pr.projectId === project.id);
                        const isActive = !!projectRole?.active;
                        const role = projectRole?.role || 'Viewer';
                        
                        return (
                          <tr key={project.id} className="border-b border-gray-100 dark:border-gray-800 last:border-0">
                            <td className="py-3 px-4 font-medium text-gray-900 dark:text-gray-100">{project.title}</td>
                            <td className="py-3 px-4">
                              <RoleDropdown
                                value={role}
                                onChange={(newRole) => handleProjectRoleChange(project.id, newRole)}
                                disabled={!isActive}
                              />
                            </td>
                            {/* Access toggle column - commented out */}
                            {/* <td className="py-3 px-4 text-center">
                              <label className="inline-flex items-center cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={isActive}
                                  onChange={(e) => handleProjectAccessToggle(project.id, e.target.checked)}
                                  className="sr-only peer"
                                />
                                <div className="relative w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-green-700"></div>
                              </label>
                            </td> */}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                    <p>
                      {tempProjectRoles.length === 0 
                        ? "This user has not been invited to any projects yet." 
                        : projectSearch 
                          ? "No projects match your search criteria."
                          : tempProjectRoles.length > 0
                            ? `User is assigned to ${tempProjectRoles.length} project(s), but project details are loading...`
                            : "No projects available to display."
                      }
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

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

      </DialogContent>
    </Dialog>
  );
}
