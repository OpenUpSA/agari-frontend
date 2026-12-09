import { useNavigate, useSearch } from '@tanstack/react-router'
import { Search, Plus, FolderOpen, ChevronDown } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/custom/EmptyState'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, useEffect, useRef, useMemo } from 'react'
import { ProjectDetailsPanel, type ProjectDetailsForm } from '@/components/custom/project/ProjectDetailsPanel'
import { ProjectCard } from '@/components/custom/project/ProjectCard'
import { projectService } from '@/services/projectService'
import { platformApi } from '@/utils/apiClient'
import { toast } from 'sonner'
import { useOnboardingStore } from '@/hooks/useOnboardingStore'
import { usePermissions } from '@/hooks/usePermissions'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Spinner } from '@/components/custom'

type Organization = {
  id: string
  name: string
  slug: string
  region: string
  contact: { name: string; email: string }
  description: string
}

type Project = {
  id: string
  name: string
  pathogen: string
  description: string
  organization: string
  privacy: 'Public' | 'Private' | 'Semi-private'
  hasViewerBadge?: boolean
  hasContributorBadge?: boolean
  hasAdminBadge?: boolean
  userRole?: 'Admin' | 'Contributor' | 'Viewer'
  status?: string
  owner?: string
  createdAt?: string
}

const fetchUserAndOrganization = async (): Promise<{
  userInfo: any;
  organization: Organization | null;
}> => {
  try {
    const response = await platformApi.getUserInfo();
    if (!response.ok) {
      return { userInfo: null, organization: null };
    }
    
    const userInfo = await response.json();
    
    if (!userInfo || typeof userInfo !== 'object') {
      return { userInfo: null, organization: null };
    }
    
    let organization: Organization | null = null;
    
    if (userInfo.organisation_id && Array.isArray(userInfo.organisation_id) && userInfo.organisation_id.length > 0) {
      const orgId = userInfo.organisation_id[0];
      
      try {
        const orgResponse = await platformApi.getOrganisation(orgId);
        if (orgResponse.ok) {
          const orgData = await orgResponse.json();
          organization = {
            id: orgData.id || orgId,
            name: orgData.abbreviation || orgData.name || orgId,
            slug: orgData.abbreviation?.toLowerCase() || orgId,
            region: orgData.country || orgData.city || 'Unknown',
            contact: { 
              name: userInfo.username || 'User', 
              email: userInfo.email || ''
            },
            description: orgData.description || orgData.about || orgData.name || `Organization: ${orgId}`
          };
        } else {
          organization = {
            id: orgId,
            name: orgId,
            slug: orgId,
            region: 'Unknown',
            contact: { 
              name: userInfo.username || 'User', 
              email: userInfo.email || ''
            },
            description: `Organization: ${orgId}`
          };
        }
      } catch (error) {
        organization = {
          id: orgId,
          name: orgId,
          slug: orgId,
          region: 'Unknown',
          contact: { 
            name: userInfo.username || 'User', 
            email: userInfo.email || ''
          },
          description: `Organization: ${orgId}`
        };
      }
    }
    
    return { userInfo, organization };
  } catch (error) {
    return { userInfo: null, organization: null };
  }
}

const getUserRoleForProject = (
  projectId: string,
  userAttributes: Record<string, string[]> | undefined,
  userInfo: any,
  projectOwner: string,
  projectPrivacy: 'Public' | 'Private' | 'Semi-private',
  projectOrganization: string,
  userOrganization: string | undefined
): 'Admin' | 'Contributor' | 'Viewer' | undefined => {
  if (!userAttributes || !userInfo) {
    return projectPrivacy === 'Public' ? 'Viewer' : undefined;
  }
  
  if (userInfo.user_id && userInfo.user_id === projectOwner) {
    return 'Admin';
  }
  const isFromUserOrg = userOrganization && (
    projectOrganization === userOrganization ||
    (userInfo?.organisation_id && Array.isArray(userInfo.organisation_id) && 
     userInfo.organisation_id.includes(projectOrganization))
  );

  if (isFromUserOrg && userInfo.roles && Array.isArray(userInfo.roles)) {
    if (userInfo.roles.includes('agari-org-owner')) {
      return 'Admin';
    } else if (userInfo.roles.includes('agari-org-admin')) {
      return 'Admin';
    } else if (userInfo.roles.includes('agari-org-contributor')) {
      return 'Contributor';
    } else if (userInfo.roles.includes('agari-org-viewer')) {
      return 'Viewer';
    }
  }

  if (userAttributes['project-admin'] && Array.isArray(userAttributes['project-admin'])) {
    if (userAttributes['project-admin'].includes(projectId)) {
      return 'Admin';
    }
  }
  
  if (userAttributes['project-contributor'] && Array.isArray(userAttributes['project-contributor'])) {
    if (userAttributes['project-contributor'].includes(projectId)) {
      return 'Contributor';
    }
  }
  
  if (userAttributes['project-viewer'] && Array.isArray(userAttributes['project-viewer'])) {
    if (userAttributes['project-viewer'].includes(projectId)) {
      return 'Viewer';
    }
  }
  

  if (isFromUserOrg) {
    return 'Viewer';
  }
  
  if (projectPrivacy === 'Public') {
    return 'Viewer';
  }
  
  return undefined;
};

