import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Plus, ArrowRight, Eye, AlertCircle } from 'lucide-react';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { DeleteOrgMemberDialog } from './DeleteOrgMemberDialog';
import type { OrganisationMember } from '@/services/organisationService';
import { Spinner } from '@/components/custom';

export type OrgMember = {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  projectCount?: number;
  isMixed?: boolean;
  showAllProjects?: boolean;
};

interface MembersSectionProps {
  activeMembers: OrgMember[];
  pendingInvitations: OrgMember[];
  saving: boolean;
  loading?: boolean;
  onInviteMembers: () => void;
  onManageMember?: (member: OrgMember) => void;
  onDeleteMember?: (member: OrgMember) => void;
  organisationId?: string;
  canManageMembers?: boolean;
}

const isOwnerRole = (role: string) => {
  return role === 'Owner' || role === 'agari-org-owner';
};

const isInvitedStatus = (status: string) => {
  return status === 'Invited';
};

export function MembersSection({ 
  activeMembers,
  pendingInvitations,
  saving, 
  loading = false,
  onInviteMembers,
  onManageMember,
  onDeleteMember,
  organisationId,
  canManageMembers = false
}: MembersSectionProps) {
  const navigate = useNavigate();
  const [hoveredMember, setHoveredMember] = useState<string | null>(null);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState<OrganisationMember | null>(null);
  const [deleting, setDeleting] = useState(false);

  React.useEffect(() => {
    const handleClickOutside = () => setOpenDropdown(null);
    if (openDropdown) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [openDropdown]);

  const getTooltipText = (role: string, status: string) => {
    if (status === 'Invited') {
      return 'This user has been invited but has not yet accepted.';
    }
    switch (role) {
      case 'Owner':
        return 'Has full access to the organization and all projects.';
      case 'Organisation Admin':
        return 'Can manage organisation settings, members, and all projects.';
      case 'Organisation Contributor':
        return 'Can upload data to all current and future projects.';
      case 'Organisation Viewer':
        return 'Can view data from all projects.';
      default:
        return '';
    }
  };

  const handleDropdownToggle = (e: React.MouseEvent, memberId: string) => {
    e.stopPropagation();
    setOpenDropdown(openDropdown === memberId ? null : memberId);
  };

  const handleManageRole = (member: OrgMember) => {
    setOpenDropdown(null);
    if (isOwnerRole(member.role) || isInvitedStatus(member.status)) {
      return;
    }
    onManageMember?.(member);
  };

  const handleDisableUser = (member: OrgMember) => {
    setOpenDropdown(null);
    if (isOwnerRole(member.role)) {
      return;
    }
  };

  const handleDeleteUser = (member: OrgMember) => {
    setOpenDropdown(null);
    if (isOwnerRole(member.role)) {
      return;
    }
    const orgMember: OrganisationMember = {
      user_id: member.id,
      email: member.email,
      name: member.name,
      role: member.role
    };
    setMemberToDelete(orgMember);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!memberToDelete || !organisationId) return;
    
    setDeleting(true);
    try {
      if (onDeleteMember) {
        const orgMember: OrgMember = {
          id: memberToDelete.user_id,
          name: memberToDelete.name || '',
          email: memberToDelete.email,
          role: memberToDelete.role || '',
          status: 'Active'
        };
        await onDeleteMember(orgMember);
      }
      
      const displayName = memberToDelete.name || memberToDelete.email;
      toast.success(`${displayName} has been successfully removed from the organization.`);
      
      setDeleteDialogOpen(false);
      setMemberToDelete(null);
    } catch (error) {
      console.error('Failed to delete member:', error);
      toast.error('Failed to delete member. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  const handleGoToProjects = () => {
    navigate({ to: '/projects' });
  };

  const renderMemberRow = (member: OrgMember) => (
    <tr key={member.id} className="hover:bg-gray-50 dark:hover:bg-gray-800">
      <td className="px-6 py-4">
        <div>
          <div className="text-base font-medium text-gray-900 dark:text-gray-100">{member.name}</div>
          <div className="text-sm text-gray-500 dark:text-gray-400">{member.email}</div>
        </div>
      </td>
      <td className="p-4">
        <div className="relative flex items-center gap-2">
          <div className="flex items-center gap-2">
            {member.role === 'Owner' && (
              <div 
                className="relative"
                onMouseEnter={() => setHoveredMember(`${member.id}-owner`)}
                onMouseLeave={() => setHoveredMember(null)}
              >
                <svg className="h-4 w-4 text-gray-500 dark:text-gray-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                  <path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z" />
                  <path d="M5 21h14" />
                </svg>
                {hoveredMember === `${member.id}-owner` && (
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 text-sm text-white bg-gray-900 rounded-md whitespace-nowrap z-50 shadow-lg">
                    Has full access to the organization and all projects.
                    <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                  </div>
                )}
              </div>
            )}
            {member.role === 'Organisation Admin' && (
              <div 
                className="relative"
                onMouseEnter={() => setHoveredMember(`${member.id}-admin`)}
                onMouseLeave={() => setHoveredMember(null)}
              >
                <svg className="h-4 w-4 text-gray-500 dark:text-gray-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                  <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
                </svg>
                {hoveredMember === `${member.id}-admin` && (
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 text-sm text-white bg-gray-900 rounded-md whitespace-nowrap z-50 shadow-lg">
                    Can manage organisation settings, members, and all projects.
                    <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                  </div>
                )}
              </div>
            )}
            {member.role === 'Mixed' && (
              <div 
                className="relative"
                onMouseEnter={() => setHoveredMember(`${member.id}-mixed`)}
                onMouseLeave={() => setHoveredMember(null)}
              >
                <svg className="h-4 w-4 text-gray-500 dark:text-gray-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                {hoveredMember === `${member.id}-mixed` && (
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 text-sm text-white bg-gray-900 rounded-md whitespace-nowrap z-50 shadow-lg">
                    This user has different roles across multiple projects.
                    <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                  </div>
                )}
              </div>
            )}
            {member.role === 'Organisation Contributor' && (
              <div 
                className="relative"
                onMouseEnter={() => setHoveredMember(`${member.id}-contributor`)}
                onMouseLeave={() => setHoveredMember(null)}
              >
                <svg className="h-4 w-4 text-gray-500 dark:text-gray-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                  <path d="m12 19 7-7 3 3-7 7-3-3z"></path>
                  <path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"></path>
                  <path d="m2 2 7.586 7.586"></path>
                  <circle cx="11" cy="11" r="2"></circle>
                </svg>
                {hoveredMember === `${member.id}-contributor` && (
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 text-sm text-white bg-gray-900 rounded-md whitespace-nowrap z-50 shadow-lg">
                    Can upload data to all current and future projects.
                    <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                  </div>
                )}
              </div>
            )}
            {member.role === 'Organisation Viewer' && (
              <div 
                className="relative"
                onMouseEnter={() => setHoveredMember(`${member.id}-viewer`)}
                onMouseLeave={() => setHoveredMember(null)}
              >
                <Eye className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                {hoveredMember === `${member.id}-viewer` && (
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 text-sm text-white bg-gray-900 rounded-md whitespace-nowrap z-50 shadow-lg">
                    Can view data from all projects.
                    <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                  </div>
                )}
              </div>
            )}
            {/* Project-level Admin */}
            {(member.role === 'Project Admin' || member.role === 'Admin') && (
              <div 
                className="relative"
                onMouseEnter={() => setHoveredMember(`${member.id}-project-admin`)}
                onMouseLeave={() => setHoveredMember(null)}
              >
                <svg className="h-4 w-4 text-gray-500 dark:text-gray-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                  <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
                </svg>
                {hoveredMember === `${member.id}-project-admin` && (
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 text-sm text-white bg-gray-900 rounded-md whitespace-nowrap z-50 shadow-lg">
                    Has admin access to specific projects.
                    <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                  </div>
                )}
              </div>
            )}
            {/* Project-level Contributor */}
            {(member.role === 'Project Contributor' || member.role === 'Contributor') && (
              <div 
                className="relative"
                onMouseEnter={() => setHoveredMember(`${member.id}-project-contributor`)}
                onMouseLeave={() => setHoveredMember(null)}
              >
                <svg className="h-4 w-4 text-gray-500 dark:text-gray-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                  <path d="m12 19 7-7 3 3-7 7-3-3z"></path>
                  <path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"></path>
                  <path d="m2 2 7.586 7.586"></path>
                  <circle cx="11" cy="11" r="2"></circle>
                </svg>
                {hoveredMember === `${member.id}-project-contributor` && (
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 text-sm text-white bg-gray-900 rounded-md whitespace-nowrap z-50 shadow-lg">
                    Can contribute to specific projects.
                    <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                  </div>
                )}
              </div>
            )}
            {/* Project-level Viewer */}
            {(member.role === 'Project Viewer' || member.role === 'Viewer') && (
              <div 
                className="relative"
                onMouseEnter={() => setHoveredMember(`${member.id}-project-viewer`)}
                onMouseLeave={() => setHoveredMember(null)}
              >
                <Eye className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                {hoveredMember === `${member.id}-project-viewer` && (
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 text-sm text-white bg-gray-900 rounded-md whitespace-nowrap z-50 shadow-lg">
                    Can view data from specific projects.
                    <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                  </div>
                )}
              </div>
            )}
            <div>
              <p className="font-medium text-base text-gray-900 dark:text-gray-100">
                {member.role}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {member.showAllProjects 
                  ? 'All projects'
                  : `${member.projectCount || 0} project${(member.projectCount || 0) !== 1 ? 's' : ''}`}
              </p>
            </div>
          </div>
        </div>
      </td>
      <td className="p-4">
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
          member.status === 'Inactive' 
            ? 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
            : member.status === 'Invited'
            ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
            : 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
        }`}>
          {member.status || 'Active'}
        </span>
      </td>
      <td className="p-4 text-right">
      {canManageMembers && (
        <div className="relative">
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-8 w-8 p-0"
            onClick={(e) => handleDropdownToggle(e, member.id)}
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zM12 13a1 1 0 110-2 1 1 0 010 2zM12 20a1 1 0 110-2 1 1 0 010 2z" />
            </svg>
          </Button>
          
          {openDropdown === member.id && (
            <div className="absolute right-0 top-full mt-1 w-48 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg z-20">
              <div className="py-1">
                <button
                  onClick={() => handleManageRole(member)}
                  disabled={isOwnerRole(member.role) || isInvitedStatus(member.status)}
                  className={`w-full text-left px-4 py-2 text-sm ${
                    isOwnerRole(member.role) || isInvitedStatus(member.status)
                      ? 'text-gray-400 dark:text-gray-500'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  Manage role(s)
                </button>
                <button
                  onClick={() => handleDisableUser(member)}
                  disabled={isOwnerRole(member.role)}
                  className={`w-full text-left px-4 py-2 text-sm ${
                    isOwnerRole(member.role)
                      ? 'text-gray-400 dark:text-gray-500'
                      : 'text-red-600 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  Disable user
                </button>
                <button
                  onClick={() => handleDeleteUser(member)}
                  disabled={isOwnerRole(member.role)}
                  className={`w-full text-left px-4 py-2 text-sm ${
                    isOwnerRole(member.role)
                      ? 'text-gray-400 dark:text-gray-500'
                      : 'text-red-600 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  {isInvitedStatus(member.status) ? 'Revoke invitation' : 'Delete user'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      </td>
    </tr>
  );

  return (
    <section id="members" className="scroll-mt-24">
      <div className="relative">
        {/* Skeleton Content */}
        <div className="border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-gray-900">
          <div className="flex flex-col space-y-1.5 p-6 border-b border-gray-200 dark:border-gray-800">
            <h3 className="text-2xl font-semibold leading-none tracking-tight">Members</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">Manage who has access to this organisation.</p>
          </div>

          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="p-4 rounded-lg border bg-slate-50 dark:bg-slate-900/50 dark:border-slate-800 flex flex-col justify-between">
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-gray-50">Invite to specific projects</h4>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    To grant a user access to one or more specific projects, go to the Projects section and add them from within a project's settings.
                  </p>
                </div>
                <Button 
                  variant="default" 
                  className="bg-green-800 hover:bg-green-900 text-white mt-6 w-fit"
                  onClick={handleGoToProjects}
                >
                  <ArrowRight className="mr-2 h-4 w-4" />
                  Go to Projects
                </Button>
              </div>

              <div className="p-4 rounded-lg border bg-slate-50 dark:bg-slate-900/50 dark:border-slate-800 flex flex-col justify-between">
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-gray-50">Invite members with organisation-wide access</h4>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    Invite Organisation Admins, Contributors, or Viewers who require access to all current and future projects.
                  </p>
                </div>
                {canManageMembers && (
                  <Button 
                    variant="default" 
                    className="bg-green-800 hover:bg-green-900 text-white mt-6 w-fit"
                    onClick={onInviteMembers}
                    disabled={saving}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Invite Organisation Member
                  </Button>
                )}
              </div>
            </div>

            {/* All Members Section */}
            <div>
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
                      Array.from({ length: 5 }).map((_, index) => (
                        <tr key={`loading-${index}`} className="animate-pulse">
                          <td className="px-6 py-4">
                            <div className="flex items-center space-x-3">
                              <div className="w-10 h-10 bg-gray-300 dark:bg-gray-600 rounded-full"></div>
                              <div className="space-y-2 flex-1">
                                <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-32"></div>
                                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-48"></div>
                              </div>
                            </div>
                          </td>
                          <td className="p-4">
                            <div className="flex items-center space-x-2">
                              <div className="w-4 h-4 bg-gray-300 dark:bg-gray-600 rounded"></div>
                              <div className="space-y-2 flex-1">
                                <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-24"></div>
                                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-20"></div>
                              </div>
                            </div>
                          </td>
                          <td className="p-4">
                            <div className="h-6 bg-gray-300 dark:bg-gray-600 rounded-full w-16"></div>
                          </td>
                          <td className="p-4 text-right">
                            <div className="h-8 w-8 bg-gray-300 dark:bg-gray-600 rounded ml-auto"></div>
                          </td>
                        </tr>
                      ))
                    ) : [...pendingInvitations, ...activeMembers].length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                          No members found
                        </td>
                      </tr>
                    ) : (
                      [...pendingInvitations, ...activeMembers].map(renderMemberRow)
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Spinner Overlay */}
        {loading && (
          <div className="absolute inset-0 bg-white/60 dark:bg-slate-950/60 backdrop-blur-[2px] z-50 flex items-center justify-center">
            <div className="flex flex-col items-center gap-4">
              <Spinner size="lg" />
              <p className="text-lg font-medium text-gray-900 dark:text-gray-100">Loading members...</p>
            </div>
          </div>
        )}
      </div>

      <DeleteOrgMemberDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        memberToDelete={memberToDelete}
        onConfirmDelete={handleConfirmDelete}
        deleting={deleting}
      />
    </section>
  );
}
