import React, { useEffect, useState } from 'react';
import { usePermissions } from '@/hooks/usePermissions';
import { InlineLoading } from '@/components/custom/empty/InlineLoading';
import { AccessDeniedNotice } from '@/components/custom/AccessDeniedNotice';
import { folioApi } from '@/utils/apiClient';
import { mapBackendLogToFrontend, type FrontendActivityLogEntry } from '@/utils/activityLogHelpers';
import { toast } from 'sonner';
import { Users, FolderPlus, Rocket, Upload, AlertCircle } from 'lucide-react';

interface OrganisationActivityLogSectionProps {
  organisationId: string;
}

export function OrganisationActivityLogSection({ 
  organisationId
}: OrganisationActivityLogSectionProps) {
  const permissions = usePermissions();
  const [activityLog, setActivityLog] = useState<FrontendActivityLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
        
        const response = await folioApi.getActivityLog(organisationId);
        
        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Failed to fetch activity log: ${response.status} - ${errorText}`);
        }
        
        const data = await response.json();
        
        if (!Array.isArray(data)) {
          setError('Invalid response format from server');
          setActivityLog([]);
          return;
        }
        
        const mappedEntries: FrontendActivityLogEntry[] = [];
        const mappingErrors: string[] = [];
        
        data.forEach((entry: any, index: number) => {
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
            description: `${mappingErrors.length} of ${data.length} entries had errors`
          });
        }
        
        mappedEntries.sort((a, b) => 
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
        
        setActivityLog(mappedEntries);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        setError(errorMessage);
        toast.error('Failed to load activity log', {
          description: errorMessage
        });
        setActivityLog([]);
      } finally {
        setLoading(false);
      }
    };

    fetchActivityLog();
  }, [organisationId]);

  useEffect(() => {
    if (!organisationId || organisationId === 'undefined' || organisationId === 'null') return;

    const interval = setInterval(() => {
      const fetchActivityLog = async () => {
        try {
          const response = await folioApi.getActivityLog(organisationId);
          if (!response.ok) return;
          
          const data = await response.json();
          if (!Array.isArray(data) || data.length === 0) return;
          
          const mappedEntries: FrontendActivityLogEntry[] = [];
          data.forEach((entry: any) => {
            try {
              const mapped = mapBackendLogToFrontend(entry);
              if (mapped) {
                mappedEntries.push(mapped);
              }
            } catch (err) {
            }
          });
          
          mappedEntries.sort((a, b) => 
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
          );
          
          setActivityLog(mappedEntries);
        } catch (error) {
        }
      };
      
      fetchActivityLog();
    }, 15000);

    return () => clearInterval(interval);
  }, [organisationId]);
  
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
        <div className="flex flex-col space-y-1.5 p-6 border-b border-gray-200 dark:border-gray-800">
          <h3 className="text-2xl font-semibold leading-none tracking-tight">Organisation Activity Log</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">Tracks key events like project and member changes in the organisation.</p>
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
                {activityLog.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="p-8 text-center text-sm text-gray-500 dark:text-gray-400">
                      No activity to display.
                    </td>
                  </tr>
                ) : (
                  activityLog.map((entry) => {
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
          {activityLog.length > 0 && (
            <div className="mt-4 text-sm text-gray-500 dark:text-gray-400">
              Total {activityLog.length} {activityLog.length === 1 ? 'entry' : 'entries'}.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}