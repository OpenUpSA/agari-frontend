import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Plus, ArrowRight, Eye, AlertCircle } from 'lucide-react';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { DeleteOrgMemberDialog } from './DeleteOrgMemberDialog';
import type { OrganisationMember } from '@/services/organisationService';
import { Spinner } from '@/components/custom';
import { useUser } from '@/components/providers/UserProvider';
import { folioApi } from '@/utils/apiClient';

export type OrgMember = {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  projectCount?: number;
  isMixed?: boolean;
  showAllProjects?: boolean;
  originalRole?: string;
};

interface MembersSectionProps {
  activeMembers: OrgMember[];
  pendingInvitations: OrgMember[];
  saving: boolean;
  loading?: boolean;
  onInviteMembers: () => void;
  onManageMember?: (member: OrgMember) => void;
  onDeleteMember?: (member: OrgMember) => void;
  onMemberUpdated?: () => void;
  organisationId?: string;
  canManageMembers?: boolean;
}

const isOwnerRole = (role: string) => {
  return role === 'Owner' || role === 'agari-org-owner';
};

const isInvitedStatus = (status: string) => {
  return status === 'Invited';
};

const isDisabledRole = (role: string) => {
  return role === 'Disabled';
};

export function MembersSection({
  activeMembers,
  pendingInvitations,
  saving,
  loading = false,
  onInviteMembers,
  onManageMember,
  onDeleteMember,
  onMemberUpdated,
  organisationId,
  canManageMembers = false
}: MembersSectionProps) {
  const navigate = useNavigate();
  const { currentUser } = useUser();
  const [hoveredMember, setHoveredMember] = useState<string | null>(null);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState<OrganisationMember | null>(null);
  const [deleting, setDeleting] = useState(false);

  const isCurrentUser = React.useCallback((member: OrgMember): boolean => {
    if (!currentUser) return false;

    const idMatch = member.id === currentUser.id;
    const emailMatch = member.email &&
      currentUser.email &&
      typeof member.email === 'string' &&
      typeof currentUser.email === 'string' &&
      member.email.toLowerCase() === currentUser.email.toLowerCase();

    return idMatch || Boolean(emailMatch);
  }, [currentUser]);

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
    if (role === 'Disabled' || status === 'Inactive') {
      return 'This user is disabled and has no access to the platform.';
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
      case 'Admin':
      case 'Project Admin':
        return 'Can edit project details, add members, and upload data to assigned projects.';
      case 'Contributor':
      case 'Project Contributor':
        return 'Can upload data to assigned projects.';
      case 'Viewer':
      case 'Project Viewer':
        return 'Can view and download data from assigned projects.';
      case 'Mixed':
        return 'This user has different roles across multiple projects.';
      case 'No Role':
        return 'This user has no assigned role.';
      default:
        return 'Role information not available.';
    }
  };

  const handleDropdownToggle = (e: React.MouseEvent, memberId: string) => {
    e.stopPropagation();
    setOpenDropdown(openDropdown === memberId ? null : memberId);
  };

  const handleManageRole = (member: OrgMember) => {
    setOpenDropdown(null);
    if (isOwnerRole(member.role) || isInvitedStatus(member.status) || isCurrentUser(member)) {
      return;
    }
    onManageMember?.(member);
  };

  const handleDisableUser = async (member: OrgMember) => {
    setOpenDropdown(null);
    if (isOwnerRole(member.role) || isCurrentUser(member)) {
      return;
    }

    try {
      const response = await folioApi.disableUser(member.id);

      if (!response.ok) {
        throw new Error(`Failed to disable user: ${response.status}`);
      }

      toast.success(`${member.name} has been disabled.`);

      if (onMemberUpdated) {
        onMemberUpdated();
      }
    } catch (error) {
      console.error('Failed to disable user:', error);
      toast.error(`Failed to disable ${member.name}`);
    }
  };

  const handleEnableUser = async (member: OrgMember) => {
    setOpenDropdown(null);
    if (isOwnerRole(member.role) || isCurrentUser(member)) {
      return;
    }

    try {
      // Backend does NOT send email notification when user is enabled (only when disabled)
      const response = await folioApi.enableUser(member.id);

      if (!response.ok) {
        throw new Error(`Failed to enable user: ${response.status}`);
      }

      toast.success(`${member.name} has been enabled.`);

      if (onMemberUpdated) {
        onMemberUpdated();
      }
    } catch (error) {
      console.error('Failed to enable user:', error);
      toast.error(`Failed to enable ${member.name}`);
    }
  };

  const handleDeleteUser = async (member: OrgMember) => {
    setOpenDropdown(null);
    if (isOwnerRole(member.role) || isCurrentUser(member)) {
      return;
    }

    try {
      const response = await folioApi.disableUser(member.id);

      if (!response.ok) {
        throw new Error(`Failed to delete user: ${response.status}`);
      }

      toast.success(`Successfully deleted ${member.name} from the platform.`);

      if (onMemberUpdated) {
        onMemberUpdated();
      }

      setDeleteDialogOpen(false);
      setMemberToDelete(null);
    } catch (error) {
      console.error('Failed to delete user:', error);
      toast.error(`Failed to delete ${member.name}`);
    }
  };

  const handleConfirmDelete = async () => {
    if (!memberToDelete || !organisationId) return;

    setDeleting(true);
    try {
      const orgMember: OrgMember = {
        id: memberToDelete.user_id,
        name: memberToDelete.name || '',
        email: memberToDelete.email,
        role: memberToDelete.role || '',
        status: 'Active'
      };
      await handleDeleteUser(orgMember);
    } finally {
      setDeleting(false);
    }
  };

  const openDeleteDialog = (member: OrgMember) => {
    setOpenDropdown(null);
    if (isOwnerRole(member.role) || isCurrentUser(member)) {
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

  const handleGoToProjects = () => {
    navigate({ to: '/projects' });
  };

  const getRoleIcon = (role: string, status?: string) => {
    if (role === 'Disabled' || status === 'Inactive') {
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-gray-500 dark:text-gray-400">
          <path d="M22 2 2 22"></path>
        </svg>
      );
    }

    if (role === 'Owner') {
      return (
        <svg className="h-4 w-4 text-gray-500 dark:text-gray-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
          <path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z" />
          <path d="M5 21h14" />
        </svg>
      );
    }

    if (role === 'Organisation Admin') {
      return (
        <svg className="h-4 w-4 text-gray-500 dark:text-gray-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
          <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
        </svg>
      );
    }

    if (role === 'Mixed') {
      return (
        <svg className="h-4 w-4 text-gray-500 dark:text-gray-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    }

    if (role === 'Organisation Contributor') {
      return (
        <svg className="h-4 w-4 text-gray-500 dark:text-gray-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
          <path d="m12 19 7-7 3 3-7 7-3-3z"></path>
          <path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"></path>
          <path d="m2 2 7.586 7.586"></path>
          <circle cx="11" cy="11" r="2"></circle>
        </svg>
      );
    }

    if (role === 'Organisation Viewer') {
      return <Eye className="h-4 w-4 text-gray-500 dark:text-gray-400" />;
    }

    if (role === 'Project Admin' || role === 'Admin') {
      return (
        <svg className="h-4 w-4 text-gray-500 dark:text-gray-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
          <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
        </svg>
      );
    }

    if (role === 'Project Contributor' || role === 'Contributor') {
      return (
        <svg className="h-4 w-4 text-gray-500 dark:text-gray-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
          <path d="m12 19 7-7 3 3-7 7-3-3z"></path>
          <path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"></path>
          <path d="m2 2 7.586 7.586"></path>
          <circle cx="11" cy="11" r="2"></circle>
        </svg>
      );
    }

    if (role === 'Project Viewer' || role === 'Viewer') {
      return <Eye className="h-4 w-4 text-gray-500 dark:text-gray-400" />;
    }

    return null;
  };

  const renderMemberRow = (member: OrgMember) => {
    const isDisabled = member.status === 'Disabled' || member.status === 'Inactive';
    const displayRole = isDisabled ? 'Disabled' : member.role;

    return (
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
              <div
                className="relative"
                onMouseEnter={() => setHoveredMember(`${member.id}-${displayRole.toLowerCase()}`)}
                onMouseLeave={() => setHoveredMember(null)}
              >
                {getRoleIcon(displayRole, member.status)}
                {hoveredMember === `${member.id}-${displayRole.toLowerCase()}` && (
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 text-sm text-white bg-gray-900 rounded-md whitespace-nowrap z-50 shadow-lg">
                    {getTooltipText(displayRole, member.status)}
                    <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                  </div>
                )}
              </div>
              <div>
                <p className="font-medium text-base text-gray-900 dark:text-gray-100">
                  {displayRole}
                </p>
                {isDisabled ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400">No platform access</p>
                ) : (
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {member.showAllProjects
                      ? 'All projects'
                      : `${member.projectCount || 0} project${(member.projectCount || 0) !== 1 ? 's' : ''}`}
                  </p>
                )}
              </div>
            </div>
          </div>
        </td>
        <td className="p-4">
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
          member.status === 'Disabled' || member.status === 'Inactive'
            ? 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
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
                      disabled={isOwnerRole(member.role) || isInvitedStatus(member.status) || isCurrentUser(member)}
                      className={`w-full text-left px-4 py-2 text-sm ${isOwnerRole(member.role) || isInvitedStatus(member.status) || isCurrentUser(member)
                          ? 'text-gray-400 dark:text-gray-500 cursor-not-allowed'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                        }`}
                    >
                      Manage role(s)
                    </button>
                    {isDisabled ? (
                      <button
                        onClick={() => handleEnableUser(member)}
                        disabled={isOwnerRole(member.role) || isCurrentUser(member)}
                        className={`w-full text-left px-4 py-2 text-sm ${isOwnerRole(member.role) || isCurrentUser(member)
                            ? 'text-gray-400 dark:text-gray-500 cursor-not-allowed'
                            : 'text-green-600 hover:bg-gray-100 dark:hover:bg-gray-700'
                          }`}
                      >
                        Enable user
                      </button>
                    ) : (
                      <button
                        onClick={() => handleDisableUser(member)}
                        disabled={isOwnerRole(member.role) || isCurrentUser(member)}
                        className={`w-full text-left px-4 py-2 text-sm ${isOwnerRole(member.role) || isCurrentUser(member)
                            ? 'text-gray-400 dark:text-gray-500 cursor-not-allowed'
                            : 'text-red-600 hover:bg-gray-100 dark:hover:bg-gray-700'
                          }`}
                      >
                        Disable user
                      </button>
                    )}
                    <button
                      onClick={() => openDeleteDialog(member)}
                      disabled={isOwnerRole(member.role) || isCurrentUser(member)}
                      className={`w-full text-left px-4 py-2 text-sm ${isOwnerRole(member.role) || isCurrentUser(member)
                          ? 'text-gray-400 dark:text-gray-500 cursor-not-allowed'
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
  };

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
