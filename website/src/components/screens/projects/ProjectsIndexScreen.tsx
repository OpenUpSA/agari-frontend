import { useNavigate } from '@tanstack/react-router'
import { Search, Plus, FolderOpen, ChevronDown } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/custom/EmptyState'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, useEffect } from 'react'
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

const fetchOrganization = async (): Promise<Organization | null> => {
  try {
    const userInfo = await projectService.getUserInfo();
    
    if (!userInfo || typeof userInfo !== 'object') {
      console.warn('Invalid user information received from server');
      return null;
    }
    
    if (!userInfo.organisation_id || !Array.isArray(userInfo.organisation_id) || userInfo.organisation_id.length === 0) {
      console.log('User has no organization assigned yet');
      return null;
    }
    
    const orgId = userInfo.organisation_id[0];
    
    try {
      const orgResponse = await folioApi.getOrganisation(orgId);
      if (orgResponse.ok) {
        const orgData = await orgResponse.json();
        return {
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
      }
    } catch (error) {
      console.warn('Failed to fetch organization details, using fallback', error);
    }
    
    return {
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
  } catch (error) {
    console.warn('Failed to fetch user organization', error);
    return null;
  }
}

const fetchProjects = async (): Promise<Project[]> => {
  const projects = await projectService.listProjects();

  return projects.map((project: any) => ({
    id: project.id,
    name: project.name,
    pathogen: project.pathogen || 'Unknown',
    description: project.description,
    organization: project.organization || 'Unknown',
    privacy: mapPrivacy(project.privacy),
    status: project.status || 'active',
    owner: project.owner || project.created_by || project.creator || 'Unknown',
    createdAt: project.createdAt
  }));
};

const mapPrivacy = (privacy: string | undefined): 'Public' | 'Private' | 'Semi-private' => {
  if (!privacy) return 'Public';
  
  switch (privacy.toLowerCase()) {
    case 'private':
      return 'Private';
    case 'semi-private':
      return 'Semi-private';
    case 'public':
    default:
      return 'Public';
  }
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
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'assigned' | 'my-org' | 'all'>('assigned')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedPathogen, setSelectedPathogen] = useState<string>('all')
  const [pinnedProjects, setPinnedProjects] = useState<Set<string>>(new Set())
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 9 })
  const onboardingStore = useOnboardingStore()
  const permissions = usePermissions()
  
  const queryClient = useQueryClient()

  const extractDisplayName = (email: string) => {
    const localPart = email.split('@')[0];
    return localPart
      .replace(/\./g, ' ')
      .replace(/\b\w/g, (l: string) => l.toUpperCase());
  };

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
    setPagination(p => ({ ...p, pageIndex: 0 }))
  }, [activeTab, searchQuery, selectedPathogen])

  const { data: orgData, isLoading: orgLoading } = useQuery({
    queryKey: ['organization'],
    queryFn: fetchOrganization,
    retry: 1,
    staleTime: 10 * 60 * 1000,
    refetchOnMount: 'always',
  })

  const { data: projects = [], isLoading: projectsLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: fetchProjects,
    retry: 1,
    staleTime: 5 * 60 * 1000,
  })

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
    onSuccess: (projectResponse) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      setIsCreateDialogOpen(false)
      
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
      
      navigate({ 
        to: '/projects/$id/settings', 
        params: { id: projectResponse.id } 
      })
    },
    onError: (error: Error) => {
      toast.error(`Failed to create project: ${error.message}`)
    }
  })

  const displayedProjects = projects.filter(project => {
    if (activeTab === 'assigned') {
      return permissions.canViewProject(project.id)
    }
    if (activeTab === 'my-org') {
      return project.organization === orgData?.name
    }
    return true
  })
 
  const availablePathogens = Array.from(new Set(displayedProjects.map(p => p.pathogen))).sort()

  const filteredProjects = displayedProjects.filter(project => {
    const matchesSearch = searchQuery.trim() === '' || 
      project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      project.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      project.pathogen.toLowerCase().includes(searchQuery.toLowerCase())
    
    const matchesPathogen = selectedPathogen === 'all' || 
      project.pathogen.toLowerCase().trim() === selectedPathogen.toLowerCase().trim()
    
    return matchesSearch && matchesPathogen
  })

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

  const allProjects = [...pinnedProjectsList, ...unpinnedProjectsList]

  const paginate = (projects: Project[]) => {
    const start = pagination.pageIndex * pagination.pageSize
    const end = start + pagination.pageSize
    return projects.slice(start, end)
  }

  const paginatedProjects = paginate(allProjects)
  const pageCount = Math.ceil(allProjects.length / pagination.pageSize)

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
            orgData && permissions.canCreateProject(orgData.id) ? (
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

  if (orgLoading || projectsLoading) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-950">
      <div className="bg-white dark:bg-slate-900 border-gray-200 dark:border-gray-800">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6 flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">Projects</h1>
            </div>
            {orgData && permissions.canCreateProject(orgData.id) && (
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
          
          <Tabs 
            defaultValue="assigned"
            value={activeTab} 
            onValueChange={(value) => setActiveTab(value as 'assigned' | 'my-org' | 'all')}
          >
            <TabsList className="bg-transparent p-0">
              <TabsTrigger value="assigned">
                Assigned to me
              </TabsTrigger>
              <TabsTrigger value="my-org">
                {orgData?.name || ''}
              </TabsTrigger>
              <TabsTrigger value="all">
                All Projects
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>
      
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {displayedProjects.length > 0 && (
          <div className="mb-6 flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              <Input
                placeholder={getSearchPlaceholder()}
                className="pl-9 h-10"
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
                {availablePathogens.map((pathogen) => (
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
        )}

        <div>
          {renderProjectGrid(paginatedProjects)}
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
