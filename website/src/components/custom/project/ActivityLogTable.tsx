import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LogIn, Upload, Download, Rocket, Search } from 'lucide-react';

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
  isolateCount?: number;
}

interface ActivityLogTableProps {
  logEntries: ActivityLogEntry[];
  searchTerm: string;
  onSearchChange: (term: string) => void;
  onDownloadLog: () => void;
}

export const ActivityLogTable: React.FC<ActivityLogTableProps> = ({ 
  logEntries, 
  searchTerm, 
  onSearchChange, 
  onDownloadLog 
}) => {
  const actionIcons: Record<ActivityLogEntry['action'], React.FC<React.SVGProps<SVGSVGElement>>> = {
    'Signed In': LogIn,
    'Uploaded': Upload,
    'Published': Rocket,
    'Downloaded': Download,
  };

  const filteredEntries = React.useMemo(() => {
    if (!searchTerm.trim()) return logEntries;
    const lowercasedFilter = searchTerm.toLowerCase();
    return logEntries.filter(entry =>
      entry.userName.toLowerCase().includes(lowercasedFilter) ||
      entry.userEmail.toLowerCase().includes(lowercasedFilter) ||
      entry.action.toLowerCase().includes(lowercasedFilter)
    );
  }, [logEntries, searchTerm]);

  const formatActionText = (entry: ActivityLogEntry) => {
    switch (entry.action) {
      case 'Uploaded':
        return entry.uploadedFiles?.join(', ') || 'files';
      case 'Downloaded':
        return `${entry.isolateCount || 0} isolates`;
      case 'Published':
        return `${entry.isolateCount || 0} isolates`;
      default:
        return '';
    }
  };

  return (
    <section id="activity" className="scroll-mt-24">
      <div className="border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-slate-900">
        <div className="flex items-start justify-between p-6">
          <div>
            <h3 className="text-2xl font-semibold leading-none tracking-tight text-gray-900 dark:text-gray-100">Activity Log</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">View the data activity log for this project.</p>
          </div>
          
          <div className="flex items-center gap-3">
            <Button variant="outline" onClick={onDownloadLog}>
              <Download className="mr-2 h-4 w-4" />
              Download Log
            </Button>
          </div>
        </div>

        <div className="px-6 pb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 dark:text-gray-400" />
            <Input
              placeholder="Search log..."
              className="pl-9 w-64"
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-800">
                <th className="h-12 px-4 text-left align-middle text-sm font-medium text-gray-500 dark:text-gray-400 relative overflow-hidden">
                  User
                </th>
                <th className="h-12 px-4 text-left align-middle text-sm font-medium text-gray-500 dark:text-gray-400 relative overflow-hidden">
                  Action
                </th>
                <th className="h-12 px-4 text-left align-middle text-sm font-medium text-gray-500 dark:text-gray-400 relative overflow-hidden">
                  Date
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {filteredEntries.length > 0 ? (
                filteredEntries.map((entry, index) => {
                  const Icon = actionIcons[entry.action];
                  
                  return (
                    <tr key={`${entry.timestamp}-${index}-${entry.userName}`} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                      <td className="px-6 py-4">
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {entry.userName}
                          </div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">
                            {entry.userEmail}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-2">
                          <Icon className="h-4 w-4 text-gray-400 dark:text-gray-500" />
                          <div>
                            <div className="text-sm text-gray-900 dark:text-gray-100">
                              {entry.action}
                            </div>
                            {formatActionText(entry) && (
                              <div className="text-sm text-gray-500 dark:text-gray-400">
                                {formatActionText(entry)}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">
                        {new Date(entry.timestamp).toLocaleString('en-US', {
                          month: 'numeric',
                          day: 'numeric',
                          year: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                          second: '2-digit',
                          hour12: true
                        })}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={3} className="px-6 py-12 text-center text-sm text-gray-500 dark:text-gray-400">
                    No activity to display.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 dark:border-gray-800">
          <div className="text-sm text-gray-500 dark:text-gray-400">
            Total {filteredEntries.length} entries.
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-500 dark:text-gray-400">Page 1 of 1</span>
            <div className="flex space-x-2">
              <Button variant="ghost" size="sm" disabled className="text-gray-400">
                Previous
              </Button>
              <Button variant="ghost" size="sm" disabled className="text-gray-400">
                Next
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};