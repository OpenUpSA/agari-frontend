import { Link } from '@tanstack/react-router'
import { Search, Landmark, Plus } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ProjectDetailsPanel, type ProjectDetailsForm } from '@/components/custom/project/ProjectDetailsPanel'

type ApiProject = {
  id: string
  name: string
  description: string
  status: 'draft' | 'active' | 'archived'
  owner: string
  createdAt: string
  allowUploads: boolean
  requireApproval: boolean
  notifyOnUpload: boolean
  sharingPolicy?: 'public' | 'semi-private' | 'private'
}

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
}

const fetchProjects = async (): Promise<{ projects: ApiProject[] }> => {
  const response = await fetch('http://localhost:3001/projects')
  if (!response.ok) {
    throw new Error('Failed to fetch projects')
  }
  return response.json()
}

const fetchOrganization = async (): Promise<Organization> => {
  const response = await fetch('http://localhost:3001/org')
  if (!response.ok) {
    throw new Error('Failed to fetch organization')
  }
  return response.json()
}

const createProject = async (projectData: ProjectDetailsForm): Promise<{ success: boolean; project: ApiProject }> => {
  console.log('Creating project with data:', projectData)
  
  const response = await fetch('http://localhost:3001/projects', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: projectData.name,
      description: projectData.description,
      pathogen: projectData.pathogen,
      sharingPolicy: projectData.sharingPolicy,
    }),
  })
  
  if (!response.ok) {
    const error = await response.json()
    console.error('API Error:', error)
    throw new Error(error.message || 'Failed to create project')
  }
  
  const result = await response.json()
  console.log('Project created successfully:', result)
  return result
}

const transformProjects = (apiProjects: ApiProject[], orgName: string): Project[] => {
  return apiProjects.map(project => ({
    id: project.id,
    name: project.name,
    pathogen: extractPathogenFromName(project.name),
    description: project.description,
    organization: orgName,
    visibility: mapSharingPolicyToVisibility(project.sharingPolicy || 'public')
  }))
}

const mapSharingPolicyToVisibility = (sharingPolicy: 'public' | 'semi-private' | 'private'): 'Public' | 'Semi-private' | 'Private' => {
  const mapping = {
    'public': 'Public' as const,
    'semi-private': 'Semi-private' as const,
    'private': 'Private' as const
  }
  return mapping[sharingPolicy]
}

const extractPathogenFromName = (name: string): string => {
  const lowerName = name.toLowerCase()
  if (lowerName.includes('cholera')) return 'Cholera'
  if (lowerName.includes('covid') || lowerName.includes('sars')) return 'COVID-19'
  if (lowerName.includes('malaria')) return 'Malaria'
  if (lowerName.includes('mpox')) return 'Mpox'
  if (lowerName.includes('tuberculosis')) return 'Tuberculosis'
  if (lowerName.includes('klebsiella')) return 'Klebsiella pneumoniae'
  return 'Other'
}

