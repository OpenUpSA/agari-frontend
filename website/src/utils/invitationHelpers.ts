type ActivityLogEntry = {
  log_type: string;
  log_entry: string;
  created_at: string;
  resource_id: string;
}

export type PendingInvite = {
  email: string;
  role: string;
  invitedAt: string;
  invitedBy?: string;
}

export function getPendingProjectInvitesFromActivityLog(
  activityLog: ActivityLogEntry[]
): PendingInvite[] {
  const invitedUsers = new Map<string, PendingInvite>();
  const acceptedEmails = new Set<string>();

  activityLog.forEach(entry => {
    if (entry.log_type === 'user_accepted' || entry.log_type === 'user_added') {
      try {
        const logData = JSON.parse(entry.log_entry);
        const email = logData.email || logData.user_email || logData.target_email;
        if (email) {
          acceptedEmails.add(email.toLowerCase());
        }
      } catch (error) {
        console.warn('Failed to parse log entry:', entry);
      }
    }
  });

  activityLog.forEach(entry => {
    if (entry.log_type === 'user_invited') {
      try {
        const logData = JSON.parse(entry.log_entry);
        const email = logData.email || logData.target_email || logData.user_email;
        const role = logData.role || 'Unknown';
        const invitedBy = logData.action_name || logData.actor_name;

        if (email && !acceptedEmails.has(email.toLowerCase())) {
          const existingInvite = invitedUsers.get(email.toLowerCase());
          if (!existingInvite || new Date(entry.created_at) > new Date(existingInvite.invitedAt)) {
            invitedUsers.set(email.toLowerCase(), {
              email,
              role,
              invitedAt: entry.created_at,
              invitedBy
            });
          }
        }
      } catch (error) {
        console.warn('Failed to parse log entry:', entry);
      }
    }
  });

  return Array.from(invitedUsers.values());
}

export function getPendingOrgInvitesFromActivityLog(
  activityLog: ActivityLogEntry[]
): PendingInvite[] {
  const invitedUsers = new Map<string, PendingInvite>();
  const acceptedEmails = new Set<string>();

  activityLog.forEach(entry => {
    if (entry.log_type === 'org_user_accepted' || entry.log_type === 'org_user_added') {
      try {
        const logData = JSON.parse(entry.log_entry);
        const email = logData.email || logData.user_email || logData.target_email;
        if (email) {
          acceptedEmails.add(email.toLowerCase());
        }
      } catch (error) {
        console.warn('Failed to parse log entry:', error);
      }
    }
  });

  activityLog.forEach(entry => {
    if (entry.log_type === 'org_user_invited') {
      try {
        const logData = JSON.parse(entry.log_entry);
        const email = logData.email || logData.target_email || logData.user_email;
        const role = logData.role || 'Unknown';
        const invitedBy = logData.action_name || logData.actor_name;

        if (email && !acceptedEmails.has(email.toLowerCase())) {
          const existingInvite = invitedUsers.get(email.toLowerCase());
          if (!existingInvite || new Date(entry.created_at) > new Date(existingInvite.invitedAt)) {
            invitedUsers.set(email.toLowerCase(), {
              email,
              role,
              invitedAt: entry.created_at,
              invitedBy
            });
          }
        }
      } catch (error) {
        console.warn('Failed to parse log entry:', error);
      }
    }
  });

  return Array.from(invitedUsers.values());
}

export function getProjectInviteCount(activityLog: ActivityLogEntry[]): number {
  return getPendingProjectInvitesFromActivityLog(activityLog).length;
}

export function getOrgInviteCount(activityLog: ActivityLogEntry[]): number {
  return getPendingOrgInvitesFromActivityLog(activityLog).length;
}
