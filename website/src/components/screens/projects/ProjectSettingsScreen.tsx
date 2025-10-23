import { useState, useEffect } from 'react';
import { useParams } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { 
  ProjectSettingsPanel, 
  type ProjectData, 
  type ActivityLogEntry
} from '@/components/custom/project/ProjectSettingsPanel';
import { type ProjectMember } from '@/components/custom/project/ProjectMembersTable';
import { type SharingPolicy } from '@/components/custom/project/SharingPolicySelector';
import { projectService } from '@/services/projectService';
import { toast } from 'sonner';
import { useUserPrefs } from '@/hooks/useUserPrefs';
import { SettingsSkeleton } from '@/components/custom/settings/SettingsSkeleton';


const ErrorMessage = ({ message }: { message: string }) => (
  <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
    <div className="bg-red-50 border border-red-200 text-red-800 px-6 py-4 rounded-lg shadow-lg max-w-md">
      <h3 className="font-medium mb-2">Error Loading Project</h3>
      <p>{message}</p>
    </div>
  </div>
);

export function ProjectSettingsScreen() {
  const { id: studyId } = useParams({ from: '/projects/$id/settings' });
  const queryClient = useQueryClient();
  const [project, setProject] = useState<ProjectData | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchProjectData = async () => {
      if (!studyId) {
        setError('No study ID provided');
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);

        const studyResponse = await projectService.getProject(studyId);
        
        const projectData: ProjectData = {
          id: studyResponse.id,
          title: studyResponse.name,
          description: studyResponse.description,
          pathogen: studyResponse.info?.pathogen,
          privacy: (studyResponse.privacy || studyResponse.info?.privacy) as SharingPolicy
        };

        setProject(projectData);

        try {
          const analyses = await projectService.getProjectAnalyses(studyId);
          const activities: ActivityLogEntry[] = analyses.map((analysis: any, index: number) => ({
            id: analysis.analysisId || `activity-${index}`,
            timestamp: analysis.createdAt || new Date().toISOString(),
            action: analysis.status === 'published' ? 'Published' : 'Uploaded',
            userName: analysis.info?.submittedBy || 'System User',
            userEmail: '',
            projectId: studyId,
            projectTitle: projectData.title,
            submissionId: analysis.analysisId,
            uploadedFiles: analysis.files?.map((f: any) => f.fileName) || []
          }));
          setActivityLog(activities);
        } catch (activityError) {
          console.warn('Could not fetch activity log:', activityError);
        }

        setIsLoading(false);
      } catch (error) {
        console.error('Failed to fetch project data:', error);
        setError('Failed to load project data. Please check if the study exists and try again.');
        setIsLoading(false);
      }
    };

    fetchProjectData();
  }, [studyId]);

  const displayToast = (message: string, type: 'success' | 'error' = 'success') => {
    if (type === 'success') {
      toast(
        <div className="flex items-start">
          <div className="flex-shrink-0 pt-0.5 text-green-600 dark:text-green-400">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <path d="m9 11 3 3L22 4"></path>
            </svg>
          </div>
          <div className="ml-3 flex-1">
            <p className="text-sm font-semibold">{message}</p>
          </div>
        </div>
      );
    } else {
      toast.error(message);
    }
  };

  const handleSaveProject = async (data: { title: string; description: string }) => {
    if (!project) return;

    try {
      await projectService.updateProject(project.id, {
        name: data.title,
        description: data.description
      });
      
      setProject(prev => prev ? { 
        ...prev, 
        title: data.title, 
        description: data.description 
      } : undefined);

      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['study', project.id] });

      displayToast('Project details updated successfully.');
    } catch (error) {
      displayToast('Failed to update project. Please try again.', 'error');
    }
  };

  const handleSavePolicy = async (policy: SharingPolicy) => {
    if (!project) return;

    try {
      await projectService.updateProject(project.id, {
        privacy: policy
      });
      
      setProject(prev => prev ? { ...prev, privacy: policy } : undefined);
      
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['study', project.id] });
      
      displayToast('Sharing policy updated successfully.');
      
    } catch (error) {
      displayToast('Failed to update sharing policy. Please try again.', 'error');
    }
  };

  const handleMembersInvited = () => {
  };

  if (error) return <ErrorMessage message={error} />;
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <div className="pl-0 pr-6 py-2">
          <SettingsSkeleton />
        </div>
      </div>
    );
  }
  
  if (!project) return null;

  return (
    <div className={`min-h-screen bg-neutral-50`}>
      <div className="pl-0 pr-6 py-2">        
        <ProjectSettingsPanel
          project={project}
          members={members}
          activityLog={activityLog}
          onSaveProject={handleSaveProject}
          onSavePolicy={handleSavePolicy}
          onMembersInvited={handleMembersInvited}
        />
      </div>
    </div>
  );
}
