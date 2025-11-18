export type BackendLogEntry = {
  id: string;
  log_type: string;
  resource_id: string;
  created_at: string;
  log_entry: string;
  actor_name?: string;
  actor_email?: string;
  actor_id?: string;
  user_id?: string;
  user_name?: string;
  user_email?: string;
}

export type FrontendActivityLogEntry = {
  id: string;
  timestamp: string;
  action: string;
  actionType: 'user' | 'project' | 'submission' | 'file' | 'organization';
  userName: string;
  userEmail: string;
  description: string;
}

function parseLogEntry(logEntry: string): Record<string, any> {
  if (!logEntry) return {};
  
  try {
    const parsed = JSON.parse(logEntry);
    
    if (typeof parsed === 'string') {
      try {
        const doubleParsed = JSON.parse(parsed);
        if (typeof doubleParsed === 'object') {
          return doubleParsed;
        }
        return { message: doubleParsed };
      } catch {
        return { message: parsed };
      }
    }
    
    return parsed;
  } catch {
    return { message: logEntry };
  }
}

export function mapBackendLogToFrontend(backendLog: BackendLogEntry): FrontendActivityLogEntry {
  const actionMap: Record<string, { action: string; actionType: FrontendActivityLogEntry['actionType'] }> = {
    // Project events
    'project_created': { action: 'created project', actionType: 'project' },
    'project_deleted': { action: 'deleted project', actionType: 'project' },
    
    // User events (project-level)
    'user_added': { action: 'added user', actionType: 'user' },
    'user_invited': { action: 'invited user', actionType: 'user' },
    'user_accepted': { action: 'accepted invitation', actionType: 'user' },
    'user_removed': { action: 'removed user', actionType: 'user' },
    'user_role_updated': { action: 'updated user role', actionType: 'user' },
    'project_user_deleted': { action: 'removed user', actionType: 'user' },
    
    // User events (organization-level)
    'org_user_added': { action: 'added user to organization', actionType: 'organization' },
    'org_user_invited': { action: 'invited user to organization', actionType: 'organization' },
    'org_user_accepted': { action: 'accepted organization invitation', actionType: 'organization' },
    'org_user_removed': { action: 'removed user from organization', actionType: 'organization' },
    'org_user_deleted': { action: 'deleted user', actionType: 'organization' },
    'user_deleted': { action: 'deleted user', actionType: 'user' },
    
    // Submission events
    'submission_created': { action: 'created submission', actionType: 'submission' },
    'submission_validated': { action: 'validated submission', actionType: 'submission' },
    'submission_published': { action: 'published submission', actionType: 'submission' },
    'submission_unpublished': { action: 'unpublished submission', actionType: 'submission' },
    'submission_deleted': { action: 'deleted submission', actionType: 'submission' },
    'submission_finalised': { action: 'finalized submission', actionType: 'submission' },
    'submission_finalized': { action: 'finalized submission', actionType: 'submission' },
    
    // File events
    'file_uploaded': { action: 'uploaded files', actionType: 'file' },
    'data_uploaded': { action: 'uploaded data', actionType: 'file' },
    'data_downloaded': { action: 'downloaded data', actionType: 'file' },
    'data_download': { action: 'downloaded data', actionType: 'file' },
  };

  const mapped = actionMap[backendLog.log_type] || { 
    action: backendLog.log_type.replace(/_/g, ' '), 
    actionType: 'project' as const 
  };

  const logData = parseLogEntry(backendLog.log_entry);

  let actorName = 'Unknown User';
  let actorEmail = '';
  
  if (backendLog.actor_name) {
    actorName = backendLog.actor_name;
    actorEmail = backendLog.actor_email || '';
  } else if (backendLog.user_name) {
    actorName = backendLog.user_name;
    actorEmail = backendLog.user_email || '';
  } else if (logData.action_name) {
    actorName = logData.action_name;
    actorEmail = logData.action_email || '';
  } else if (logData.actor_name) {
    actorName = logData.actor_name;
    actorEmail = logData.actor_email || '';
  } else if (logData.user_name && !isInvitationOrProjectEvent(backendLog.log_type)) {
    actorName = logData.user_name;
    actorEmail = logData.user_email || '';
  } else {
    const isInvitationEvent = backendLog.log_type.includes('invited') || 
                             backendLog.log_type.includes('invite');
    
    const isProjectEvent = backendLog.log_type === 'project_created' || 
                          backendLog.log_type === 'project_deleted';
    
    if (isInvitationEvent) {
      actorName = 'Team Member';
      actorEmail = '';
    } else if (isProjectEvent) {
      actorName = 'Unknown User';
      actorEmail = '';
    } else if (logData.email && !logData.target_email) {
      actorEmail = logData.email;
      actorName = logData.email.split('@')[0];
    } else if (logData.name && !logData.project_name) {
      actorName = logData.name;
    } else if (logData.message && !logData.project_name) {
      actorName = logData.message;
    }
  }

  let description = buildDescription(backendLog.log_type, logData, actorName, mapped.action);

  return {
    id: backendLog.id,
    timestamp: backendLog.created_at,
    action: mapped.action,
    actionType: mapped.actionType,
    userName: actorName,
    userEmail: actorEmail,
    description: description,
  };
}

function isInvitationOrProjectEvent(logType: string): boolean {
  return logType.includes('invited') || 
         logType.includes('invite') ||
         logType === 'project_created' ||
         logType === 'project_deleted';
}

