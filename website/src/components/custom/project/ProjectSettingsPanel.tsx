import React, { useState, useEffect } from 'react';
import { FileText, Users, History, Shield } from 'lucide-react';
import { useNavigate } from '@tanstack/react-router';
import { ProjectInviteMembersDialog } from '@/components/custom/project/ProjectInviteMembersDialog';
import { type SharingPolicy } from '@/components/custom/project/SharingPolicySelector';
import { SharingPolicySection } from '@/components/custom/project/SharingPolicySection';
import { ProjectMembersSection, type ProjectMember } from '@/components/custom/project/ProjectMembersSection';
import { ActivityLogTable } from '@/components/custom/project/ActivityLogTable';
import { ProjectDetailsSection } from '@/components/custom/project/ProjectDetailsSection';
import { projectService } from '@/services/projectService';
import { toast } from 'sonner';

export type ProjectSettingsForm = {
  allowUploads: boolean
  requireApproval: boolean
  notifyOnUpload: boolean
}

export type ProjectData = {
  id: string;
  title: string;
  description: string;
  pathogen?: string;
  privacy?: SharingPolicy;
}

export type ActivityLogEntry = {
  id: string;
  timestamp: string;
  action: 'Signed In' | 'Uploaded' | 'Published' | 'Downloaded';
  userName: string;
  userEmail: string;
  projectId?: string;
  projectTitle?: string;
  downloadId?: string;
  submissionId?: string;
  downloadedSampleIds?: string[];
  publishedSampleIds?: string[];
  uploadedFiles?: string[];
}

export interface ProjectSettingsPanelProps {
  project?: ProjectData;
  members?: ProjectMember[];
  activityLog?: ActivityLogEntry[];
  onSaveProject?: (data: { title: string; description: string }) => void;
  onSavePolicy?: (policy: SharingPolicy) => void;
  onMembersInvited?: () => void;
  onDeleteProject?: () => void;
}

const settingsNav = [
  { id: 'details', title: 'Details', icon: FileText },
  { id: 'policy', title: 'Sharing Policy', icon: Shield },
  { id: 'members', title: 'Members', icon: Users },
  { id: 'log', title: 'Activity Log', icon: History },
];

export function ProjectSettingsPanel({
  project,
  members = [],
  activityLog = [],
  onSaveProject,
  onSavePolicy,
  onMembersInvited,
  onDeleteProject
}: ProjectSettingsPanelProps) {
  
  const navigate = useNavigate();
  const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false);
  const [logSearchTerm, setLogSearchTerm] = useState('');
  const [currentSharingPolicy, setCurrentSharingPolicy] = useState<SharingPolicy | undefined>(
    project?.privacy ?? undefined
  );
  const [localMembers, setLocalMembers] = useState<ProjectMember[]>(() => {
    const pendingKey = `pending-invitations-${project?.id || 'unknown'}`;
    const pendingInvitations = localStorage.getItem(pendingKey);
    const pending = pendingInvitations ? JSON.parse(pendingInvitations) : [];
    return [...members, ...pending];
  });

  useEffect(() => {
    if (project?.privacy) {
      setCurrentSharingPolicy(project.privacy);
    }
  }, [project?.privacy]);

  useEffect(() => {
    const pendingKey = `pending-invitations-${project?.id || 'unknown'}`;
    const pendingInvitations = localStorage.getItem(pendingKey);
    const pending = pendingInvitations ? JSON.parse(pendingInvitations) : [];
    setLocalMembers([...members, ...pending]);
  }, [members, project?.id]);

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

  const handleMembersInvited = (invitedData: { emails: string[]; role: string }) => {
    const newMembers: ProjectMember[] = invitedData.emails.map((email, index) => ({
      id: `pending-${Date.now()}-${index}`,
      name: email.split('@')[0],
      email: email,
      role: invitedData.role as ProjectMember['role'],
      status: 'Pending'
    }));
    
    const pendingKey = `pending-invitations-${project?.id || 'unknown'}`;
    const existingPending = localStorage.getItem(pendingKey);
    const currentPending = existingPending ? JSON.parse(existingPending) : [];
    const updatedPending = [...currentPending, ...newMembers];
    localStorage.setItem(pendingKey, JSON.stringify(updatedPending));
    
    setLocalMembers(prev => [...prev, ...newMembers]);
    onMembersInvited?.();
  };

  const handleSharingPolicyChange = (policy: SharingPolicy) => {
    setCurrentSharingPolicy(policy);
    onSavePolicy?.(policy);
  };

  const handleDownloadLog = () => {
    console.log('Download log requested');
  };

  const handleDeleteProject = async () => {
    if (!project?.id) {
      console.error('No project ID available for deletion');
      return;
    }
    
    try {
      await projectService.deleteProject(project.id);
      
      toast(
        <div className="flex items-start">
          <div className="flex-shrink-0 pt-0.5 text-green-600 dark:text-green-400">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <path d="m9 11 3 3L22 4"></path>
            </svg>
          </div>
          <div className="ml-3 flex-1">
            <p className="text-sm font-semibold">Project "{project.title}" has been deleted.</p>
          </div>
        </div>
      );
      
      navigate({ to: '/projects' });
      
    } catch (error) {
      console.error('Failed to delete project:', error);
      
      if (error instanceof Error) {
        if (error.message.includes('403')) {
          toast.error('Access denied - you may not have permission to delete this project');
        } else if (error.message.includes('404')) {
          console.error('Project not found - it may have already been deleted');
          toast(
            <div className="flex items-start">
              <div className="flex-shrink-0 pt-0.5 text-green-600 dark:text-green-400">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                  <path d="m9 11 3 3L22 4"></path>
                </svg>
              </div>
              <div className="ml-3 flex-1">
                <p className="text-sm font-semibold">Project "{project.title}" has been deleted.</p>
              </div>
            </div>
          );
          navigate({ to: '/projects' });
        } else {
          toast.error(`Failed to delete project: ${error.message}`);
        }
      }
    }
  };

  return (
    <>
      <div className="flex flex-col md:flex-row gap-8 lg:gap-12">
        {/* Navigation Sidebar */}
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

        {/* Main Content */}
        <main className="flex-1 space-y-8 min-w-0">
          {/* Project Details Section */}
          <section id="details" className="scroll-mt-24">
            <ProjectDetailsSection 
              project={project}
              onSaveProject={onSaveProject}
              onDeleteProject={handleDeleteProject}
            />
          </section>

          {/* Sharing Policy Section */}
          <section id="policy" className="scroll-mt-24">
            <SharingPolicySection
              privacy={currentSharingPolicy}
              onPrivacyChange={handleSharingPolicyChange}
            />
          </section>
          
          {/* Members Section */}
          <section id="members" className="scroll-mt-24">
            <ProjectMembersSection 
              members={localMembers} 
              onInviteMembers={() => setIsInviteDialogOpen(true)} 
            />
          </section>
          
          {/* Activity Log Section */}
          <section id="log" className="scroll-mt-24">
            <ActivityLogTable 
              logEntries={activityLog} 
              searchTerm={logSearchTerm}
              onSearchChange={setLogSearchTerm}
              onDownloadLog={handleDownloadLog}
            />
          </section>
        </main>
      </div>

      <ProjectInviteMembersDialog
        open={isInviteDialogOpen}
        onOpenChange={setIsInviteDialogOpen}
        projectId={project?.id || '1'}
        defaultRole="Viewer"
        onSuccess={(invitedEmails, selectedRole) => {
          handleMembersInvited({ emails: invitedEmails, role: selectedRole });
        }}
      />
    </>
  );
}