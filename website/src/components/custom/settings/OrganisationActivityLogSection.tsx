import React, { useEffect, useState, useCallback } from 'react';
import { usePermissions } from '@/hooks/usePermissions';
import { InlineLoading } from '@/components/custom/empty/InlineLoading';
import { AccessDeniedNotice } from '@/components/custom/AccessDeniedNotice';
import { platformApi } from '@/utils/apiClient';
import { 
  mapBackendLogToFrontend, 
  deduplicateActivityLogEntries,
  type FrontendActivityLogEntry, 
  type PaginatedActivityLogResponse,
  type BackendLogEntry,
  type ActivityLogPagination
} from '@/utils/activityLogHelpers';
import { toast } from 'sonner';
import { Users, FolderPlus, Rocket, Upload, AlertCircle, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface OrganisationActivityLogSectionProps {
  organisationId: string;
}

export function OrganisationActivityLogSection({ 
  organisationId
}: OrganisationActivityLogSectionProps) {
  const permissions = usePermissions();
  const [displayedLog, setDisplayedLog] = useState<FrontendActivityLogEntry[]>([]);
  const [allActivityLog, setAllActivityLog] = useState<FrontendActivityLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState<ActivityLogPagination | null>(null);
  const itemsPerPage = 5;

  const actionIcons: Record<FrontendActivityLogEntry['actionType'], React.FC<React.SVGProps<SVGSVGElement>>> = {
    'user': Users,
    'project': FolderPlus,
    'submission': Rocket,
    'file': Upload,
    'organization': Users,
  };
  
  useEffect(() => {
    const fetchActivityLog = async () => {
      if (!organisationId || organisationId === 'undefined' || organisationId === 'null') {
        setError('Invalid organization ID');
        setLoading(false);
        return;
      }
      
      try {
        setLoading(true);
        setError(null);
        
        const response = await platformApi.getActivityLog(organisationId, { page: 1, limit: 100 });
        
        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Failed to fetch activity log: ${response.status} - ${errorText}`);
        }
        
        const data = await response.json() as PaginatedActivityLogResponse;
        const logEntries = Array.isArray(data) ? data : (data.logs || []);
        
        if (logEntries.length === 0) {
          setDisplayedLog([]);
          setAllActivityLog([]);
          setPagination(null);
          return;
        }
        
        const mappedEntries: FrontendActivityLogEntry[] = [];
        const mappingErrors: string[] = [];
        
        logEntries.forEach((entry: BackendLogEntry, index: number) => {
          try {
            const mapped = mapBackendLogToFrontend(entry);
            if (mapped) {
              mappedEntries.push(mapped);
            }
          } catch (err) {
            mappingErrors.push(`Entry ${index}: ${err instanceof Error ? err.message : 'Unknown error'}`);
          }
        });
        
        if (mappingErrors.length > 0) {
          toast.warning('Some activity log entries could not be displayed', {
            description: `${mappingErrors.length} of ${logEntries.length} entries had errors`
          });
        }
        
        const deduplicatedEntries = deduplicateActivityLogEntries(mappedEntries);
        
        deduplicatedEntries.sort((a, b) => 
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
        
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
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        setError(errorMessage);
        toast.error('Failed to load activity log', {
          description: errorMessage
        });
        setDisplayedLog([]);
      } finally {
        setLoading(false);
      }
    };

    fetchActivityLog();
  }, [organisationId]);

  const handlePageChange = useCallback((page: number) => {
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

  useEffect(() => {
    if (!organisationId || organisationId === 'undefined' || organisationId === 'null') return;

    const interval = setInterval(() => {
      const fetchActivityLog = async () => {
        try {
          const response = await platformApi.getActivityLog(organisationId, { page: 1, limit: 100 });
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
  }, [organisationId, currentPage]);

  const handleDownloadLog = useCallback(() => {
    if (allActivityLog.length === 0) {
      toast.error('No activity log data to download');
      return;
    }

    const csvHeader = 'User,Email,Action,Description,Date\n';
    const csvRows = allActivityLog.map(entry => {
      const userName = entry.userName.replace(/"/g, '""');
      const userEmail = entry.userEmail.replace(/"/g, '""');
      const action = entry.action.replace(/"/g, '""');
      const description = (entry.description || '').replace(/"/g, '""');
      const date = new Date(entry.timestamp).toLocaleString('en-US', {
        month: 'numeric',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
      
      return `"${userName}","${userEmail}","${action}","${description}","${date}"`;
    }).join('\n');

    const csvContent = csvHeader + csvRows;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `organisation-activity-log-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    toast.success('Activity log downloaded successfully');
  }, [allActivityLog]);
  
  if (!organisationId) {
    return null;
  }
  
  if (!permissions.ready || loading) {
    return (
      <section id="activity" className="scroll-mt-24">
        <div className="border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-gray-900">
          <div className="flex flex-col space-y-1.5 p-6 border-b border-gray-200 dark:border-gray-800">
            <h3 className="text-2xl font-semibold leading-none tracking-tight">Organisation Activity Log</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">Tracks key events like project and member changes in the organisation.</p>
          </div>
          <div className="p-6">
            <div className="text-center text-sm text-gray-500 dark:text-gray-400">
              <InlineLoading />
            </div>
          </div>
        </div>
      </section>
    );
  }
  
  if (!permissions.canViewOrgActivityLog(organisationId)) {
    return (
      <section id="activity" className="scroll-mt-24">
        <div className="border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-gray-900">
          <div className="flex flex-col space-y-1.5 p-6 border-b border-gray-200 dark:border-gray-800">
            <h3 className="text-2xl font-semibold leading-none tracking-tight">Organisation Activity Log</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">Tracks key events like project and member changes in the organisation.</p>
          </div>
          <div className="p-6">
            <AccessDeniedNotice
              title="Access Denied"
              message="Only Organisation Owners and Admins can view the activity log."
            />
          </div>
        </div>
      </section>
    );
  }
  
  return (
    <section id="activity" className="scroll-mt-24">
      <div className="border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-gray-900">
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-800">
          <div className="flex flex-col space-y-1.5">
            <h3 className="text-2xl font-semibold leading-none tracking-tight">Organisation Activity Log</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">Tracks key events like project and member changes in the organisation.</p>
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownloadLog}
            disabled={allActivityLog.length === 0}
          >
            <Download className="h-4 w-4 mr-2" />
            Download Log
          </Button>
        </div>
        
        {error && (
          <div className="p-6 border-b border-gray-200 dark:border-gray-800">
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
              <div className="flex items-start">
                <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-red-800 dark:text-red-200">
                    Error Loading Activity Log
                  </h3>
                  <div className="mt-1 text-sm text-red-700 dark:text-red-300">
                    {error}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        
        <div className="p-6">
          <div className="rounded-md border border-gray-200 dark:border-gray-800">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-800">
                  <th className="text-left p-4 font-medium text-sm text-gray-900 dark:text-gray-100">User</th>
                  <th className="text-left p-4 font-medium text-sm text-gray-900 dark:text-gray-100">Action</th>
                  <th className="text-left p-4 font-medium text-sm text-gray-900 dark:text-gray-100">Date</th>
                </tr>
              </thead>
              <tbody>
                {displayedLog.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="p-8 text-center text-sm text-gray-500 dark:text-gray-400">
                      No activity to display.
                    </td>
                  </tr>
                ) : (
                  displayedLog.map((entry) => {
                    const Icon = actionIcons[entry.actionType] || FolderPlus;
                    
                    return (
                      <tr key={entry.id} className="border-b border-gray-100 dark:border-gray-800 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                        <td className="p-4">
                          <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {entry.userName}
                          </div>
                          {entry.userEmail && (
                            <div className="text-sm text-gray-500 dark:text-gray-400">{entry.userEmail}</div>
                          )}
                        </td>
                        <td className="p-4">
                          <div className="flex items-start gap-2">
                            <Icon className="h-4 w-4 text-gray-400 dark:text-gray-500 flex-shrink-0 mt-0.5" />
                            <div className="flex-1 min-w-0">
                              <div className="text-sm text-gray-900 dark:text-gray-100">{entry.action}</div>
                              {entry.description && entry.description !== entry.action && (
                                <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                  {entry.description}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="p-4 text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">
                          {new Date(entry.timestamp).toLocaleString('en-US', {
                            month: 'numeric',
                            day: 'numeric',
                            year: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit',
                            hour12: true
                          })}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between mt-4">
            <div className="text-sm text-gray-500 dark:text-gray-400">
              {pagination ? (
                <>
                  Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total_entries)} of {pagination.total_entries} {pagination.total_entries === 1 ? 'entry' : 'entries'}
                </>
              ) : (
                displayedLog.length > 0 && (
                  <>Total {displayedLog.length} {displayedLog.length === 1 ? 'entry' : 'entries'}.</>
                )
              )}
            </div>
            
            {pagination && pagination.total_pages > 1 && (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={!pagination.has_prev}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                
                <span className="text-sm text-gray-500 dark:text-gray-400 px-2">
                  Page {pagination.page} of {pagination.total_pages}
                </span>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={!pagination.has_next}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}