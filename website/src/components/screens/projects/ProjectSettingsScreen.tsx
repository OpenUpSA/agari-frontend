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

const Toast = ({ message, show, onClose, type = 'success' }: { 
  message: string; 
  show: boolean; 
  onClose: () => void;
  type?: 'success' | 'error';
}) => {
  if (!show) return null;
  
  const isError = type === 'error';
  
  return (
    <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50">
      <div className={`${isError ? 'bg-red-50 border-red-200 text-red-800' : 'bg-green-50 border-green-200 text-green-800'} border px-4 py-3 rounded-lg shadow-lg flex items-center gap-3`}>
        <div className={`w-5 h-5 ${isError ? 'bg-red-500' : 'bg-green-500'} text-white rounded-full flex items-center justify-center text-sm`}>
          {isError ? '✕' : '✓'}
        </div>
        <span className="font-medium">{isError ? 'Error' : 'Success'}</span>
        <span>{message}</span>
        <button 
          onClick={onClose}
          className={`ml-2 ${isError ? 'text-red-800 hover:text-red-800' : 'text-green-800 hover:text-green-800'}`}
        >
          ✕
        </button>
      </div>
    </div>
  );
};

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
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error'>('success');
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>([]);

  useEffect(() => {
    const fetchProjectData = async () => {
      if (!studyId) {
        setError('No study ID provided');
        return;
      }

      try {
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
            userEmail: 'system@nicd.ac.za',
            projectId: studyId,
            projectTitle: projectData.title,
            submissionId: analysis.analysisId,
            uploadedFiles: analysis.files?.map((f: any) => f.fileName) || []
          }));
          setActivityLog(activities);
        } catch (activityError) {
          console.warn('Could not fetch activity log:', activityError);
        }

      } catch (error) {
        console.error('Failed to fetch project data:', error);
        setError('Failed to load project data. Please check if the study exists and try again.');
      }
    };

    fetchProjectData();
  }, [studyId]);

  const displayToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 5000);
  };

  const handleSaveProject = async (data: { title: string; description: string }) => {
    if (!project) return;

    try {
      await projectService.updateProject(project.id, {
        name: data.title,
        description: data.description,
        organization: 'NICD South Africa'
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
    displayToast('Invitations sent successfully.');
  };

  if (error) return <ErrorMessage message={error} />;
  if (!project) return null;

  return (
    <div className="min-h-screen bg-neutral-50">
      <div className="pl-0 pr-6 py-2">
        <Toast 
          message={toastMessage} 
          show={showToast} 
          type={toastType}
          onClose={() => setShowToast(false)} 
        />
        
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