const fetchProjects = async (params: {
  page?: number;
  limit?: number;
  search?: string;
  organisation_id?: string;
  pathogen_id?: string;
  userInfo?: any;
  userOrganization?: string;
}): Promise<{
  projects: Project[];
  pagination: {
    page: number;
    limit: number;
    total_count: number;
    total_pages: number;
    has_next: boolean;
    has_prev: boolean;
  };
}> => {
  const { projects, pagination } = await projectService.listProjects(params);

  return {
    projects: projects.map((project: any) => {
      const projectOwner = project.user_id || project.owner || project.created_by || project.creator || 'Unknown';
      const projectPrivacy = mapPrivacy(project.privacy);
      const projectOrganization = project.organization || project.organisation_id || 'Unknown';
      const userRole = getUserRoleForProject(
        project.id, 
        params.userInfo?.attributes, 
        params.userInfo, 
        projectOwner, 
        projectPrivacy,
        projectOrganization,
        params.userOrganization
      );
      
      return {
        id: project.id,
        name: project.name,
        pathogen: project.pathogen || 'Unknown',
        description: project.description,
        organization: projectOrganization,
        privacy: projectPrivacy,
        status: project.status || 'active',
        owner: projectOwner,
        createdAt: project.created_at || project.createdAt,
        userRole: userRole,
        hasAdminBadge: userRole === 'Admin',
        hasContributorBadge: userRole === 'Contributor',
        hasViewerBadge: userRole === 'Viewer'
      };
    }),
    pagination
  };
};

const mapPrivacy = (privacy: string | undefined): 'Public' | 'Private' | 'Semi-private' => {
  if (!privacy) return 'Public';
  
  const normalized = privacy.toLowerCase();
  
  switch (normalized) {
    case 'private':
      return 'Private';
    case 'semi-private':
    case 'semiprivate':
      return 'Semi-private';
    case 'public':
    default:
      return 'Public';
  }
};

const getAssignedProjectIds = (
  userAttributes: Record<string, string[]> | undefined,
  userInfo: any,
  allProjects: Project[],
  userOrganization: string | undefined
): Set<string> => {
  const projectIds = new Set<string>();
  
  if (userAttributes) {
    const projectRoleKeys = ['project-admin', 'project-contributor', 'project-viewer'];
    
    projectRoleKeys.forEach(roleKey => {
      const projectList = userAttributes[roleKey];
      if (Array.isArray(projectList)) {
        projectList.forEach(projectId => projectIds.add(projectId));
      }
    });
  }
  
  if (userInfo?.roles && Array.isArray(userInfo.roles)) {
    const hasOrgRole = userInfo.roles.some((role: string) => 
      ['agari-org-owner', 'agari-org-admin', 'agari-org-contributor', 'agari-org-viewer'].includes(role)
    );
    
    if (hasOrgRole && userOrganization && allProjects && Array.isArray(allProjects)) {
      allProjects.forEach(project => {
        const isFromUserOrg = (
          project.organization === userOrganization ||
          (userInfo?.organisation_id && Array.isArray(userInfo.organisation_id) && 
           userInfo.organisation_id.includes(project.organization)) ||
          (userInfo?.organisation_id && Array.isArray(userInfo.organisation_id) && 
           userInfo.organisation_id.some((orgId: string) => 
             project.organization === orgId || 
             project.organization.includes(orgId) ||
             orgId.includes(project.organization)
           ))
        );
        
        if (isFromUserOrg) {
          projectIds.add(project.id);
        }
      });
    }
  }
  
  if (userInfo?.user_id && allProjects && Array.isArray(allProjects)) {
    allProjects.forEach(project => {
      if (project.owner === userInfo.user_id && !projectIds.has(project.id)) {
        projectIds.add(project.id);
      }
    });
  }
  
  return projectIds;
};

