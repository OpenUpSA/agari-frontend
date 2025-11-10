import React from 'react';
import { usePermissions } from '@/hooks/usePermissions';
import { InlineLoading } from '@/components/custom/empty/InlineLoading';
import { AccessDeniedNotice } from '@/components/custom/AccessDeniedNotice';

export type ActivityLogEntry = {
  id: string;
  user: string;
  action: string;
  date: string;
};

interface OrganisationActivityLogSectionProps {
  activityLog?: ActivityLogEntry[];
  organisationId?: string;
}

export function OrganisationActivityLogSection({ 
  activityLog = [],
  organisationId
}: OrganisationActivityLogSectionProps) {
  const permissions = usePermissions();
  
  if (!organisationId) {
    return null;
  }
  
  if (!permissions.ready) {
    return (
      <section id="activity" className="scroll-mt-24">
        <div className="border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-gray-900">
          <div className="flex flex-col space-y-1.5 p-6 border-b border-gray-200 dark:border-gray-800">
            <h3 className="text-2xl font-semibold leading-none tracking-tight">Organisation Activity Log</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">Tracks key events like project and member changes in the organisation.</p>
          </div>
          <div className="p-6">
            <InlineLoading />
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
                    <td colSpan={3} className="p-8 text-center text-gray-500 dark:text-gray-400">
                      No activity to display.
                    </td>
                  </tr>
                ) : (
                  activityLog.map((entry) => (
                    <tr key={entry.id} className="border-b border-gray-100 dark:border-gray-800 last:border-0">
                      <td className="p-4 font-medium text-gray-900 dark:text-gray-50">{entry.user}</td>
                      <td className="p-4 text-gray-700 dark:text-gray-300">{entry.action}</td>
                      <td className="p-4 text-gray-500 dark:text-gray-400">{entry.date}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}