import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Plus, MoreHorizontal, Pencil } from 'lucide-react';
import { ManageRoleDialog } from '@/components/custom/project/ManageRoleDialog';

export type ProjectMember = {
  id: string;
  name: string;
  email: string;
  role: 'Owner' | 'Organisation Admin' | 'Admin' | 'Contributor' | 'Viewer';
  status?: 'Active' | 'Pending' | 'Inactive';
}

interface MembersTableProps {
  members: ProjectMember[];
  onInviteMembers: () => void;
  onManageRole?: (memberId: string) => void;
  onDisableUser?: (memberId: string) => void;
  onDeleteUser?: (memberId: string) => void;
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

export const ProjectMembersTable: React.FC<MembersTableProps> = ({ 
  members, 
  onInviteMembers,
  onManageRole = () => {},
  onDisableUser = () => {},
  onDeleteUser = () => {}
}) => {
  const [manageRoleDialog, setManageRoleDialog] = useState<{
    open: boolean;
    member: ProjectMember | null;
  }>({ open: false, member: null });

  const handleManageRole = (member: ProjectMember) => {
    setManageRoleDialog({ open: true, member });
  };

  const handleSaveRole = (role: string, isActive: boolean) => {
    setManageRoleDialog({ open: false, member: null });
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
      
      <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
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
            {members.length > 0 ? (
              members.map((member) => (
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
                      {getRoleIcon(member.role)}
                      <div>
                        <div className="text-sm text-gray-900 dark:text-gray-100">
                          {member.role}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          All projects
                        </div>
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
                          <DropdownMenuItem 
                            onClick={() => handleManageRole(member)}
                            className="cursor-pointer"
                          >
                            Manage role
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem 
                          onClick={() => onDisableUser(member.id)}
                          className="cursor-pointer"
                        >
                          Disable user
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          onClick={() => onDeleteUser(member.id)}
                          className="cursor-pointer text-red-600 focus:text-red-600"
                        >
                          Delete user
                        </DropdownMenuItem>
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
        onSave={handleSaveRole}
      />
    </div>
  );
};

export default ProjectMembersTable;