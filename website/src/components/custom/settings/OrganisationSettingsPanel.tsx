import React, { useState, useEffect } from 'react';
import { Building, Users, Activity } from 'lucide-react';
import { OrganisationConfigurationSection } from './OrganisationConfigurationSection';
import { MembersSection } from './MembersSection';
import { OrganisationActivityLogSection } from './OrganisationActivityLogSection';
import { ProjectInviteMembersDialog } from '@/components/custom/project/ProjectInviteMembersDialog';
import { ManageRoleDialog } from '@/components/custom/project/ManageRoleDialog';

export type OrgForm = {
  name: string;
  slug: string;
  region: string;
  contactName: string;
  contactEmail: string;
  description: string;
};

export type ProjectMember = {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
};

export type ActivityLogEntry = {
  id: string;
  user: string;
  action: string;
  date: string;
};

export interface OrganisationSettingsPanelProps {
  initial?: OrgForm;
  saving?: boolean;
  onSave: (data: OrgForm) => void;
}

const settingsNav = [
  { id: 'organisation', title: 'Organisation', icon: Building },
  { id: 'members', title: 'Members', icon: Users },
  { id: 'activity', title: 'Activity Log', icon: Activity },
];

const initialMembers: ProjectMember[] = [
  {
    id: '1',
    name: 'Max Theiler',
    email: 'owner@nicd.ac.za',
    role: 'Owner',
    status: 'Active'
  },
  {
    id: '2',
    name: 'Allan MacLeod Cormack',
    email: 'admin@nicd.ac.za',
    role: 'Organisation Admin',
    status: 'Active'
  },
  {
    id: '3',
    name: 'Aaron Klug',
    email: 'contributor1@lab.bio',
    role: 'Mixed',
    status: 'Active'
  }
];

export function OrganisationSettingsPanel({
  initial,
  saving = false,
  onSave
}: OrganisationSettingsPanelProps) {
  
  const [currentOrg, setCurrentOrg] = useState<OrgForm>({
    name: '',
    slug: '',
    region: '',
    contactName: '',
    contactEmail: '',
    description: ''
  });
  const [members, setMembers] = useState<ProjectMember[]>(initialMembers);
  
  const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false);
  const [isManageRoleDialogOpen, setIsManageRoleDialogOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<ProjectMember | null>(null);

  useEffect(() => {
    if (initial) {
      setCurrentOrg(initial);
    }
  }, [initial]);

  const currentUserId = '1';

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
    e.preventDefault();
    const element = document.getElementById(targetId);
    if (element) {
      element.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    }
  };

  const handleSave = (data: OrgForm) => {
    setCurrentOrg(data);
    onSave(data);
  };

  const handleMembersInvited = (invitedEmails: string[]) => {
    
    const newMembers: ProjectMember[] = invitedEmails.map((email, index) => ({
      id: `invited-${Date.now()}-${index}`,
      name: email.split('@')[0],
      email: email,
      role: 'Viewer',
      status: 'Active'
    }));

    setMembers(prevMembers => [...prevMembers, ...newMembers]);
    setIsInviteDialogOpen(false);
  };

  const handleInviteMembers = () => {
    setIsInviteDialogOpen(true);
  };

  const handleManageMember = (member: ProjectMember) => {
    setSelectedMember(member);
    setIsManageRoleDialogOpen(true);
  };

  const handleRoleSave = (role: string, isActive: boolean) => {
    if (selectedMember) {
      setMembers(prevMembers => 
        prevMembers.map(member => 
          member.id === selectedMember.id 
            ? { ...member, role, status: isActive ? 'Active' : 'Inactive' }
            : member
        )
      );
    }
    
    setIsManageRoleDialogOpen(false);
    setSelectedMember(null);
  };

  return (
    <>
      {/* <div className="bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-gray-800 mb-8">
        <div className="container mx-auto px-4 sm:px-2 lg:px-8">
          <div className="py-6">
            <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">Settings</h1>
            <p className="mt-2 text-gray-500 dark:text-gray-400">Manage settings for {currentOrg.name || 'your organisation'}.</p>
          </div>
        </div>
      </div> */}

      <div className="flex flex-col md:flex-row gap-8 lg:gap-12">
        <nav className="md:w-56">
          <div className="sticky top-24 space-y-1">
            {settingsNav.map(item => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => handleNavClick(e, item.id)}
                className="group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <item.icon className="h-5 w-5 text-gray-500" />
                <span>{item.title}</span>
              </a>
            ))}
          </div>
        </nav>

        <main className="flex-1 space-y-8 min-w-0">
          <OrganisationConfigurationSection
            currentOrg={currentOrg}
            saving={saving}
            onSave={handleSave}
          />
          
          <MembersSection
            members={members}
            saving={saving}
            onInviteMembers={handleInviteMembers}
            onManageMember={handleManageMember}
          />
          
          <OrganisationActivityLogSection />
        </main>
      </div>

      <ProjectInviteMembersDialog
        open={isInviteDialogOpen}
        onOpenChange={setIsInviteDialogOpen}
        projectId="org-1"
        defaultRole="Viewer"
        onSuccess={handleMembersInvited}
      />

      {selectedMember && (
        <ManageRoleDialog
          open={isManageRoleDialogOpen}
          onOpenChange={setIsManageRoleDialogOpen}
          memberName={selectedMember.name}
          currentRole={selectedMember.role}
          isActive={selectedMember.status === 'Active'}
          onSave={handleRoleSave}
        />
      )}
    </>
  );
}
