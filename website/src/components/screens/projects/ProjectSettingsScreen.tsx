import * as React from 'react';
import { useParams, useNavigate } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { 
  ProjectSettingsPanel, 
  type ProjectData
} from '@/components/custom/project/ProjectSettingsPanel';
import { type SharingPolicy } from '@/components/custom/project/SharingPolicySelector';
import { projectService } from '@/services/projectService';
import { usePermissions } from '@/hooks/usePermissions';
import { toast } from 'sonner';
import { ProjectSettingsSkeleton } from '@/components/custom/project/ProjectSettingsSkeleton';
import { folioApi } from '@/utils/apiClient';
import { 
  mapBackendLogToFrontend, 
  deduplicateActivityLogEntries, 
  type BackendLogEntry, 
  type FrontendActivityLogEntry,
  type PaginatedActivityLogResponse,
  type ActivityLogPagination
} from '@/utils/activityLogHelpers';

const ErrorMessage = React.memo(({ message }: { message: string }) => (
  <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
    <div className="bg-red-50 border border-red-200 text-red-800 px-6 py-4 rounded-lg shadow-lg max-w-md">
      <h3 className="font-medium mb-2">Error Loading Project</h3>
      <p>{message}</p>
    </div>
  </div>
));

export function ProjectSettingsScreen() {
  const { id: studyId } = useParams({ from: '/projects/$id/settings' });
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const permissions = usePermissions();
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pagination, setPagination] = React.useState<ActivityLogPagination | null>(null);
  const [allActivityLog, setAllActivityLog] = React.useState<FrontendActivityLogEntry[]>([]);
  const [displayedLog, setDisplayedLog] = React.useState<FrontendActivityLogEntry[]>([]);
  const itemsPerPage = 5;

  const projectQuery = useQuery({
    queryKey: ['project', studyId, 'settings'],
    queryFn: async (): Promise<ProjectData> => {
      const studyResponse = await projectService.getProject(studyId);
      return {
        id: studyResponse.id,
        title: studyResponse.name,
        description: studyResponse.description,
        pathogen: studyResponse.info?.pathogen,
        privacy: (studyResponse.privacy || studyResponse.info?.privacy) as SharingPolicy,
        organisation_id: studyResponse.organization
      };
    },
    staleTime: 10 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    retry: 1,
  });

  React.useEffect(() => {
    if (!permissions.ready || !projectQuery.data) return;

    const canAccess = permissions.canManageProjectSettings(
      projectQuery.data.id,
      projectQuery.data.organisation_id
    );

    if (!canAccess) {
      toast.error('You do not have permission to access project settings');
      navigate({ to: '/projects/$id', params: { id: studyId } });
    }
  }, [permissions.ready, projectQuery.data, permissions, navigate, studyId]);

  const [showExtendedSkeleton, setShowExtendedSkeleton] = React.useState(true);
  
  React.useEffect(() => {
    if (projectQuery.data && permissions.ready) {
      const timer = setTimeout(() => {
        setShowExtendedSkeleton(false);
      }, 500);
      
      return () => clearTimeout(timer);
    }
  }, [projectQuery.data, permissions.ready]);

  const activityLogQuery = useQuery({
    queryKey: ['activity-log', studyId],
    queryFn: async (): Promise<FrontendActivityLogEntry[]> => {
      const response = await folioApi.getActivityLog(studyId, { page: 1, limit: 100 });
      if (!response.ok) throw new Error('Failed to fetch activity log');
      
      const data = await response.json() as PaginatedActivityLogResponse;
      const logEntries = Array.isArray(data) ? data : (data.logs || []);
      
      if (logEntries.length === 0) {
        setAllActivityLog([]);
        setDisplayedLog([]);
        setPagination(null);
        return [];
      }
      
      const mappedEntries: FrontendActivityLogEntry[] = [];
      logEntries.forEach((entry: BackendLogEntry) => {
        try {
          const mapped = mapBackendLogToFrontend(entry);
          if (mapped) {
            mappedEntries.push(mapped);
          }
        } catch (err) {
        }
      });
      
      const deduplicatedEntries = deduplicateActivityLogEntries(mappedEntries);
      
      deduplicatedEntries.sort((a, b) => {
        return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      });
      
      setAllActivityLog(deduplicatedEntries);
      
      const totalItems = deduplicatedEntries.length;
      const totalPages = Math.ceil(totalItems / itemsPerPage);
      const startIndex = (currentPage - 1) * itemsPerPage;
      const endIndex = startIndex + itemsPerPage;
      const paginatedEntries = deduplicatedEntries.slice(startIndex, endIndex);
      
      setDisplayedLog(paginatedEntries);
      
      const clientPagination: ActivityLogPagination = {
        page: currentPage,
        limit: itemsPerPage,
        total_entries: totalItems,
        total_pages: totalPages,
        has_next: currentPage < totalPages,
        has_prev: currentPage > 1
      };
      
      setPagination(clientPagination);
      
      return deduplicatedEntries;
    },
    enabled: !!studyId,
    refetchInterval: 15000,
    staleTime: 10000,
  });

  const handlePageChange = React.useCallback((page: number) => {
    setCurrentPage(page);
    
    const startIndex = (page - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedEntries = allActivityLog.slice(startIndex, endIndex);
    setDisplayedLog(paginatedEntries);
    
    const totalItems = allActivityLog.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    
    const updatedPagination: ActivityLogPagination = {
      page: page,
      limit: itemsPerPage,
      total_entries: totalItems,
      total_pages: totalPages,
      has_next: page < totalPages,
      has_prev: page > 1
    };
    
    setPagination(updatedPagination);
  }, [allActivityLog]);

  React.useEffect(() => {
    if (!studyId) return;

    const interval = setInterval(() => {
      const fetchActivityLog = async () => {
        try {
          const response = await folioApi.getActivityLog(studyId, { page: 1, limit: 100 });
          if (!response.ok) return;
          
          const data = await response.json() as PaginatedActivityLogResponse;
          const logEntries = Array.isArray(data) ? data : (data.logs || []);
          
          if (logEntries.length === 0) return;
          
          const mappedEntries: FrontendActivityLogEntry[] = [];
          logEntries.forEach((entry: BackendLogEntry) => {
            try {
              const mapped = mapBackendLogToFrontend(entry);
              if (mapped) {
                mappedEntries.push(mapped);
              }
            } catch (err) {
  
            }
          });
          
          const deduplicatedEntries = deduplicateActivityLogEntries(mappedEntries);
          
          deduplicatedEntries.sort((a, b) => 
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
          );
          
          setAllActivityLog(deduplicatedEntries);
          
          const startIndex = (currentPage - 1) * itemsPerPage;
          const endIndex = startIndex + itemsPerPage;
          const paginatedEntries = deduplicatedEntries.slice(startIndex, endIndex);
          setDisplayedLog(paginatedEntries);
          
          const totalItems = deduplicatedEntries.length;
          const totalPages = Math.ceil(totalItems / itemsPerPage);
          
          const updatedPagination: ActivityLogPagination = {
            page: currentPage,
            limit: itemsPerPage,
            total_entries: totalItems,
            total_pages: totalPages,
            has_next: currentPage < totalPages,
            has_prev: currentPage > 1
          };
          
          setPagination(updatedPagination);
        } catch (error) {
        }
      };
      
      fetchActivityLog();
    }, 15000);

    return () => clearInterval(interval);
  }, [studyId, currentPage]);

  const displayToast = React.useCallback((message: string, type: 'success' | 'error' = 'success') => {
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
  }, []);

  const handleSaveProject = React.useCallback(async (data: { title: string; description: string }) => {
    const project = projectQuery.data;
    if (!project) return;

    try {
      await projectService.updateProject(project.id, {
        name: data.title,
        description: data.description
      });
      
      queryClient.setQueryData(['project', studyId, 'settings'], (prev: ProjectData | undefined) => 
        prev ? { 
          ...prev, 
          title: data.title, 
          description: data.description 
        } : undefined
      );

      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['study', project.id] });

      displayToast('Project details updated successfully.');
    } catch (error) {
      displayToast('Failed to update project. Please try again.', 'error');
    }
  }, [projectQuery.data, queryClient, studyId, displayToast]);

  const handleSavePolicy = React.useCallback(async (policy: SharingPolicy) => {
    const project = projectQuery.data;
    if (!project) return;

    try {
      await projectService.updateProject(project.id, {
        privacy: policy
      });

      queryClient.setQueryData(['project', studyId, 'settings'], (prev: ProjectData | undefined) => 
        prev ? { ...prev, privacy: policy } : undefined
      );
      
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['study', project.id] });
      
      displayToast('Sharing policy updated successfully.');
      
    } catch (error) {
      displayToast('Failed to update sharing policy. Please try again.', 'error');
    }
  }, [projectQuery.data, queryClient, studyId, displayToast]);

  const handleMembersInvited = React.useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['activity-log', studyId] });
  }, [queryClient, studyId]);

  if (projectQuery.error) {
    return <ErrorMessage message="Failed to load project data. Please check if the study exists and try again." />;
  }
  
  if (projectQuery.isLoading || showExtendedSkeleton || !permissions.ready) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <div className="pl-0 pr-6 py-2">
          <ProjectSettingsSkeleton loading={projectQuery.isLoading || showExtendedSkeleton} delay={250} />
        </div>
      </div>
    );
  }
  
  if (!projectQuery.data) return null;

  return (
    <div className="min-h-screen bg-neutral-50">
      <div className="pl-0 pr-6 py-2">        
        <ProjectSettingsPanel
          project={projectQuery.data}
          members={[]}
          activityLog={displayedLog}
          activityLogLoading={activityLogQuery.isLoading}
          activityLogError={activityLogQuery.error?.message}
          activityLogPagination={pagination}
          onActivityLogPageChange={handlePageChange}
          onSaveProject={handleSaveProject}
          onSavePolicy={handleSavePolicy}
          onMembersInvited={handleMembersInvited}
        />
      </div>
    </div>
  );
}

