import * as React from 'react';
import { FileText, Users, History, Shield } from 'lucide-react';
import { useNavigate } from '@tanstack/react-router';
import { ProjectInviteMembersDialog } from '@/components/custom/project/ProjectInviteMembersDialog';
import { type SharingPolicy } from '@/components/custom/project/SharingPolicySelector';
import { SharingPolicySection } from '@/components/custom/project/SharingPolicySection';
import { ProjectMembersSection, type ProjectMember } from '@/components/custom/project/ProjectMembersSection';
import { ActivityLogTable } from '@/components/custom/project/ActivityLogTable';
import { ProjectDetailsSection } from '@/components/custom/project/ProjectDetailsSection';
import { projectService } from '@/services/projectService';
import { usePermissions } from '@/hooks/usePermissions';
import { toast } from 'sonner';
import { type FrontendActivityLogEntry, type ActivityLogPagination } from '@/utils/activityLogHelpers';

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
  organisation_id?: string;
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
  activityLog: FrontendActivityLogEntry[];
  activityLogLoading: boolean;
  activityLogError?: string | null;
  activityLogPagination?: ActivityLogPagination | null;
  onActivityLogPageChange?: (page: number) => void;
  onSaveProject?: (data: { title: string; description: string }) => void;
  onSavePolicy?: (policy: SharingPolicy) => void;
  onMembersInvited?: () => void;
  onDeleteProject?: () => void;
}

const allSettingsNav = [
  { id: 'details', title: 'Details', icon: FileText },
  { id: 'policy', title: 'Sharing Policy', icon: Shield },
  { id: 'members', title: 'Members', icon: Users },
  { id: 'log', title: 'Activity Log', icon: History },
];

export const ProjectSettingsPanel = React.memo(function ProjectSettingsPanel({
  project,
  activityLog,
  activityLogLoading,
  activityLogError,
  activityLogPagination,
  onActivityLogPageChange,
  onSaveProject,
  onSavePolicy,
  onMembersInvited,
}: ProjectSettingsPanelProps) {
  
  const navigate = useNavigate();
  const permissions = usePermissions();
  const [isInviteDialogOpen, setIsInviteDialogOpen] = React.useState(false);
  const [refreshTrigger, setRefreshTrigger] = React.useState(0);

  const projectId = project?.id || '';
  const projectOrgId = project?.organisation_id;

  const canManageSettings = permissions.canManageProjectSettings(projectId, projectOrgId);
  const canDeleteProject = permissions.canDeleteProject(projectId, projectOrgId);
  
  const canViewActivityLog = React.useMemo(() => {
    if (!permissions.ready || !projectId) return false;

    if (projectOrgId && permissions.isMyOrgProject(projectOrgId)) {
      if (permissions.isOwner() || permissions.isOrgAdmin()) {
        return true;
      }
    }
    
    return permissions.isProjectAdmin(projectId);
  }, [permissions, projectId, projectOrgId]);

  const currentSharingPolicy = React.useMemo(() => project?.privacy, [project?.privacy]);

  const handleNavClick = React.useCallback((e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
    e.preventDefault();
    const element = document.getElementById(targetId);
    if (element) {
      element.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    }
  }, []);

  const handleMembersInvited = React.useCallback((invited: { email: string; role: string; }[]) => {
    if (project?.id) {
      const storageKey = `agari_pending_project_invites_${project.id}`;
      const existing = localStorage.getItem(storageKey);
      const existingInvites = existing ? JSON.parse(existing) : [];
      
      const newInvites = invited.map(inv => ({
        email: inv.email,
        role: inv.role,
        invitedAt: Date.now()
      }));
      
      localStorage.setItem(storageKey, JSON.stringify([...existingInvites, ...newInvites]));
      
      setTimeout(() => {
        setRefreshTrigger(prev => prev + 1);
      }, 100);
    } else {
      setRefreshTrigger(prev => prev + 1);
    }
    
    onMembersInvited?.();
  }, [project?.id, onMembersInvited]);

  const handleSharingPolicyChange = React.useCallback((policy: SharingPolicy) => {
    if (!canManageSettings) {
      toast.error('You do not have permission to change the sharing policy');
      return;
    }
    onSavePolicy?.(policy);
  }, [onSavePolicy, canManageSettings]);

  const handleDeleteProject = React.useCallback(async () => {
    if (!project?.id) {
      console.error('No project ID available for deletion');
      return;
    }
    
    if (!canDeleteProject) {
      toast.error('You do not have permission to delete this project');
      return;
    }
    
    try {
      await projectService.deleteProject(project.id);
      
      toast(
        <div className="flex items-start">
          <div className="shrink-0 pt-0.5 text-green-600 dark:text-green-400">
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
              <div className="shrink-0 pt-0.5 text-green-600 dark:text-green-400">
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
  }, [project, navigate, canDeleteProject]);

  const visibleNav = React.useMemo(() => {
    return allSettingsNav.filter(item => {
      if (item.id === 'log') {
        return canViewActivityLog;
      }
      return true;
    });
  }, [canViewActivityLog]);

  return (
    <>
      <div className="flex flex-col md:flex-row gap-8 lg:gap-12">
        {/* Navigation Sidebar */}
        <nav className="md:w-56">
          <div className="sticky top-24 space-y-1">
            {visibleNav.map((item) => (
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
              projectId={project?.id}
              organizationId={projectOrgId}
              onInviteMembers={() => setIsInviteDialogOpen(true)}
              refreshTrigger={refreshTrigger}
            />
          </section>
          
          {/* Activity Log Section */}
          {canViewActivityLog && (
            <section id="log" className="scroll-mt-24">
              <ActivityLogTable 
                projectId={project?.id || ''}
                logEntries={activityLog}
                loading={activityLogLoading}
                error={activityLogError}
                pagination={activityLogPagination}
                onPageChange={onActivityLogPageChange}
              />
            </section>
          )}
        </main>
      </div>

      <ProjectInviteMembersDialog
        open={isInviteDialogOpen}
        onOpenChange={setIsInviteDialogOpen}
        projectId={project?.id || ''}
        organizationId={projectOrgId}
        defaultRole="Viewer"
        onSuccess={handleMembersInvited}
      />
    </>
  );
});