function buildDescription(
  logType: string, 
  logData: Record<string, any>, 
  actorName: string, 
  defaultAction: string
): string {
  switch (logType) {
    case 'project_created':
      let projectName = logData.project_name || logData.name || logData.message;
      
      if (projectName) {
        projectName = projectName.replace(/^["']|["']$/g, '');
        return `Project: "${projectName}"`;
      }
      return 'Created a project';

    case 'project_deleted':
      let deletedProjectName = logData.project_name || logData.name || logData.message;
      
      if (deletedProjectName) {
        deletedProjectName = deletedProjectName.replace(/^["']|["']$/g, '');
        return `Project: "${deletedProjectName}"`;
      }
      return 'Deleted a project';

    case 'data_uploaded':
    case 'file_uploaded':
      const parts: string[] = [];
      
      if (logData.submission_id || logData.submissionId) {
        parts.push(`Submission ID: ${logData.submission_id || logData.submissionId}`);
      }
      
      if (logData.files && Array.isArray(logData.files)) {
        parts.push(`Files: ${logData.files.join(', ')}`);
      } else if (logData.file_names) {
        parts.push(`Files: ${logData.file_names}`);
      } else if (logData.file_count) {
        parts.push(`${logData.file_count} file(s)`);
      }
      
      return parts.length > 0 
        ? `Uploaded data: ${parts.join(', ')}` 
        : `${actorName} uploaded files`;

    case 'submission_published':
      const publishParts: string[] = [];
      
      if (logData.submission_id || logData.submissionId) {
        publishParts.push(`Submission ID: ${logData.submission_id || logData.submissionId}`);
      }
      
      if (logData.submission_name || logData.name) {
        publishParts.push(`"${logData.submission_name || logData.name}"`);
      }
      
      if (logData.sample_count || logData.sampleCount || logData.count) {
        const count = logData.sample_count || logData.sampleCount || logData.count;
        publishParts.push(`${count} sample(s) published`);
      }
      
      return publishParts.length > 0 
        ? `Published submission: ${publishParts.join(', ')}` 
        : `${actorName} published a submission`;

    case 'submission_unpublished':
      if (logData.submission_name || logData.name) {
        return `Unpublished submission "${logData.submission_name || logData.name}"`;
      }
      return `${actorName} unpublished a submission`;

    case 'submission_finalised':
    case 'submission_finalized':
      const finalisedParts: string[] = [];
      
      if (logData.submission_name || logData.name) {
        finalisedParts.push(`"${logData.submission_name || logData.name}"`);
      }
      
      if (logData.sample_count || logData.sampleCount || logData.count) {
        const count = logData.sample_count || logData.sampleCount || logData.count;
        finalisedParts.push(`${count} sample(s)`);
      }
      
      return finalisedParts.length > 0 
        ? `Finalized submission: ${finalisedParts.join(', ')}` 
        : `${actorName} finalized a submission`;

    case 'data_downloaded':
    case 'data_download':
      const downloadParts: string[] = [];
      
      if (logData.download_id || logData.downloadId) {
        downloadParts.push(`Download ID: ${logData.download_id || logData.downloadId}`);
      }
      
      if (logData.sample_count || logData.sampleCount) {
        const count = logData.sample_count || logData.sampleCount;
        downloadParts.push(`${count} sample(s)`);
      }
      
      return downloadParts.length > 0 
        ? `Downloaded data: ${downloadParts.join(', ')}` 
        : `${actorName} downloaded data`;

    case 'user_added':
    case 'user_invited':
    case 'org_user_added':
    case 'org_user_invited':
      const targetUser = logData.target_email || logData.email || logData.user_email || 'a user';
      const role = logData.role || logData.target_role || '';
      
      const isInvited = logType.includes('invited') || logType.includes('invite');
      const actionVerb = isInvited ? 'Invited' : 'Added';
      
      if (role) {
        return `${actionVerb} ${targetUser} as ${role}`;
      }
      return `${actionVerb} ${targetUser}`;

    case 'user_removed':
    case 'org_user_removed':
      const removedUser = logData.target_email || logData.email || logData.user_email || 'a user';
      return `Removed ${removedUser}`;

    case 'user_deleted':
    case 'org_user_deleted':
    case 'project_user_deleted':
      const deletedUser = logData.target_email || logData.email || logData.user_email || 'a user';
      return `Deleted ${deletedUser}`;

    case 'user_accepted':
    case 'org_user_accepted':
      if (logData.email || logData.user_email) {
        return `${logData.email || logData.user_email} accepted invitation`;
      }
      return `${actorName} accepted invitation`;

    case 'user_role_updated':
      const updatedUser = logData.target_email || logData.email || logData.user_email;
      const newRole = logData.new_role || logData.role;
      const oldRole = logData.old_role;
      
      if (updatedUser && newRole && oldRole) {
        return `Changed ${updatedUser} from ${oldRole} to ${newRole}`;
      } else if (updatedUser && newRole) {
        return `Changed ${updatedUser} to ${newRole}`;
      }
      return `${actorName} updated user role`;

    default:
      if (Object.keys(logData).length > 0 && !logData.message) {
        const contextStr = JSON.stringify(logData);
        return `${actorName} ${defaultAction}: ${contextStr}`;
      }
      return `${actorName} ${defaultAction}`;
  }
}