const PaginationControls: React.FC<{
  pageIndex: number;
  pageCount: number;
  setPagination: React.Dispatch<React.SetStateAction<{ pageIndex: number; pageSize: number }>>;
}> = ({ pageIndex, pageCount, setPagination }) => {
  if (pageCount <= 1) return null;
  
  return (
    <div className="flex items-center justify-end gap-4 mt-8">
      <span className="text-sm text-gray-700 dark:text-gray-300">
        Page {pageIndex + 1} of {pageCount}
      </span>
      
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setPagination(p => ({ ...p, pageIndex: p.pageIndex - 1 }))}
          disabled={pageIndex === 0}
        >
          Previous
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setPagination(p => ({ ...p, pageIndex: p.pageIndex + 1 }))}
          disabled={pageIndex >= pageCount - 1}
        >
          Next
        </Button>
      </div>
    </div>
  );
};

export function ProjectsIndexScreen() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const search = useSearch({ strict: false }) as any
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'assigned' | 'my-org' | 'all'>('assigned')
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('')
  const [selectedPathogen, setSelectedPathogen] = useState<string>('all')
  const [pinnedProjects, setPinnedProjects] = useState<Set<string>>(new Set())
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 9 })
  const [minLoadingComplete, setMinLoadingComplete] = useState(false)
  const hasSetInitialTab = useRef(false)
  const onboardingStore = useOnboardingStore()
  const permissions = usePermissions()

  useEffect(() => {
    if (search?.refreshProjects === 'true') {
      navigate({ 
        to: '/projects',
        search: {},
        replace: true
      })
      
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['user-and-organization'] })
        queryClient.invalidateQueries({ queryKey: ['projects', 'all'] })
      }, 1000)
    }
  }, [search, navigate, queryClient])

  const extractDisplayName = (email: string) => {
    const localPart = email.split('@')[0];
    return localPart
      .replace(/\./g, ' ')
      .replace(/\b\w/g, (l: string) => l.toUpperCase());
  };

  useEffect(() => {
    const minLoadingTimer = setTimeout(() => {
      setMinLoadingComplete(true);
    }, 1500);

    return () => clearTimeout(minLoadingTimer);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery)
    }, 300)

    return () => clearTimeout(timer)
  }, [searchQuery])

  useEffect(() => {
    setPagination(p => ({ ...p, pageIndex: 0 }))
  }, [activeTab, debouncedSearchQuery, selectedPathogen])

  const { data: userAndOrgData, isLoading: userOrgLoading, error: userOrgError } = useQuery({
    queryKey: ['user-and-organization'],
    queryFn: fetchUserAndOrganization,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: true,
    refetchOnMount: 'always',
    retry: (failureCount, error) => {

      const isFreshLogin = localStorage.getItem('agari_fresh_login') === 'true';
      if (isFreshLogin && failureCount < 5) return true;
      if (failureCount < 3) return true;
      return false;
    },
    retryDelay: (attemptIndex) => Math.min(1000 * Math.pow(2, attemptIndex), 5000),
  })

  const { data: projectsData, isLoading: projectsLoading, error: projectsError, refetch: refetchProjects, isFetching: projectsRefetching, isInitialLoading: projectsInitialLoading } = useQuery({
    queryKey: ['projects', 'all', userAndOrgData?.userInfo?.user_id],
    queryFn: () => fetchProjects({ 
      limit: 100, 
      userInfo: userAndOrgData?.userInfo,
      userOrganization: userAndOrgData?.organization?.name || userAndOrgData?.organization?.id
    }),
    staleTime: 3 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    refetchOnWindowFocus: true,
    refetchOnMount: 'always',
    enabled: !!userAndOrgData?.userInfo && !userOrgError,
    retry: (failureCount, error) => {
      const isFreshLogin = localStorage.getItem('agari_fresh_login') === 'true';
      
      if (error?.message?.includes('No authentication token available')) {
        if (isFreshLogin && failureCount < 6) return true;
        if (failureCount < 4) return true;
      }

      // Anything else (server unreachable, 5xx): two quick retries, then the
      // "Unable to Load Projects" card with its Try Again button.
      return failureCount < 2;
    },
    retryDelay: (attemptIndex) => Math.min(1000 * Math.pow(2, attemptIndex), 4000),
  })

  // Pins are kept per user in this browser, so they survive a refresh (UAT
  // PROJ-02 / F-05).
  const pinStorageKey = userAndOrgData?.userInfo?.user_id
    ? `agari_pinned_projects:${userAndOrgData.userInfo.user_id}`
    : null
  useEffect(() => {
    if (!pinStorageKey) return
    try {
      const stored = JSON.parse(localStorage.getItem(pinStorageKey) || '[]')
      if (Array.isArray(stored)) {
        setPinnedProjects(new Set(stored.filter((id): id is string => typeof id === 'string')))
      }
    } catch {
      // Unreadable value: start with no pins.
    }
  }, [pinStorageKey])

  const { data: pathogensData } = useQuery({
    queryKey: ['pathogens'],
    queryFn: () => platformApi.listPathogens(),
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  })

  const userInfo = userAndOrgData?.userInfo
