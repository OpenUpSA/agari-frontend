import { useNavigate } from '@tanstack/react-router'
import { Search, Plus, FolderOpen, ChevronDown } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/custom/EmptyState'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, useEffect, useRef, useMemo } from 'react'
import { ProjectDetailsPanel, type ProjectDetailsForm } from '@/components/custom/project/ProjectDetailsPanel'
import { ProjectCard } from '@/components/custom/project/ProjectCard'
import { projectService } from '@/services/projectService'
import { folioApi } from '@/utils/apiClient'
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
  status?: string
  owner?: string
  createdAt?: string
}

const fetchUserAndOrganization = async (): Promise<{
  userInfo: any;
  organization: Organization | null;
}> => {
  try {
    const response = await folioApi.getUserInfo();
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
        const orgResponse = await folioApi.getOrganisation(orgId);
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

const fetchProjects = async (params: {
  page?: number;
  limit?: number;
  search?: string;
  organisation_id?: string;
  pathogen_id?: string;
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
    projects: projects.map((project: any) => ({
      id: project.id,
      name: project.name,
      pathogen: project.pathogen || 'Unknown',
      description: project.description,
      organization: project.organisation_id || project.organization || 'Unknown',
      privacy: mapPrivacy(project.privacy),
      status: project.status || 'active',
      owner: project.user_id || project.owner || project.created_by || project.creator || 'Unknown',
      createdAt: project.created_at || project.createdAt
    })),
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
  allProjects: Project[]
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
  
  if (userInfo?.user_id && allProjects && Array.isArray(allProjects)) {
    allProjects.forEach(project => {
      if (project.owner === userInfo.user_id) {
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
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'assigned' | 'my-org' | 'all'>('assigned')
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('')
  const [selectedPathogen, setSelectedPathogen] = useState<string>('all')
  const [pinnedProjects, setPinnedProjects] = useState<Set<string>>(new Set())
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 9 })
  const [hasInitialProjectsLoaded, setHasInitialProjectsLoaded] = useState(false)
  const hasSetInitialTab = useRef(false)
  const onboardingStore = useOnboardingStore()
  const permissions = usePermissions()

  const extractDisplayName = (email: string) => {
    const localPart = email.split('@')[0];
    return localPart
      .replace(/\./g, ' ')
      .replace(/\b\w/g, (l: string) => l.toUpperCase());
  };

  useEffect(() => {
    const handleInvalidateUserInfo = () => {
      queryClient.invalidateQueries({ queryKey: ['user-and-organization'] });
      queryClient.invalidateQueries({ queryKey: ['projects', 'all'] });
    };
    
    window.addEventListener('invalidate-user-info', handleInvalidateUserInfo);
    
    return () => {
      window.removeEventListener('invalidate-user-info', handleInvalidateUserInfo);
    };
  }, [queryClient]);

  useEffect(() => {
    const isFreshLogin = localStorage.getItem('agari_fresh_login');
    const loginEmail = localStorage.getItem('agari_login_email');
    
    if (isFreshLogin === 'true' && loginEmail && onboardingStore?.profile && onboardingStore?.profile?.firstName) {
      setTimeout(() => {
        const displayName = onboardingStore?.profile?.firstName || extractDisplayName(loginEmail);
        toast(
          <div className="flex items-start">
            <div className="flex-shrink-0 pt-0.5 text-green-600 dark:text-green-400">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <path d="m9 11 3 3L22 4"></path>
              </svg>
            </div>
            <div className="ml-3 flex-1">
              <p className="text-sm font-semibold">Welcome back, {displayName}!</p>
            </div>
          </div>
        );
        
        localStorage.removeItem('agari_fresh_login');
        localStorage.removeItem('agari_login_email');
      }, 300);
    }
  }, [onboardingStore.profile]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery)
    }, 300)

    return () => clearTimeout(timer)
  }, [searchQuery])

  useEffect(() => {
    setPagination(p => ({ ...p, pageIndex: 0 }))
  }, [activeTab, debouncedSearchQuery, selectedPathogen])

  const { data: userAndOrgData, isLoading: userOrgLoading } = useQuery({
    queryKey: ['user-and-organization'],
    queryFn: fetchUserAndOrganization,
    staleTime: 15 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
  })

  const { data: projectsData, isLoading: projectsLoading, error: projectsError } = useQuery({
    queryKey: ['projects', 'all'],
    queryFn: () => fetchProjects({ limit: 100 }),
    staleTime: 3 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    enabled: !!userAndOrgData,
    retry: (failureCount, error) => {
      if (error?.message?.includes('No authentication token available') && failureCount < 3) {
        return true;
      }
      return failureCount < 2;
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 3000),
  })

  useEffect(() => {
    if (!projectsLoading && userAndOrgData && (projectsData || projectsError)) {
      const minimumLoadTime = hasInitialProjectsLoaded ? 0 : 800
      const timer = setTimeout(() => {
        setHasInitialProjectsLoaded(true)
      }, minimumLoadTime)
      
      return () => clearTimeout(timer)
    }
  }, [projectsLoading, userAndOrgData, projectsData, projectsError, hasInitialProjectsLoaded])

  const { data: pathogensData } = useQuery({
    queryKey: ['pathogens'],
    queryFn: () => folioApi.listPathogens(),
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  })

  const userInfo = userAndOrgData?.userInfo
  const orgData = userAndOrgData?.organization

  useEffect(() => {
    if (!hasSetInitialTab.current && orgData) {
      setActiveTab('my-org')
      hasSetInitialTab.current = true
    }
  }, [orgData])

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
      
      const newProject: Project = {
        id: projectResponse.id,
        name: projectResponse.name,
        pathogen: projectResponse.pathogen || 'Unknown',
        description: projectResponse.description || '',
        organization: projectResponse.organization || 'Unknown',
        privacy: mapPrivacy(projectResponse.privacy),
        status: projectResponse.status || 'active',
        owner: projectResponse.owner || userInfo?.user_id,
        createdAt: projectResponse.createdAt || new Date().toISOString()
      }
      
      queryClient.setQueryData(['projects', 'all'], (oldData: any) => {
        if (!oldData) return { projects: [newProject], pagination: { page: 1, limit: 1000, total_count: 1, total_pages: 1, has_next: false, has_prev: false } }
        
        const existingProject = oldData.projects.find((p: Project) => p.id === newProject.id)
        if (existingProject) {
          return oldData
        }
        
        const updatedProjects = [newProject, ...oldData.projects]
        
        return {
          ...oldData,
          projects: updatedProjects,
          pagination: {
            ...oldData.pagination,
            total_count: updatedProjects.length
          }
        }
      })
      
      toast(
        <div className="flex items-start">
          <div className="flex-shrink-0 pt-0.5 text-green-600 dark:text-green-400">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <path d="m9 11 3 3L22 4"></path>
            </svg>
          </div>
          <div className="ml-3 flex-1">
            <p className="text-sm font-semibold">Project "{projectResponse.name}" created successfully!</p>
          </div>
        </div>
      );
      
      queryClient.invalidateQueries({ queryKey: ['user-info'] })
      
      setTimeout(() => {
        queryClient.refetchQueries({ queryKey: ['projects', 'all'] }).then(() => {
          queryClient.setQueryData(['projects', 'all'], (currentData: any) => {
            if (!currentData || !currentData.projects) return currentData
            
            const hasNewProject = currentData.projects.some((p: Project) => p.id === newProject.id)
            if (!hasNewProject) {
              return {
                ...currentData,
                projects: [newProject, ...currentData.projects],
                pagination: {
                  ...currentData.pagination,
                  total_count: currentData.projects.length + 1
                }
              }
            }
            return currentData
          })
        }).catch((error) => {
        })
      }, 1000)
      
      setActiveTab('assigned');
      setPagination(p => ({ ...p, pageIndex: 0 }));
      
      navigate({ 
        to: '/projects/$id/settings', 
        params: { id: projectResponse.id } 
      })
    },
    onError: (error: Error) => {
      toast.error(`Failed to create project: ${error.message}`)
    }
  })

  const assignedProjectIds = useMemo(() => {
    const ids = userInfo ? getAssignedProjectIds(userInfo.attributes, userInfo, allProjects) : new Set<string>()
    
    const userIdStr = userInfo?.user_id;
    if (userIdStr && allProjects) {
      allProjects.forEach(project => {
        if (project.owner === userIdStr && !ids.has(project.id)) {
          ids.add(project.id);
        }
      });
    }
    
    return ids
  }, [userInfo, allProjects])
  
  const filteredProjects = useMemo(() => {
    if (!allProjects || allProjects.length === 0) return []
    
    return allProjects.filter(project => {
      if (!project || !project.id) return false
      
      try {
        if (activeTab === 'assigned') {
          const isAssigned = assignedProjectIds.has(project.id)
          if (!isAssigned) return false
        } else if (activeTab === 'my-org') {
          const isFromUserOrg = orgData && (
            project.organization === orgData.name || 
            project.organization === orgData.id ||
            project.organization === orgData.slug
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
          
          const matchesName = projectName.includes(query)
          const matchesDescription = projectDescription.includes(query)
          const matchesPathogen = projectPathogen.includes(query)
          
          if (!matchesName && !matchesDescription && !matchesPathogen) {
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

  const allSortedProjects = [...pinnedProjectsList, ...unpinnedProjectsList]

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

  // Show loading screen while user/org data is loading or while projects are actively loading
  // Only show content when we have user data AND either projects have loaded or we have an error with initial load complete
  if (userOrgLoading || !userAndOrgData || projectsLoading || !hasInitialProjectsLoaded) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-green-800 dark:border-green-700"></div>
          <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">Loading projects...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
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
              <TabsList>
                <TabsTrigger value="assigned">
              Assigned to me
                </TabsTrigger>
                
                {orgData && (
                  <TabsTrigger value="my-org">
                    {orgData.name || 'NICD'}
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
