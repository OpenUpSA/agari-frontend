import { useNavigate } from '@tanstack/react-router'
import { Search, Plus, FolderOpen } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/custom/EmptyState'
import { InlineLoading } from '@/components/custom/empty/InlineLoading'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, useEffect } from 'react'
import { ProjectDetailsPanel, type ProjectDetailsForm } from '@/components/custom/project/ProjectDetailsPanel'
import { ProjectCard } from '@/components/custom/project/ProjectCard'
import { projectService } from '@/services/projectService'
import { toast } from 'sonner'
import { useOnboardingStore } from '@/hooks/useOnboardingStore'
import { usePermissions } from '@/hooks/usePermissions'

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

const fetchOrganization = async (): Promise<Organization> => {
  const userInfo = await projectService.getUserInfo();
  
  if (!userInfo || typeof userInfo !== 'object') {
    throw new Error('Invalid user information received from server');
  }
  
  if (!userInfo.organisation_id) {
    throw new Error('User organization information is not available - organisation_id field missing');
  }
  
  if (!Array.isArray(userInfo.organisation_id) || userInfo.organisation_id.length === 0) {
    throw new Error('User organization information is not available - organisation_id is empty or not an array');
  }
  
  if (!userInfo.username) {
    throw new Error('User information is incomplete - missing username field');
  }
  
  if (!userInfo.email) {
    throw new Error('User information is incomplete - missing email field');
  }
  
  const orgId = userInfo.organisation_id[0];
  const displayName = orgId === 'system' ? 'NICD South Africa' : orgId;
  
  return {
    id: orgId,
    name: displayName,
    slug: orgId,
    region: 'Unknown',
    contact: { 
      name: userInfo.username, 
      email: userInfo.email 
    },
    description: `Organization: ${displayName}`
  };
}

