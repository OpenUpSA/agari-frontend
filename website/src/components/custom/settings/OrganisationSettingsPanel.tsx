import React, { useState, useEffect } from 'react';
import { Building, Users, Activity } from 'lucide-react';
import { OrganisationConfigurationSection } from './OrganisationConfigurationSection';
import { MembersSection, type OrgMember } from './MembersSection';
import { OrganisationActivityLogSection } from './OrganisationActivityLogSection';
import { OrganisationInviteMembersDialog, type OrganisationInviteRole } from './OrganisationInviteMembersDialog';
import { ManageRoleDialog } from '@/components/custom/project/ManageRoleDialog';
import { organisationService } from '@/services/organisationService';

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
  projectCount?: number;
  isMixed?: boolean;
  showAllProjects?: boolean;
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
  organisationId?: string;
}

const settingsNav = [
  { id: 'organisation', title: 'Organisation', icon: Building },
  { id: 'members', title: 'Members', icon: Users },
  { id: 'activity', title: 'Activity Log', icon: Activity },
];

const initialMembers: ProjectMember[] = [];

export function OrganisationSettingsPanel({
  initial,
  saving = false,
  onSave,
  organisationId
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

  useEffect(() => {
    const fetchMembers = async () => {
      if (!organisationId) return;
      
      try {
        const orgMembers = await organisationService.listOrganisationMembers(organisationId);
        
        
        const mappedMembers: ProjectMember[] = orgMembers.map((member) => {
          return {
            id: member.user_id,
            name: `${member.name || ''} ${member.surname || ''}`.trim() || member.email.split('@')[0],
            email: member.email,
            role: member.role || 'No Role',
            status: 'Active',
            projectCount: member.projectCount,
            isMixed: member.isMixed,
            showAllProjects: member.showAllProjects
          };
        });
        
        setMembers(mappedMembers);
      } catch (error) {
        console.error('Failed to fetch organization members:', error);
      }
    };
  
    fetchMembers();
  }, [organisationId]);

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

  const handleMembersInvited = (invitedEmails: string[], selectedRole: OrganisationInviteRole) => {
    const roleMapping: Record<OrganisationInviteRole, string> = {
      'Organisation Admin': 'Organisation Admin',
      'Organisation Contributor': 'Organisation Contributor', 
      'Organisation Viewer': 'Organisation Viewer'
    };

    const newMembers: ProjectMember[] = invitedEmails.map((email, index) => ({
      id: `invited-${Date.now()}-${index}`,
      name: email.split('@')[0],
      email: email,
      role: roleMapping[selectedRole],
      status: 'Active',
      showAllProjects: true,
      projectCount: 0,
      isMixed: false
    }));

    setMembers(prevMembers => [...prevMembers, ...newMembers]);
  };

  const handleInviteMembers = () => {
    setIsInviteDialogOpen(true);
  };

  const handleManageMember = (member: ProjectMember) => {
    setSelectedMember(member);
    setIsManageRoleDialogOpen(true);
  };

  const handleRoleSave = async (role: string, isActive: boolean) => {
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

  const handleDeleteMember = async (member: OrgMember) => {
    if (!organisationId) {
      console.error('Organisation ID is required to delete member');
      return;
    }

    try {
      await organisationService.removeOrganisationMember(organisationId, member.id);
      
      setMembers(prevMembers => 
        prevMembers.filter(m => m.id !== member.id)
      );
      
    } catch (error) {
      console.error('Failed to delete member:', error);
      throw error;
    }
  };

  return (
    <>
      <div className="flex flex-col md:flex-row gap-8 lg:gap-12">
        <nav className="md:w-56">
          <div className="sticky top-24 space-y-1">
            {settingsNav.map((item) => (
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
            onDeleteMember={handleDeleteMember}
            organisationId={organisationId}
          />
          
          <OrganisationActivityLogSection />
        </main>
      </div>

      <OrganisationInviteMembersDialog
        open={isInviteDialogOpen}
        onOpenChange={setIsInviteDialogOpen}
        organisationId="org-1"
        defaultRole="Organisation Viewer"
        onSuccess={handleMembersInvited}
      />

      {selectedMember && (
        <ManageRoleDialog
          open={isManageRoleDialogOpen}
          onOpenChange={setIsManageRoleDialogOpen}
          memberName={selectedMember.name}
          currentRole={selectedMember.role}
          isActive={selectedMember.status === 'Active'}
          projectRoles={[]}
          availableProjects={[]}
          projectId=""
          onSave={handleRoleSave}
        />
      )}
    </>
  );
}

