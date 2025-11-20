import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Download, Search, Users, FolderPlus, Rocket, Upload, AlertCircle } from 'lucide-react';
import { folioApi } from '@/utils/apiClient';
import { mapBackendLogToFrontend, deduplicateActivityLogEntries, type FrontendActivityLogEntry, type BackendLogEntry } from '@/utils/activityLogHelpers';
import { toast } from 'sonner';

const toTitleCase = (text: string): string => {
  return text.replace(/\w\S*/g, (txt) => 
    txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
  );
};

interface ActivityLogTableProps {
  projectId: string;
}

export const ActivityLogTable: React.FC<ActivityLogTableProps> = ({ projectId }) => {
  const [logEntries, setLogEntries] = useState<FrontendActivityLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchActivityLog = async () => {
      if (!projectId || projectId === 'undefined' || projectId === 'null') {
        console.warn('Invalid project ID for activity log:', projectId);
        setError('Invalid project ID');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        
        const response = await folioApi.getActivityLog(projectId);
        
        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Failed to fetch activity log: ${response.status} - ${errorText}`);
        }
        
        const data = await response.json();
        
        if (!Array.isArray(data)) {
          setLogEntries([]);
          return;
        }
        
        if (data.length === 0) {
          setLogEntries([]);
          return;
        }
        
        const mappedEntries: FrontendActivityLogEntry[] = [];
        const mappingErrors: string[] = [];
        
        data.forEach((entry: BackendLogEntry, index: number) => {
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
        
        const deduplicatedEntries = deduplicateActivityLogEntries(mappedEntries);
        
        deduplicatedEntries.sort((a, b) => 
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
        
        setLogEntries(deduplicatedEntries);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        setError(errorMessage);
        toast.error('Failed to load activity log', {
          description: errorMessage
        });
        setLogEntries([]);
      } finally {
        setLoading(false);
      }
    };

    fetchActivityLog();
  }, [projectId]);

  useEffect(() => {
    if (!projectId || projectId === 'undefined' || projectId === 'null') return;

    const interval = setInterval(() => {
      const fetchActivityLog = async () => {
        try {
          const response = await folioApi.getActivityLog(projectId);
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
          
          const deduplicatedEntries = deduplicateActivityLogEntries(mappedEntries);
          
          deduplicatedEntries.sort((a, b) => 
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
          );
          
          setLogEntries(deduplicatedEntries);
        } catch (error) {
        }
      };
      
      fetchActivityLog();
    }, 15000);

    return () => clearInterval(interval);
  }, [projectId]);

  const actionIcons: Record<FrontendActivityLogEntry['actionType'], React.FC<React.SVGProps<SVGSVGElement>>> = {
    'user': Users,
    'project': FolderPlus,
    'submission': Rocket,
    'file': Upload,
    'organization': Users,
  };

  const filteredEntries = React.useMemo(() => {
    if (!searchTerm.trim()) return logEntries;
    const lowercasedFilter = searchTerm.toLowerCase();
    return logEntries.filter(entry =>
      entry.userName.toLowerCase().includes(lowercasedFilter) ||
      entry.userEmail.toLowerCase().includes(lowercasedFilter) ||
      entry.action.toLowerCase().includes(lowercasedFilter) ||
      entry.description.toLowerCase().includes(lowercasedFilter)
    );
  }, [logEntries, searchTerm]);

  const handleDownloadLog = () => {
    if (filteredEntries.length === 0) return;
    
    const headers = ['Date', 'User', 'Email', 'Action', 'Submission ID', 'Description'];
    const csvContent = [
      headers.join(','),
      ...filteredEntries.map(entry => {
        const sanitize = (val: string) => {
          if (!val) return '';
          const str = String(val).replace(/\n/g, '; ');
          if (str.includes(',')) {
            return `"${str.replace(/"/g, '""')}"`;
          }
          return str;
        };
        return [
          sanitize(new Date(entry.timestamp).toLocaleString()),
          sanitize(entry.userName),
          sanitize(entry.userEmail),
          sanitize(entry.action),
          sanitize(entry.submissionId || ''),
          sanitize(entry.description),
        ].join(',');
      })
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `activity_log_${projectId}_${Date.now()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    if (document.body.contains(link)) {
      document.body.removeChild(link);
    }
  };

  if (loading) {
    return (
      <section id="activity" className="scroll-mt-24">
        <div className="border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-slate-900">
          <div className="flex items-start justify-between p-6">
            <div className="flex flex-col space-y-1.5">
              <h3 className="text-2xl font-semibold leading-none tracking-tight text-gray-900 dark:text-gray-100">Activity Log</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">View the data activity log for this project.</p>
            </div>
          </div>
          <div className="p-6">
            <div className="text-center text-gray-500 dark:text-gray-400">Loading activity log...</div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="activity" className="scroll-mt-24">
      <div className="border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-slate-900">
        <div className="flex items-start justify-between p-6">
          <div className="flex flex-col space-y-1.5">
            <h3 className="text-2xl font-semibold leading-none tracking-tight text-gray-900 dark:text-gray-100">Activity Log</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">View the data activity log for this project.</p>
          </div>
          
          <div className="flex items-center gap-3">
            <Button variant="outline" onClick={handleDownloadLog} disabled={filteredEntries.length === 0}>
              <Download className="mr-2 h-4 w-4" />
              Download Log
            </Button>
          </div>
        </div>

        {error && (
          <div className="px-6 pb-4">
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


        <div className="px-6 pb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 dark:text-gray-400" />
            <Input
              placeholder="Search log..."
              className="pl-9 w-64"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-800">
                <th className="h-12 px-6 text-left align-middle text-sm font-medium text-gray-500 dark:text-gray-400">
                  User
                </th>
                <th className="h-12 px-2 text-left align-middle text-sm font-medium text-gray-500 dark:text-gray-400">
                  Action
                </th>
                <th className="h-12 px-2 text-left align-middle text-sm font-medium text-gray-500 dark:text-gray-400">
                  Date
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {filteredEntries.length > 0 ? (
                filteredEntries.map((entry, index) => {
                  const Icon = actionIcons[entry.actionType] || Upload;
                  
                  return (
                    <tr key={`${entry.id}-${index}`} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                      <td className="px-6 py-4">
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {entry.userName}
                          </div>
                          {entry.userEmail && (
                            <div className="text-sm text-gray-500 dark:text-gray-400">
                              {entry.userEmail}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-2 py-4">
                        <div className="flex items-center space-x-2">
                          <Icon className="h-4 w-4 text-gray-400 dark:text-gray-500 flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="text-sm text-gray-900 dark:text-gray-100">
                              {toTitleCase(entry.action)}
                            </div>
                            {entry.submissionId && (entry.actionType === 'submission' || entry.actionType === 'file') && (
                              <div className="text-sm text-gray-500 dark:text-gray-400 break-words">
                                Submission ID: {entry.submissionId}
                              </div>
                            )}
                            {entry.description && entry.description !== `${entry.userName} ${entry.action}` && (
                              <div className="text-sm text-gray-500 dark:text-gray-400 break-words">
                                {entry.description}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-4 text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">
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
              ) : (
                <tr>
                  <td colSpan={3} className="px-6 py-12 text-center text-sm text-gray-500 dark:text-gray-400">
                    {searchTerm ? 'No matching activity found.' : 'No activity to display yet.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 dark:border-gray-800">
          <div className="text-sm text-gray-500 dark:text-gray-400">
            {filteredEntries.length === logEntries.length ? (
              <>Total {filteredEntries.length} {filteredEntries.length === 1 ? 'entry' : 'entries'}.</>
            ) : (
              <>Showing {filteredEntries.length} of {logEntries.length} {logEntries.length === 1 ? 'entry' : 'entries'}.</>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