const orgData = userAndOrgData?.organization

useEffect(() => {
  const isFreshLogin = localStorage.getItem('agari_fresh_login');
  const loginEmail = localStorage.getItem('agari_login_email');
  
  if (isFreshLogin === 'true' && loginEmail && userInfo) {
    const handleUserInfoLoaded = () => {
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['user-and-organization'] });
        queryClient.invalidateQueries({ queryKey: ['projects', 'all'] });
      }, 200);
      
      window.removeEventListener('user-info-loaded', handleUserInfoLoaded);
    };
    
    window.addEventListener('user-info-loaded', handleUserInfoLoaded);
    
    setTimeout(() => {
      const displayName = userInfo?.name 
        ? (userInfo.surname ? `${userInfo.name} ${userInfo.surname}` : userInfo.name)
        : extractDisplayName(loginEmail);
      
      toast.success('Welcome!', {
        description: `Welcome back, ${displayName}!`
      });
    }, 800);
    
    localStorage.removeItem('agari_fresh_login');
    localStorage.removeItem('agari_login_email');
  }
}, [onboardingStore.profile, queryClient, userInfo]);

  useEffect(() => {
    if (!hasSetInitialTab.current && orgData && projectsData && userInfo && !projectsLoading && !projectsRefetching) {
      const assignedIds = getAssignedProjectIds(
        userInfo.attributes, 
        userInfo, 
        projectsData.projects,
        orgData?.name || orgData?.id
      )
      const hasAssignedProjects = assignedIds.size > 0
      
      const hasOrgProjects = projectsData.projects.some(project => {
        return project.organization === orgData.name || 
               project.organization === orgData.id ||
               project.organization === orgData.slug ||
               (userInfo?.organisation_id && Array.isArray(userInfo.organisation_id) && 
                userInfo.organisation_id.includes(project.organization)) ||
               (userInfo?.user_id && project.owner === userInfo.user_id) ||
               (userInfo?.organisation_id && Array.isArray(userInfo.organisation_id) && 
                userInfo.organisation_id.some((orgId: string) => 
                  project.organization === orgId || 
                  project.organization.includes(orgId) ||
                  orgId.includes(project.organization)
                ))
      })
      
      if (hasAssignedProjects) {
        setActiveTab('assigned')
      } else if (hasOrgProjects) {
        setActiveTab('my-org')  
      } else {
        setActiveTab('all')
      }
      
      hasSetInitialTab.current = true
    }
    }, [orgData, projectsData, projectsLoading, projectsRefetching, userInfo])

  useEffect(() => {
    let invalidationTimeout: NodeJS.Timeout | null = null;

    const handleInvalidateUserInfo = () => {
      if (invalidationTimeout) clearTimeout(invalidationTimeout);
      invalidationTimeout = setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['user-and-organization'] });
        queryClient.invalidateQueries({ queryKey: ['projects', 'all'] });
      }, 300);
    };

    const handleOnboardingComplete = () => {
      if (invalidationTimeout) clearTimeout(invalidationTimeout);
      invalidationTimeout = setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['user-and-organization'] });
        queryClient.invalidateQueries({ queryKey: ['projects', 'all'] });
      }, 300);
    };

    const handleOrgInviteAccepted = () => {
      if (invalidationTimeout) clearTimeout(invalidationTimeout);
      invalidationTimeout = setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['user-and-organization'] });
        queryClient.invalidateQueries({ queryKey: ['projects', 'all'] });
      }, 300);
    };

    const handleProjectInviteAccepted = () => {
      if (invalidationTimeout) clearTimeout(invalidationTimeout);
      invalidationTimeout = setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['user-and-organization'] });
        queryClient.invalidateQueries({ queryKey: ['projects', 'all'] });
      }, 300);
    };

    const handleRoleChanged = () => {
      if (invalidationTimeout) clearTimeout(invalidationTimeout);
      invalidationTimeout = setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['user-and-organization'] });
        queryClient.invalidateQueries({ queryKey: ['projects', 'all'] });
      }, 300);
    };
    
    window.addEventListener('invalidate-user-info', handleInvalidateUserInfo);
    window.addEventListener('onboarding-complete', handleOnboardingComplete);
    window.addEventListener('org-invite-accepted', handleOrgInviteAccepted);
    window.addEventListener('project-invite-accepted', handleProjectInviteAccepted);
    window.addEventListener('project-role-changed', handleRoleChanged);
    
    return () => {
      if (invalidationTimeout) clearTimeout(invalidationTimeout);
      window.removeEventListener('invalidate-user-info', handleInvalidateUserInfo);
      window.removeEventListener('onboarding-complete', handleOnboardingComplete);
      window.removeEventListener('org-invite-accepted', handleOrgInviteAccepted);
      window.removeEventListener('project-invite-accepted', handleProjectInviteAccepted);
      window.removeEventListener('project-role-changed', handleRoleChanged);
    };
  }, [queryClient]);

  const pathogens = Array.isArray(pathogensData) ? pathogensData : (pathogensData?.pathogens || [])

  const allProjects = projectsData?.projects || []

  const createProjectMutation = useMutation({
    mutationFn: async (data: ProjectDetailsForm) => {
      if (!orgData) throw new Error('Organization data not available')
      
      return await projectService.createProject({
        name: data.name,
        description: data.description,
        pathogen: data.pathogen,
        privacy: data.privacy
      })
    },
    onSuccess: async (projectResponse) => {
      setIsCreateDialogOpen(false)
      
      toast.success('Success', {
        description: `Project "${projectResponse.name}" created successfully!`
      });
      
      navigate({ 
        to: '/projects/$id/settings', 
        params: { id: projectResponse.id },
        search: { refreshProjects: 'true' }
      })
      
      setActiveTab('assigned')
      setPagination(p => ({ ...p, pageIndex: 0 }))
    },
    onError: (error: Error) => {
      console.error('Create project failed:', error)
      toast.error('Failed to create project. Please try again.')
    }
  })

  const assignedProjectIds = useMemo(() => {
    return userInfo ? getAssignedProjectIds(
      userInfo.attributes, 
      userInfo, 
      allProjects,
      userAndOrgData?.organization?.name || userAndOrgData?.organization?.id
    ) : new Set<string>()
  }, [userInfo, allProjects, userAndOrgData])
  
  const filteredProjects = useMemo(() => {
    if ((!allProjects || allProjects.length === 0) && (projectsLoading || projectsRefetching)) return []
    if (!allProjects || allProjects.length === 0) return []
    
    return allProjects.filter(project => {
      if (!project || !project.id) return false
      
      try {
        if (activeTab === 'assigned') {
          const isAssigned = assignedProjectIds.has(project.id)
          if (!isAssigned) return false
        } else if (activeTab === 'my-org') {
          if (!orgData) return false
          
          const isFromUserOrg = (
            project.organization === orgData.name || 
            project.organization === orgData.id ||
            project.organization === orgData.slug ||
            (userInfo?.organisation_id && Array.isArray(userInfo.organisation_id) && 
             userInfo.organisation_id.includes(project.organization)) ||
            (userInfo?.user_id && project.owner === userInfo.user_id) ||
            (userInfo?.organisation_id && Array.isArray(userInfo.organisation_id) && 
             userInfo.organisation_id.some((orgId: string) => 
               project.organization === orgId || 
               project.organization.includes(orgId) ||
               orgId.includes(project.organization)
             ))
          )
          
          if (!isFromUserOrg) return false
        } else if (activeTab === 'all') {
          const isAssignedToUser = assignedProjectIds.has(project.id)
          const isFromUserOrg = orgData && (
            project.organization === orgData.name || 
            project.organization === orgData.id ||
            project.organization === orgData.slug
          )
          const isPublic = project.privacy === 'Public'
          
          if (isFromUserOrg) {
          } else if (isPublic) {

          } else {
            return false
          }
        }

        if (debouncedSearchQuery.trim()) {
          const query = debouncedSearchQuery.toLowerCase().trim()
          const projectName = (project.name || '').toLowerCase()
          const projectDescription = (project.description || '').toLowerCase()
          const projectPathogen = (project.pathogen || '').toLowerCase()
          const projectOrganization = (project.organization || '').toLowerCase()
          
          const matchesName = projectName.includes(query)
          const matchesDescription = projectDescription.includes(query)
          const matchesPathogen = projectPathogen.includes(query)
          const matchesOrganization = projectOrganization.includes(query)
          
          if (!matchesName && !matchesDescription && !matchesPathogen && !matchesOrganization) {
            return false
          }
        }

        if (selectedPathogen !== 'all' && project.pathogen !== selectedPathogen) {
          return false
        }

        return true
      } catch (error) {
        return false
      }
    })
  }, [allProjects, activeTab, assignedProjectIds, orgData, debouncedSearchQuery, selectedPathogen])
 
  const availablePathogens = pathogens.map((p: any) => p.name).filter(Boolean).sort()

  const pinnedProjectsList = filteredProjects
    .filter(p => pinnedProjects.has(p.id))
    .sort((a, b) => {
      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0
      return dateB - dateA
    })

  const unpinnedProjectsList = filteredProjects
    .filter(p => !pinnedProjects.has(p.id))
    .sort((a, b) => {
      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0
      return dateB - dateA
    })

    const allSortedProjects = useMemo(() => {
      const pinned = pinnedProjectsList;
      const userOrgId = userAndOrgData?.organization?.id || userAndOrgData?.organization?.name;
      
      const myProjects: typeof unpinnedProjectsList = [];
      const myOrgProjects: typeof unpinnedProjectsList = [];
      const otherOrgProjects: typeof unpinnedProjectsList = [];
      
      unpinnedProjectsList.forEach(project => {
        const isOwner = project.owner === userInfo?.user_id;
        
        let isExplicitlyAssigned = false;
        if (userInfo?.attributes) {
          const adminProjects = userInfo.attributes['project-admin'] || [];
          const contributorProjects = userInfo.attributes['project-contributor'] || [];
          const viewerProjects = userInfo.attributes['project-viewer'] || [];
          
          isExplicitlyAssigned = 
            adminProjects.includes(project.id) ||
            contributorProjects.includes(project.id) ||
            viewerProjects.includes(project.id);
        }
        
        if (isOwner || isExplicitlyAssigned) {
          myProjects.push(project);
        } else if (userOrgId && project.organization === userOrgId) {
          myOrgProjects.push(project);
        } else {
          otherOrgProjects.push(project);
        }
      });
      
      return [...pinned, ...myProjects, ...myOrgProjects, ...otherOrgProjects];
    }, [pinnedProjectsList, unpinnedProjectsList, userInfo, userAndOrgData]);

  const totalFiltered = allSortedProjects.length
  const pageCount = Math.ceil(totalFiltered / pagination.pageSize)
  const startIndex = pagination.pageIndex * pagination.pageSize
  const endIndex = startIndex + pagination.pageSize
  const sortedProjects = allSortedProjects.slice(startIndex, endIndex)

  const handleTogglePin = (projectId: string, event: React.MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    
    setPinnedProjects(prev => {
      const newSet = new Set(prev)
      if (newSet.has(projectId)) {
        newSet.delete(projectId)
      } else {
        newSet.add(projectId)
      }
      if (pinStorageKey) {
        try {
          localStorage.setItem(pinStorageKey, JSON.stringify([...newSet]))
        } catch {
          // Storage full or blocked: the pin still applies for this visit.
        }
      }
      return newSet
    })
  }

  const renderProjectGrid = (projects: Project[]) => {
    if (projects.length === 0) {
      if (searchQuery.trim() || selectedPathogen !== 'all') {
        return (
          <EmptyState
            title="No projects found"
            description="No projects match your current filters. Try adjusting your search or pathogen filter."
            icon={<Search className="h-8 w-8" />}
            action={
              <Button 
                variant="outline" 
                onClick={() => {
                  setSearchQuery('')
                  setSelectedPathogen('all')
                }}
                className="mt-2"
              >
                Clear filters
              </Button>
            }
          />
        );
      }
      
      return (
        <EmptyState
          title={activeTab === 'assigned' ? "No projects assigned to you" : activeTab === 'my-org' ? "No projects in your organization yet" : "No projects found"}
          description={activeTab === 'assigned' ? "You don't have any projects assigned to you yet." : activeTab === 'my-org' ? "Create your first project to start organizing your research data." : "There are no projects available at the moment."}
          icon={<FolderOpen className="h-8 w-8" />}
          action={
            activeTab !== 'assigned' && orgData && permissions.canCreateProject(orgData.id) ? (
              <Button 
                onClick={() => setIsCreateDialogOpen(true)}
                className="bg-green-800 hover:bg-green-800/90 dark:bg-green-700 dark:hover:bg-green-700/90 text-gray-50"
              >
                <Plus className="mr-2 h-4 w-4" />
                Create Project
              </Button>
            ) : undefined
          }
        />
      );
    }

    const pinnedCount = projects.filter(p => pinnedProjects.has(p.id)).length;
    const hasUnpinned = projects.some(p => !pinnedProjects.has(p.id));

    const projectElements = projects.reduce<React.ReactNode[]>((acc, project, index) => {
      const isPinned = pinnedProjects.has(project.id);
      
      acc.push(
        <ProjectCard
          key={project.id}
          project={project}
          isPinned={isPinned}
          onTogglePin={handleTogglePin}
        />
      );
      
      const isLastPinned = isPinned && index === pinnedCount - 1;
      if (isLastPinned && hasUnpinned) {
        acc.push(
          <div key={`divider-${project.id}`} className="col-span-full my-2">
            <hr className="border-gray-200 dark:border-gray-800" />
          </div>
        );
      }
      
      return acc;
    }, []);

    return (
      <div className="grid gap-6 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
        {projectElements}
      </div>
    );
  };

  const getSearchPlaceholder = () => {
    switch (activeTab) {
      case 'assigned':
        return 'Search projects assigned to me...'
      case 'my-org':
        return "Search my organisation's projects..."
      case 'all':
        return 'Search all projects...'
      default:
        return 'Search projects...'
    }
  }

  const isUserDataLoading = userOrgLoading || (!userAndOrgData && !userOrgError)
  const isProjectsDataPending = userAndOrgData?.userInfo && !userOrgError && (projectsInitialLoading || (projectsLoading && !projectsData))
  const isAnyDataRefetching = projectsRefetching && (!projectsData || projectsData.projects.length === 0)
  
  const shouldShowLoading = !minLoadingComplete || 
    isUserDataLoading || 
    isProjectsDataPending || 
    isAnyDataRefetching

  if (shouldShowLoading) {
    return (
      <div className="relative min-h-screen bg-slate-50 dark:bg-slate-950">
        {/* Skeleton Content */}
        <div className="bg-white dark:bg-slate-900 border-gray-200 dark:border-gray-800">
          <div className="max-w-[1440px] mx-auto px-6">
            <div className="py-6 flex justify-between items-center">
              <div>
                <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-20"></div>
              </div>
              <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-32"></div>
            </div>
            
            {/* Tabs skeleton */}
            <div className="pb-6">
              <div className="flex space-x-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-1 w-fit">
                <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-28"></div>
                <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-20"></div>
                <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-24"></div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="max-w-[1440px] mx-auto px-6 py-7">
          {/* Search and filter skeleton */}
          <div className="mb-6 flex gap-2">
            <div className="flex-1 h-10 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
            <div className="h-10 w-[180px] bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
          </div>

          {/* Project grid skeleton */}
          <div className="grid gap-6 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 9 }, (_, i) => (
              <div key={i} className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-gray-800 rounded-lg p-6">
                <div className="space-y-4">
                  <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-3/4"></div>
                  <div className="space-y-2">
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-full"></div>
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-2/3"></div>
                  </div>
                  <div className="flex justify-between items-center">
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-1/3"></div>
                    <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-16"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Spinner Overlay */}
        <div className="absolute inset-0 bg-white/60 dark:bg-slate-950/60 backdrop-blur-[2px] z-50 flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <Spinner size="lg" />
            <p className="text-lg font-medium text-gray-900 dark:text-gray-100">Loading projects...</p>
          </div>
        </div>
      </div>
    )
  }

  if (userOrgError && !userAndOrgData) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-4">
          <div className="mb-6">
            <svg className="h-12 w-12 text-red-500 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-50 mb-3">
            Unable to Load User Information
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
            We're having trouble loading your user information. Please try refreshing the page.
          </p>
        </div>
      </div>
    )
  }

  if (userAndOrgData && projectsError) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-4">
          <div className="mb-6">
            <svg className="h-12 w-12 text-red-500 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-50 mb-3">
            Unable to Load Projects
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
            Could not load projects. Please check your connection and refresh the page.
          </p>
          <div className="space-y-4">
            <Button 
              onClick={() => {
                refetchProjects();
              }}
              className="bg-green-800 hover:bg-green-800/90 dark:bg-green-700 dark:hover:bg-green-700/90 text-gray-50"
              disabled={projectsLoading}
            >
              {projectsLoading ? (
                <div className="flex items-center gap-2">
                  <Spinner size="sm" color="white" />
                  <span>Retrying...</span>
                </div>
              ) : (
                'Try Again'
              )}
            </Button>
            <div className="text-xs text-gray-500 dark:text-gray-600">
              You can also try refreshing the page if the issue persists
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 relative">
      <div className="bg-white dark:bg-slate-900 border-gray-200 dark:border-gray-800">
        <div className="max-w-[1440px] mx-auto px-6">
          <div className="py-6 flex justify-between items-center">
            <div>
              <h1 className="text-[21px] font-semibold leading-[21px] tracking-[-0.525px] text-gray-900 dark:text-gray-50">Projects</h1>
            </div>
          <div className="h-10">
            {orgData && permissions.canCreateProject(orgData.id) && !(activeTab === 'assigned' && filteredProjects.length === 0) && (
              <Button 
                onClick={() => setIsCreateDialogOpen(true)}
                className="bg-green-800 hover:bg-green-800/90 dark:bg-green-700 dark:hover:bg-green-700/90 text-gray-50"
                disabled={createProjectMutation.isPending}
              >
                <Plus className="mr-2 h-4 w-4" />
                <span className="sm:hidden">New</span>
                <span className="hidden sm:inline">New Project</span>
              </Button>
            )}
          </div>
          </div>
          
            <Tabs 
              defaultValue="assigned"
              value={activeTab} 
              onValueChange={(value) => setActiveTab(value as 'assigned' | 'my-org' | 'all')}
            >
              <TabsList className="overflow-visible">
                <TabsTrigger value="assigned">
                  Assigned to me
                </TabsTrigger>
                
                {orgData && (
                  <TabsTrigger value="my-org">
                    My Organisation
                  </TabsTrigger>
                )}
                
                <TabsTrigger value="all">
                  All Projects
                </TabsTrigger>
              </TabsList>
            </Tabs>
        </div>
      </div>
      
      <div className="max-w-[1440px] mx-auto px-6 py-7">
        <div className="mb-6 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
            <Input
              placeholder={getSearchPlaceholder()}
              className="pl-9 h-10 placeholder:text-gray-400"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="outline" 
                className="h-10 min-w-[180px] justify-between text-gray-700 dark:text-gray-400 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-slate-800 dark:hover:text-gray-50 border-gray-200 dark:border-gray-800 focus-visible:ring-0 focus-visible:ring-offset-0"
              >
                {selectedPathogen === 'all' ? 'All Pathogens' : selectedPathogen}
                <ChevronDown className="ml-2 h-4 w-4 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[180px]">
              <DropdownMenuItem onClick={() => setSelectedPathogen('all')}>
                <span className={selectedPathogen === 'all' ? 'font-medium' : ''}>
                  All Pathogens
                </span>
              </DropdownMenuItem>
              {availablePathogens.map((pathogen: string) => (
                <DropdownMenuItem 
                  key={pathogen} 
                  onClick={() => setSelectedPathogen(pathogen)}
                >
                  <span className={selectedPathogen === pathogen ? 'font-medium' : ''}>
                    {pathogen}
                  </span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="min-h-[600px]">
          {renderProjectGrid(sortedProjects)}
          <PaginationControls
            pageIndex={pagination.pageIndex}
            pageCount={pageCount}
            setPagination={setPagination}
          />
        </div>
      </div>

      <ProjectDetailsPanel
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        projectId=""
        saving={createProjectMutation.isPending}
        onSave={(data) => createProjectMutation.mutate(data)}
      />
    </div>
  )
}