const fetchProjects = async (): Promise<Project[]> => {
  const projects = await projectService.listProjects();

  return projects.map((project: any) => ({
    id: project.id,
    name: project.name,
    pathogen: project.info?.pathogen || 'Unknown',
    description: project.description,
    organization: project.organization || 'Unknown',
    privacy: mapPrivacy(project.privacy),
    status: project.status || 'active',
    owner: 'system.admin@agari.tech',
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

export function ProjectsIndexScreen() {
  const navigate = useNavigate()
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'my-org' | 'all'>('my-org')
  const [searchQuery, setSearchQuery] = useState('')
  const [pinnedProjects, setPinnedProjects] = useState<Set<string>>(new Set())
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

  const { data: projectsData, isLoading: projectsLoading, error: projectsError } = useQuery({
    queryKey: ['projects'],
    queryFn: fetchProjects,
    retry: 2,
    staleTime: 5 * 60 * 1000,
  })

  const { data: orgData } = useQuery({
    queryKey: ['organization'],
    queryFn: fetchOrganization,
    retry: 1,
    staleTime: 10 * 60 * 1000,
  })

  const createProjectMutation = useMutation({
    mutationFn: async (data: ProjectDetailsForm) => {
      if (!orgData) {
        throw new Error('Cannot create project - organization information not available');
      }
      
      const result = await projectService.createProject({
        name: data.name,
        description: data.description,
        pathogen: data.pathogen,
        region: 'South Africa',
        privacy: data.privacy
      });

      return {
        id: result.id,
        name: result.name,
        pathogen: result.info?.pathogen || data.pathogen,
        description: result.description,
        organization: result.organization || orgData.name,
        privacy: mapPrivacy(result.privacy),
        fullProjectData: result
      };
    },
    onSuccess: (result) => {
      queryClient.setQueryData(['project', result.id], result.fullProjectData)
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      setIsCreateDialogOpen(false)
      
      navigate({ 
        to: '/projects/$id/settings', 
        params: { id: result.id }
      })
    },
    onError: (error) => {
      console.error('Failed to create project:', error)
    },
  })

  const tabClasses = (active:boolean) => active
    ? 'border-green-800 text-green-800 dark:border-green-600 dark:text-green-600' 
    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 hover:dark:text-gray-300 hover:dark:border-gray-700'

  if (projectsError) {
    return (
      <div className="min-h-screen">
        <div className="bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-gray-800">
          <div className="container mx-auto px-4 sm:px-2 lg:px-8">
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
            <div className="flex flex-wrap space-x-8">
              <button 
                onClick={() => setActiveTab('my-org')}
                className={`flex-shrink-0 inline-flex items-center justify-center whitespace-nowrap border-b-2 px-1 py-3 text-sm font-medium transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 ${
                  tabClasses(activeTab === 'my-org')
                }`}
              >
                <span className="truncate max-w-[200px]">NICD South Africa</span>
              </button>
              <button 
                onClick={() => setActiveTab('all')}
                className={`flex-shrink-0 inline-flex items-center justify-center whitespace-nowrap border-b-2 px-1 py-3 text-sm font-medium transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 ${
                  tabClasses(activeTab === 'all')
                }`}
              >
                All Projects
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const projects = projectsData ?? [];
  if (projectsLoading) {
    return null;
  }

  const accessibleProjects = permissions.ready 
    ? projects.filter(project => permissions.canViewProject(project.id))
    : projects;

  const displayedProjects = activeTab === 'my-org' 
    ? accessibleProjects.filter(project => project.organization === (orgData?.name || ''))
    : accessibleProjects

  const filteredProjects = displayedProjects.filter(project => {
    if (!searchQuery.trim()) return true
    const query = searchQuery.toLowerCase()
    return project.name.toLowerCase().includes(query) || 
           (project.pathogen && project.pathogen.toLowerCase().includes(query))
  })

  const pinnedProjectsList = filteredProjects.filter(project => pinnedProjects.has(project.id))
  const unpinnedProjectsList = filteredProjects.filter(project => !pinnedProjects.has(project.id))
  
  pinnedProjectsList.sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''))
  unpinnedProjectsList.sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''))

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
      if (searchQuery.trim()) {
        return (
          <EmptyState
            title="No projects found"
            description={`No projects match your search for "${searchQuery}". Try adjusting your search terms.`}
            icon={<Search className="h-8 w-8" />}
            action={
              <Button 
                variant="outline" 
                onClick={() => setSearchQuery('')}
                className="mt-2"
              >
                Clear search
              </Button>
            }
          />
        );
      }
      
      return (
        <EmptyState
          title={activeTab === 'my-org' ? "No projects in your organization yet" : "No projects found"}
          description={activeTab === 'my-org' ? "Create your first project to start organizing your research data." : "There are no projects available at the moment."}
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

    return (
      <div className="grid gap-6 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
        {projects.map((project) => (
          <ProjectCard
            key={project.id}
            project={project}
            isPinned={pinnedProjects.has(project.id)}
            onTogglePin={handleTogglePin}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen">
      <div className="bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-gray-800">
        <div className="container mx-auto px-4 sm:px-2 lg:px-8">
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
          <div className="flex flex-wrap space-x-3">
            <button 
              onClick={() => setActiveTab('my-org')}
              className={`flex-shrink-0 inline-flex items-center justify-center whitespace-nowrap border-b-2 px-1 py-3 text-sm font-medium transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 ${
                tabClasses(activeTab === 'my-org')
              }`}
            >
              <span className="truncate max-w-[200px]">{orgData?.name || 'My Organization'}</span>
            </button>
            <button 
              onClick={() => setActiveTab('all')}
              className={`flex-shrink-0 inline-flex items-center justify-center whitespace-nowrap border-b-2 px-1 py-3 text-sm font-medium transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 ${
                tabClasses(activeTab === 'all')
            }`}
            >
              All Projects
            </button>
          </div>
        </div>
      </div>
      
      <div className="container mx-auto p-4 sm:px-2 lg:p-8">
        {displayedProjects.length > 0 && (
          <div className="mb-6 relative w-full md:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 z-10 pointer-events-none" />
            <Input
              placeholder={activeTab === 'my-org' ? "Search my organisation's projects..." : "Search all projects..."}
              className="pl-9 h-10 w-full rounded-md border border-gray-200 bg-white pr-3 py-2 text-sm text-gray-900 placeholder:text-gray-500 focus-visible:bg-slate-50 dark:border-gray-800 dark:bg-slate-900 dark:text-gray-50 dark:placeholder:text-gray-400 dark:focus-visible:bg-slate-200 dark:focus-visible:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        )}

        {projectsLoading ? (
          <InlineLoading>Loading projects…</InlineLoading>
        ) : (
          <div>
            {pinnedProjectsList.length > 0 && (
              <>
                {renderProjectGrid(pinnedProjectsList)}
                {unpinnedProjectsList.length > 0 && (
                  <div className="my-8">
                    <hr className="border-gray-200 dark:border-gray-800" />
                  </div>
                )}
              </>
            )}
            
            {unpinnedProjectsList.length > 0 ? (
              renderProjectGrid(unpinnedProjectsList)
            ) : pinnedProjectsList.length === 0 ? (
              renderProjectGrid([])
            ) : null}
          </div>
        )}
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