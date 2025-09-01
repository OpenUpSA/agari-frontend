import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Plus, ArrowRight } from 'lucide-react';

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

export function OrganizationMembersTable({ 
  members, 
  saving, 
  onInviteMembers,
  onManageMember 
}: OrganizationMembersTableProps) {
  const [hoveredMember, setHoveredMember] = useState<string | null>(null);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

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
    onManageMember?.(member);
  };

  const handleDisableUser = (member: OrgMember) => {
    setOpenDropdown(null);
  };

  const handleDeleteUser = (member: OrgMember) => {
    setOpenDropdown(null);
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
                <h4 className="font-semibold text-gray-900 dark:text-gray-50">Invite members with organisation-wide access</h4>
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
                        <p className="font-medium text-gray-900 dark:text-gray-50">{member.name}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{member.email}</p>
                      </div>
                    </td>

                    <td className="p-4">
                      <p className="font-medium text-sm text-gray-900 dark:text-gray-100">{member.role}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {member.role === 'Mixed' ? '2 projects' : 'All projects'}
                      </p>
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
                              className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                            >
                              Manage role(s)
                            </button>
                            <button
                              onClick={() => handleDisableUser(member)}
                              className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100 dark:hover:bg-gray-700"
                            >
                              Disable user
                            </button>
                            <button
                              onClick={() => handleDeleteUser(member)}
                              className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100 dark:hover:bg-gray-700"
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

