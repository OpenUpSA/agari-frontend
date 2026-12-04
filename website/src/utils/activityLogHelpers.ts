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
  submissionId?: string;
}

export type ActivityLogPagination = {
  page: number;
  limit: number;
  total_entries: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
}

export type PaginatedActivityLogResponse = {
  logs: BackendLogEntry[];
  pagination: ActivityLogPagination;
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

export function deduplicateActivityLogEntries(entries: FrontendActivityLogEntry[]): FrontendActivityLogEntry[] {
  const seen = new Map<string, FrontendActivityLogEntry>();
  const uploadGroups = new Map<string, FrontendActivityLogEntry[]>();
  
  entries.forEach(entry => {
    if (entry.action === 'Uploaded') {
      const uploadKey = `${entry.timestamp}-${entry.userName}-${entry.action}`;
      if (!uploadGroups.has(uploadKey)) {
        uploadGroups.set(uploadKey, []);
      }
      uploadGroups.get(uploadKey)!.push(entry);
    } else {
      const key = `${entry.timestamp}-${entry.userName}-${entry.action}-${entry.description}`;
      if (!seen.has(key)) {
        seen.set(key, entry);
      }
    }
  });
  
  uploadGroups.forEach((group, key) => {
    if (group.length > 0) {
      const combinedEntry = { ...group[0] };
      const filenames = group
        .map(entry => entry.description)
        .filter(desc => desc && desc.trim() !== '')
        .join(', ');
      
      combinedEntry.description = filenames;
      seen.set(key, combinedEntry);
    }
  });
  
  return Array.from(seen.values());
}

export function mapBackendLogToFrontend(backendLog: BackendLogEntry): FrontendActivityLogEntry | null {
  if (backendLog.log_type === 'data_uploaded') {
    return null;
  }
  
  const actionMap: Record<string, { action: string; actionType: FrontendActivityLogEntry['actionType'] }> = {
    // Project events
    'project_created': { action: 'Created project', actionType: 'project' },
    'project_deleted': { action: 'Deleted project', actionType: 'project' },
    'project_privacy': { action: 'Changed project privacy', actionType: 'project' },
    
    // User events (project-level)
    'user_added': { action: 'added user', actionType: 'user' },
    'user_invited': { action: 'invited user', actionType: 'user' },
    'user_accepted': { action: 'accepted invitation', actionType: 'user' },
    'project_user_deleted': { action: 'removed user', actionType: 'user' },
    
    // User events (organization-level)
    'org_user_added': { action: 'Added user to organization', actionType: 'organization' },
    'org_user_invited': { action: 'Invited user to organization', actionType: 'organization' },
    'org_user_accepted': { action: 'Accepted organization invitation', actionType: 'organization' },
    'org_user_removed': { action: 'Removed user from organization', actionType: 'organization' },
    
    // Submission events
    'submission_created': { action: 'Created this submission', actionType: 'submission' },
    'submission_published': { action: 'Published submission', actionType: 'submission' },
    'submission_unpublished': { action: 'Unpublished submission', actionType: 'submission' },
    'submission_finalised': { action: 'Finalized submission', actionType: 'submission' },
    'submission_deleted': { action: 'Deleted submission', actionType: 'submission' },
    'project_overwrite': { action: 'Overwrote submission', actionType: 'submission' },
    
    // File events
    'file_uploaded': { action: 'Uploaded', actionType: 'file' },
    'data_download': { action: 'Downloaded data', actionType: 'file' },
  };

  let mapped = actionMap[backendLog.log_type] || { 
    action: backendLog.log_type.replace(/_/g, ' '), 
    actionType: 'project' as const 
  };

  const logData = parseLogEntry(backendLog.log_entry);


  if (backendLog.log_type === 'project_user_deleted') {
    let action = 'Removed User';
    
    if (logData.action_type === 'delete' || logData.delete_type === 'permanent' || logData.is_delete === true) {
      action = 'Deleted User';
    } else if (logData.action_type === 'disable' || logData.disable_user === true || logData.is_disabled === true) {
      action = 'Disabled User';
    }
    
    mapped = {
      action: action,
      actionType: 'user' as const
    };
  }

  let actorName = 'Unknown User';
  let actorEmail = '';
  
  if (backendLog.actor_name) {
    actorName = backendLog.actor_name;
    actorEmail = backendLog.actor_email || '';
  } 
  else if (backendLog.user_name) {
    actorName = backendLog.user_name;
    actorEmail = backendLog.user_email || '';
  }
  else if (logData.action_name) {
    actorName = logData.action_name;
    actorEmail = logData.action_email || '';
  } else if (logData.actor_name) {
    actorName = logData.actor_name;
    actorEmail = logData.actor_email || '';
  }
  
  if (actorName === 'Unknown User' && !actorEmail) {
    const availableEmail = backendLog.actor_email || backendLog.user_email || logData.action_email || logData.actor_email || logData.email || logData.user_email;
    if (availableEmail) {
      actorName = availableEmail;
      actorEmail = availableEmail;
    }
  }

  let description = buildDescription(backendLog.log_type, logData, actorName, mapped.action);
  
  let submissionId: string | undefined;
  if (mapped.actionType === 'submission' || mapped.actionType === 'file') {
    submissionId = logData.submission_id || logData.submissionId || logData.id || backendLog.resource_id;
  }

  return {
    id: backendLog.id,
    timestamp: backendLog.created_at,
    action: mapped.action,
    actionType: mapped.actionType,
    userName: actorName,
    userEmail: actorEmail,
    description: description,
    submissionId: submissionId,
  };
}

function formatRoleForDisplay(role: string): string {
  const roleMap: Record<string, string> = {
    'org-admin': 'Organisation Admin',
    'org-contributor': 'Organisation Contributor',
    'org-viewer': 'Organisation Viewer',
    'org-owner': 'Organisation Owner',
    
    'project-admin': 'Admin',
    'project-contributor': 'Contributor', 
    'project-viewer': 'Viewer',
    'admin': 'Admin',
    'contributor': 'Contributor',
    'viewer': 'Viewer',
  };
  
  return roleMap[role] || role;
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
        return projectName;
      }
      return '';

    case 'project_deleted':
      let deletedProjectName = logData.project_name || logData.name || logData.message;
      
      if (deletedProjectName) {
        deletedProjectName = deletedProjectName.replace(/^["']|["']$/g, '');
        return `Project: "${deletedProjectName}"`;
      }
      return 'Deleted a project';

    case 'project_privacy':
      const privacyProjectName = logData.project_name || logData.name;
      const newPrivacy = logData.new_privacy || logData.privacy;
      
      const privacyParts: string[] = [];
      
      if (privacyProjectName) {
        privacyParts.push(`"${privacyProjectName}"`);
      }
      
      if (newPrivacy) {
        const capitalizedPrivacy = newPrivacy.charAt(0).toUpperCase() + newPrivacy.slice(1);
        privacyParts.push(`privacy to ${capitalizedPrivacy}`);
      }
      
      if (privacyParts.length === 2) {
        return `Changed ${privacyParts[0]} ${privacyParts[1]}`;
      } else if (privacyParts.length === 1 && newPrivacy) {
        return `Changed project privacy to ${newPrivacy.charAt(0).toUpperCase() + newPrivacy.slice(1)}`;
      } else if (privacyProjectName) {
        return `Changed "${privacyProjectName}" privacy settings`;
      }
      
      return 'Changed project privacy settings';

    case 'file_uploaded':
      if (logData.files && typeof logData.files === 'object' && !Array.isArray(logData.files) && logData.files.filename) {
        return logData.files.filename;
      }
      else if (logData.files && Array.isArray(logData.files) && logData.files.length > 0) {
        return logData.files.map((file: any) => file.filename || file).join(', ');
      } 
      else if (logData.filenames && Array.isArray(logData.filenames) && logData.filenames.length > 0) {
        return logData.filenames.join(', ');
      } 
      else if (logData.file_names) {
        return logData.file_names;
      } else if (logData.filename) {
        return logData.filename;
      } else if (logData.file_count) {
        return `${logData.file_count} file(s)`;
      }
      return '';

    case 'submission_created':
      const parts: string[] = [];
      
      if (logData.record_count || logData.recordCount || logData.total_records) {
        const recordCount = logData.record_count || logData.recordCount || logData.total_records;
        parts.push(`with ${recordCount} record${recordCount !== 1 ? 's' : ''}`);
      }
      
      if (logData.sequence_count !== undefined || logData.sequenceCount !== undefined || logData.with_sequence !== undefined) {
        const sequenceCount = logData.sequence_count ?? logData.sequenceCount ?? logData.with_sequence ?? 0;
        parts.push(`${sequenceCount} of which have genomic sequence data`);
      }
      
      return parts.length > 0 ? parts.join(', ') : '';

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

    case 'submission_deleted':
      if (logData.submission_name || logData.name) {
        return `Deleted submission "${logData.submission_name || logData.name}"`;
      }
      return `${actorName} deleted a submission`;

    case 'org_user_removed': {
      const removedUser = logData.target_email || logData.email || logData.user_email || 'a user';
      return logData.role
        ? `Removed ${removedUser} (${formatRoleForDisplay(logData.role)})`
        : `Removed ${removedUser}`;
    }

    case 'submission_finalised':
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

    case 'project_overwrite':
      return '';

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
        const displayRole = formatRoleForDisplay(role);
        return `${actionVerb} ${targetUser} as ${displayRole}`;
      }
      return `${actionVerb} ${targetUser}`;

    case 'project_user_deleted':
      const affectedUser = logData.target_email || logData.email || logData.user_email || 'a user';
      let userActionVerb = 'Removed';
      
      if (logData.action_type === 'delete' || logData.delete_type === 'permanent' || logData.is_delete === true) {
        userActionVerb = 'Deleted';
      } else if (logData.action_type === 'disable' || logData.disable_user === true || logData.is_disabled === true) {
        userActionVerb = 'Disabled';
      }
      
      return `${userActionVerb} ${affectedUser}`;

    case 'user_accepted':
    case 'org_user_accepted':
      if (logData.email || logData.user_email) {
        return `${logData.email || logData.user_email} accepted invitation`;
      }
      return `${actorName} accepted invitation`;

    default:
      if (Object.keys(logData).length > 0 && !logData.message) {
        const contextStr = JSON.stringify(logData);
        return `${actorName} ${defaultAction}: ${contextStr}`;
      }
      return `${actorName} ${defaultAction}`;
  }
}
