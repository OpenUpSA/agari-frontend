import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Plus, ArrowRight, Eye } from 'lucide-react';
import { useUser } from '@/components/providers/UserProvider';

export type OrgMember = {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
};

export interface OrganizationMembersTableProps {
  members: OrgMember[];
  saving: boolean;
  onInviteMembers: () => void;
  onManageMember?: (member: OrgMember) => void;
}

const isOwnerRole = (role: string) => {
  const isOwner = role === 'Owner' || role === 'agari-org-owner';
  return isOwner;
};

const getOrgRoleIcon = (role: string) => {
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
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-gray-500 dark:text-gray-400">
          <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path>
        </svg>
      );
    case 'Organisation Contributor':
    case 'Contributor':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-gray-500 dark:text-gray-400">
          <path d="m12 19 7-7 3 3-7 7-3-3z"></path>
          <path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"></path>
          <path d="m2 2 7.586 7.586"></path>
          <circle cx="11" cy="11" r="2"></circle>
        </svg>
      );
    case 'Organisation Viewer':
    case 'Viewer':
      return <Eye className="h-4 w-4 text-gray-500 dark:text-gray-400" />;
    case 'Mixed':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-gray-500 dark:text-gray-400">
          <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"></path>
        </svg>
      );
    default:
      return <div className="h-4 w-4 rounded-full border border-gray-300 dark:border-gray-600"></div>;
  }
};

export function OrganizationMembersTable({ 
  members, 
  saving, 
  onInviteMembers,
  onManageMember 
}: OrganizationMembersTableProps) {
  const { currentUser } = useUser();
  const [hoveredMember, setHoveredMember] = useState<string | null>(null);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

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

  useEffect(() => {
    const handleClickOutside = () => setOpenDropdown(null);
    if (openDropdown) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [openDropdown]);

  const handleDropdownToggle = (e: React.MouseEvent, memberId: string) => {
    e.stopPropagation();
    setOpenDropdown(openDropdown === memberId ? null : memberId);
  };

  const handleManageRole = (member: OrgMember) => {
    setOpenDropdown(null);
    if (isOwnerRole(member.role) || isCurrentUser(member)) {
      return;
    }
    onManageMember?.(member);
  };

  const handleDisableUser = (member: OrgMember) => {
    setOpenDropdown(null);
    if (isOwnerRole(member.role) || isCurrentUser(member)) {
      return;
    }
    // TODO: Implement disable user logic
  };

  const handleDeleteUser = (member: OrgMember) => {
    setOpenDropdown(null);
    if (isOwnerRole(member.role) || isCurrentUser(member)) {
      return;
    }
    // TODO: Implement delete user logic
  };

  return (
    <section id="members" className="scroll-mt-24">
      <div className="border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-gray-900">
        <div className="p-6 border-b border-gray-200 dark:border-gray-800">
          <h3 className="text-2xl font-semibold leading-none tracking-tight">Members</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Manage who has access to this organisation.
          </p>
        </div>

        <div className="p-6">

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <div className="p-4 rounded-lg border bg-slate-50 dark:bg-slate-900/50 dark:border-slate-800 flex flex-col justify-between">
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-gray-50">Invite to specific projects</h4>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  To grant a user access to one or more specific projects, go to the Projects section and add them from within a project's settings.
                </p>
              </div>
              <Button variant="default" className="bg-green-800 hover:bg-green-900 text-white mt-6 w-fit">
                <ArrowRight className="mr-2 h-4 w-4" />
                Go to Projects
              </Button>
            </div>

            <div className="p-4 rounded-lg border bg-slate-50 dark:bg-slate-900/50 dark:border-slate-800 flex flex-col justify-between">
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-gray-50">INVITE members with organisation-wide access</h4>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Invite Organisation Admins, Contributors, or Viewers who require access to all current and future projects.
                </p>
              </div>
              <Button 
                variant="default" 
                className="bg-green-800 hover:bg-green-900 text-white mt-6 w-fit"
                onClick={onInviteMembers}
                disabled={saving}
              >
                <Plus className="mr-2 h-4 w-4" />
                Invite Organisation Member
              </Button>
            </div>
          </div>

          <div className="rounded-md border border-gray-200 dark:border-gray-800">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-800">
                  <th className="text-left p-4 font-medium text-sm text-gray-900 dark:text-gray-100">Name</th>
                  <th className="text-left p-4 font-medium text-sm text-gray-900 dark:text-gray-100">Role</th>
                  <th className="text-left p-4 font-medium text-sm text-gray-900 dark:text-gray-100">Status</th>
                  <th className="w-20"></th>
                </tr>
              </thead>
              <tbody>
                {members.map((member) => (
                  <tr key={member.id} className="border-b border-gray-100 dark:border-gray-800 last:border-0">
                    <td className="p-4">
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-50">{member.name}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{member.email}</p>
                      </div>
                    </td>

                    <td className="p-4">
                      <div className="flex items-center space-x-2">
                        {getOrgRoleIcon(member.role)}
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{member.role}</p>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {member.role === 'Mixed' ? '2 projects' : 'All projects'}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="p-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        member.status === 'Inactive' 
                          ? 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                          : member.status === 'Pending'
                          ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
                          : 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                      }`}>
                        {member.status || 'Active'}
                      </span>
                    </td>

                    <td className="p-4 text-right relative">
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
                              disabled={isOwnerRole(member.role) || isCurrentUser(member)}
                              className={`w-full text-left px-4 py-2 text-sm ${
                                isOwnerRole(member.role) || isCurrentUser(member)
                                  ? 'text-gray-400 dark:text-gray-500 cursor-not-allowed'
                                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                              }`}
                            >
                              Manage role(s)
                            </button>
                            <button
                              onClick={() => handleDisableUser(member)}
                              disabled={isOwnerRole(member.role) || isCurrentUser(member)}
                              className={`w-full text-left px-4 py-2 text-sm ${
                                isOwnerRole(member.role) || isCurrentUser(member)
                                  ? 'text-gray-400 dark:text-gray-500 cursor-not-allowed'
                                  : 'text-red-600 hover:bg-gray-100 dark:hover:bg-gray-700'
                              }`}
                            >
                              Disable user
                            </button>
                            <button
                              onClick={() => handleDeleteUser(member)}
                              disabled={isOwnerRole(member.role) || isCurrentUser(member)}
                              className={`w-full text-left px-4 py-2 text-sm ${
                                isOwnerRole(member.role) || isCurrentUser(member)
                                  ? 'text-gray-400 dark:text-gray-500 cursor-not-allowed'
                                  : 'text-red-600 hover:bg-gray-100 dark:hover:bg-gray-700'
                              }`}
                            >
                              Delete user
                            </button>
                          </div>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}

