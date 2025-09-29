import { useNavigate } from '@tanstack/react-router'
import { Search, Plus, FolderOpen, Database } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/custom/EmptyState'
import { InlineLoading } from '@/components/custom/empty/InlineLoading'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ProjectDetailsPanel, type ProjectDetailsForm } from '@/components/custom/project/ProjectDetailsPanel'
import { ProjectCard } from '@/components/custom/project/ProjectCard'
import { studyService } from '@/services/studyService'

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
  visibility: 'Public' | 'Semi-private' | 'Private'
  hasViewerBadge?: boolean
  status?: string
  owner?: string
  createdAt?: string
}

const fetchOrganization = async (): Promise<Organization> => {
  const userInfo = await studyService.getUserInfo();
  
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
  const studies = await studyService.listAllStudies();
  
  return studies.map((study) => ({
    id: study.studyId,
    name: study.name,
    pathogen: study.info?.pathogen || 'Unknown',
    description: study.description,
    organization: study.organization || 'Unknown',
    visibility: mapPrivacyToVisibility(study.info?.sharingPolicy),
    status: study.status || 'active',
    owner: 'system.admin@agari.tech',
    createdAt: study.createdAt
  }));
}

const mapPrivacyToVisibility = (privacy: string | undefined): 'Public' | 'Semi-private' | 'Private' => {
  if (!privacy) return 'Public';
  
  switch (privacy.toLowerCase()) {
    case 'private':
      return 'Private';
    case 'semi-private':
    case 'semi_private':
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
  const queryClient = useQueryClient()

  const { data: projectsData, isLoading: projectsLoading, error: projectsError } = useQuery({
    queryKey: ['studies'],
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
        throw new Error('Cannot create study - organization information not available');
      }
      
      const result = await studyService.createStudy({
        name: data.name,
        description: data.description,
        pathogen: data.pathogen,
        region: 'South Africa',
        sharingPolicy: data.sharingPolicy
      });

      return {
        id: result.studyId,
        name: result.name,
        pathogen: result.info?.pathogen || data.pathogen,
        description: result.description,
        organization: result.organization || orgData.name,
        visibility: data.sharingPolicy as 'Public' | 'Semi-private' | 'Private'
      };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['studies'] })
      setIsCreateDialogOpen(false)
      
      navigate({ 
        to: '/projects/$id/settings', 
        params: { id: result.id }
      })
    },
    onError: (error) => {
      console.error('Failed to create study:', error)
    },
  })

  if (projectsError) {
    return (
      <div className="min-h-screen">
        <div className="bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-gray-800">
          <div className="container mx-auto px-4 sm:px-2 lg:px-8">
            <div className="py-6 flex justify-between items-center">
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">Projects</h1>
              </div>
              <Button 
                onClick={() => setIsCreateDialogOpen(true)}
                className="bg-green-800 hover:bg-green-800/90 dark:bg-green-700 dark:hover:bg-green-700/90 text-gray-50"
                disabled={createProjectMutation.isPending}
              >
                <Plus className="mr-2 h-4 w-4" />
                <span className="sm:hidden">New</span>
                <span className="hidden sm:inline">New Project</span>
              </Button>
            </div>
            <div className="flex flex-wrap space-x-8">
              <button 
                onClick={() => setActiveTab('my-org')}
                className={`flex-shrink-0 inline-flex items-center justify-center whitespace-nowrap border-b-2 px-1 py-3 text-sm font-medium transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 ${
                  activeTab === 'my-org' 
                    ? 'border-green-800 text-green-800' 
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span className="truncate max-w-[200px]">NICD South Africa</span>
              </button>
              <button 
                onClick={() => setActiveTab('all')}
                className={`flex-shrink-0 inline-flex items-center justify-center whitespace-nowrap border-b-2 px-1 py-3 text-sm font-medium transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 ${
                  activeTab === 'all' 
                    ? 'border-green-800 text-green-800' 
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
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

  const displayedProjects = activeTab === 'my-org' 
    ? projects.filter(project => project.organization === (orgData?.name || ''))
    : projects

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
            <Button 
              onClick={() => setIsCreateDialogOpen(true)}
              className="bg-green-800 hover:bg-green-800/90 dark:bg-green-700 dark:hover:bg-green-700/90 text-gray-50"
            >
              <Plus className="mr-2 h-4 w-4" />
              Create Project
            </Button>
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
      {/* Header Section */}
      <div className="bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-gray-800">
        <div className="container mx-auto px-4 sm:px-2 lg:px-8">
          <div className="py-6 flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">Projects</h1>
            </div>
            <Button 
              onClick={() => setIsCreateDialogOpen(true)}
              className="bg-green-800 hover:bg-green-800/90 dark:bg-green-700 dark:hover:bg-green-700/90 text-gray-50"
              disabled={createProjectMutation.isPending}
            >
              <Plus className="mr-2 h-4 w-4" />
              <span className="sm:hidden">New</span>
              <span className="hidden sm:inline">New Project</span>
            </Button>
          </div>
          <div className="flex flex-wrap space-x-3">
            <button 
              onClick={() => setActiveTab('my-org')}
              className={`flex-shrink-0 inline-flex items-center justify-center whitespace-nowrap border-b-2 px-1 py-3 text-sm font-medium transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 ${
                activeTab === 'my-org' 
                  ? 'border-green-800 text-green-800' 
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <span className="truncate max-w-[200px]">{orgData?.name || 'My Organization'}</span>
            </button>
            <button 
              onClick={() => setActiveTab('all')}
              className={`flex-shrink-0 inline-flex items-center justify-center whitespace-nowrap border-b-2 px-1 py-3 text-sm font-medium transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 ${
                activeTab === 'all' 
                  ? 'border-green-800 text-green-800' 
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              All Projects
            </button>
          </div>
        </div>
      </div>
      
      {/* Main Content */}
      <div className="container mx-auto p-4 sm:px-2 lg:p-8">
        {/* Search Input */}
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

        {/* Projects Grid */}
        {projectsLoading ? (
          <InlineLoading>Loading projects…</InlineLoading>
        ) : (
          <div>
            {/* Pinned Projects */}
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
            
            {/* Unpinned Projects */}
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