export function ProjectsIndexScreen() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'my-org' | 'all'>('my-org')
  const [searchQuery, setSearchQuery] = useState('')
  const queryClient = useQueryClient()

  const { data: projectsData, isLoading: projectsLoading, error: projectsError } = useQuery({
    queryKey: ['projects'],
    queryFn: fetchProjects
  })

  const { data: orgData, isLoading: orgLoading } = useQuery({
    queryKey: ['organization'],
    queryFn: fetchOrganization
  })

  const createProjectMutation = useMutation({
    mutationFn: createProject,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      setIsCreateDialogOpen(false)
    },
    onError: (error) => {
      console.error('Failed to create project:', error)
    },
  })

  const orgName = orgData?.name || 'NICD South Africa'
  const projects = projectsData ? transformProjects(projectsData.projects, orgName) : []

  const additionalDemoProjects: Project[] = [
    {
      id: 'demo_1',
      name: 'COVID-19 Genomic Surveillance Kenya',
      pathogen: 'COVID-19',
      description: 'Tracking COVID-19 variants across all counties in Kenya.',
      organization: 'KNPHI, Kenya',
      visibility: 'Public',
      hasViewerBadge: true
    },
    {
      id: 'demo_2',
      name: 'COVID-19 Variant Tracking',
      pathogen: 'COVID-19',
      description: 'Genomic surveillance of SARS-CoV-2 variants.',
      organization: orgName,
      visibility: 'Public'
    },
    {
      id: 'demo_3',
      name: 'Cross-border Malaria Genetics',
      pathogen: 'Malaria',
      description: 'A study on the genetic diversity of malaria parasites in border regions.',
      organization: orgName,
      visibility: 'Semi-private'
    },
    {
      id: 'demo_4',
      name: 'Global Mpox Surveillance',
      pathogen: 'Mpox',
      description: 'Tracking the spread and evolution of Mpox globally.',
      organization: orgName,
      visibility: 'Public'
    },
    {
      id: 'demo_5',
      name: 'Klebsiella pneumoniae Resistance Surveillance',
      pathogen: 'Klebsiella pneumoniae',
      description: 'Surveillance of carbapenem-resistant Klebsiella pneumoniae in South African hospitals.',
      organization: orgName,
      visibility: 'Public'
    },
    {
      id: 'demo_6',
      name: 'National Tuberculosis Surveillance',
      pathogen: 'Tuberculosis',
      description: 'Genomic surveillance of Mycobacterium tuberculosis in South Africa.',
      organization: orgName,
      visibility: 'Public'
    },
    {
      id: 'demo_7',
      name: 'Southern Africa Malaria Resistance',
      pathogen: 'Malaria',
      description: 'Tracking drug resistance in Malaria in Southern Africa.',
      organization: orgName,
      visibility: 'Public'
    },
    {
      id: 'demo_8',
      name: 'Tanzania Malaria Surveillance',
      pathogen: 'Malaria',
      description: 'Regional malaria genomic surveillance in Tanzania.',
      organization: orgName,
      visibility: 'Public'
    },
    {
      id: 'demo_9',
      name: 'Urban Cholera Outbreak Analysis',
      pathogen: 'Cholera',
      description: 'Analysis of cholera outbreaks in urban environments.',
      organization: orgName,
      visibility: 'Public'
    }
  ]

  const allProjects = [...projects, ...additionalDemoProjects]

  const displayedProjects = activeTab === 'my-org' 
    ? allProjects.filter(project => project.organization === orgName)
    : allProjects

  const filteredProjects = displayedProjects.filter(project => {
    if (!searchQuery.trim()) return true
    const query = searchQuery.toLowerCase()
    return project.name.toLowerCase().includes(query) || 
           project.pathogen.toLowerCase().includes(query)
  })

  const isLoading = projectsLoading || orgLoading

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="text-center py-12">
          <p className="text-gray-500">Loading projects...</p>
        </div>
      </div>
    )
  }

  if (projectsError) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="text-center py-12">
          <p className="text-red-500">Error loading projects. Please try again.</p>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">
            Projects
          </h1>
          <Button 
            onClick={() => setIsCreateDialogOpen(true)}
            className="bg-green-800 hover:bg-green-800/90 text-white w-full sm:w-auto"
          >
            <Plus className="w-4 h-4 mr-2" />
            <span className="sm:hidden">New Project</span>
            <span className="hidden sm:inline">New Project</span>
          </Button>
        </div>

        <div className="border-b border-gray-200 dark:border-gray-800 mb-6 sm:mb-8 -mx-4 px-4 sm:mx-0 sm:px-0">
          <nav className="flex space-x-6 sm:space-x-8 overflow-x-auto">
            <button 
              onClick={() => setActiveTab('my-org')}
              className={`flex-shrink-0 -mb-px inline-flex items-center justify-center whitespace-nowrap border-b-2 px-1 py-3 text-sm font-medium transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 ${
                activeTab === 'my-org' 
                  ? 'border-green-800 text-green-800 dark:border-green-600 dark:text-green-600' 
                  : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 dark:text-gray-400 dark:hover:border-gray-500 dark:hover:text-gray-300'
              }`}
            >
              <span className="truncate max-w-[200px]">{orgName}</span>
            </button>
            <button 
              onClick={() => setActiveTab('all')}
              className={`flex-shrink-0 -mb-px inline-flex items-center justify-center whitespace-nowrap border-b-2 px-1 py-3 text-sm font-medium transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 ${
                activeTab === 'all' 
                  ? 'border-green-800 text-green-800 dark:border-green-600 dark:text-green-600' 
                  : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 dark:text-gray-400 dark:hover:border-gray-500 dark:hover:text-gray-300'
              }`}
            >
              All Projects
            </button>
          </nav>
        </div>

        <div className="relative mb-6 sm:mb-8 sm:max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder={activeTab === 'my-org' ? "Search projects..." : "Search all projects..."}
            className="pl-10 w-full"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {filteredProjects.length === 0 ? (
          <div className="text-center py-12 text-gray-500 dark:text-gray-400">
            <p>No projects found.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
            {filteredProjects.map((project) => (
              <Link
                key={project.id}
                to="/projects/$id/details"
                params={{ id: project.id }}
                className="group"
              >
                <div className="rounded-xl border border-gray-200 bg-white text-gray-900 shadow-sm dark:border-gray-800 dark:bg-slate-900 dark:text-gray-50 h-full flex flex-col group-hover:border-gray-300 dark:group-hover:border-gray-700 transition-colors duration-200">
                  
                  <div className="p-4 sm:p-6">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="text-lg font-semibold leading-tight text-gray-900 dark:text-gray-50 line-clamp-2 flex-1">
                        {project.name}
                      </h3>
                      {project.hasViewerBadge && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 flex-shrink-0">
                          <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path>
                            <circle cx="12" cy="12" r="3"></circle>
                          </svg>
                          <span className="hidden xs:inline">Viewer</span>
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                      {project.pathogen}
                    </p>
                  </div>

                  {/* Description */}
                  <div className="px-4 sm:px-6 pb-4 sm:pb-6 flex-grow">
                    <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-3 min-h-[60px]">
                      {project.description || ''}
                    </p>
                  </div>

                  {/* Footer */}
                  <div className="border-t border-gray-200 dark:border-gray-800 px-4 sm:px-6 py-3 sm:py-4">
                    <div className="flex items-center justify-between gap-2">
                      {/* Organization */}
                      <div className="flex items-center gap-2 text-xs sm:text-sm text-gray-700 dark:text-gray-300 min-w-0 flex-1">
                        <Landmark className="h-4 w-4 flex-shrink-0" />
                        <span className="truncate" title={project.organization}>
                          {project.organization}
                        </span>
                      </div>
                      
                      {/* Visibility Badge */}
                      <div className="flex-shrink-0">
                        <div 
                          className={`text-xs font-medium px-2 py-1 rounded-lg inline-flex items-center gap-1.5 ${
                            project.visibility === 'Public' 
                              ? 'text-green-800 dark:text-green-300 bg-green-100 dark:bg-green-900/50'
                              : project.visibility === 'Semi-private'
                              ? 'text-blue-800 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/50'
                              : 'text-red-800 dark:text-red-300 bg-red-100 dark:bg-red-900/50'
                          }`}
                          title={`Sharing Policy: ${project.visibility}`}
                        >
                          {project.visibility === 'Public' && (
                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
                              <circle cx="12" cy="12" r="10"></circle>
                              <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"></path>
                              <path d="M2 12h20"></path>
                            </svg>
                          )}
                          {project.visibility === 'Semi-private' && (
                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
                              <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path>
                              <path d="M12 22V2"></path>
                            </svg>
                          )}
                          {project.visibility === 'Private' && (
                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
                              <rect width="18" height="11" x="3" y="11" rx="2" ry="2"></rect>
                              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                            </svg>
                          )}
                          <span className="hidden sm:inline">{project.visibility}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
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
    </>
  )
}