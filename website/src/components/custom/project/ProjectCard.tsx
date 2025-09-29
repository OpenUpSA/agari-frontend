import React from 'react';
import { Link } from '@tanstack/react-router';
import { Pin, Crown, Globe, Shield, ShieldCheck, Landmark } from 'lucide-react';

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

interface ProjectCardProps {
  project: Project
  isPinned: boolean
  onTogglePin: (projectId: string, event: React.MouseEvent) => void
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ project, isPinned, onTogglePin }) => {
  const getVisibilityIcon = (visibility: string) => {
    switch (visibility) {
      case 'Public':
        return <Globe className="h-3.5 w-3.5" />
      case 'Private':
        return <Shield className="h-3.5 w-3.5" />
      case 'Semi-private':
        return <ShieldCheck className="h-3.5 w-3.5" />
      default:
        return <Globe className="h-3.5 w-3.5" />
    }
  }

  const getVisibilityColors = (visibility: string) => {
    switch (visibility) {
      case 'Public':
        return 'text-green-800 dark:text-green-300 bg-green-100 dark:bg-green-900/50'
      case 'Private':
        return 'text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/50'
      case 'Semi-private':
        return 'text-blue-800 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/50'
      default:
        return 'text-green-800 dark:text-green-300 bg-green-100 dark:bg-green-900/50'
    }
  }

  return (
    <Link
      to="/projects/$id"
      params={{ id: project.id }}
      className="group block rounded-xl cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:ring-offset-4 focus-visible:ring-offset-slate-50 dark:focus-visible:ring-offset-slate-950"
    >
      <div className="h-full flex flex-col rounded-xl border border-gray-200 bg-white text-gray-900 shadow-sm dark:border-gray-800 dark:bg-slate-900 dark:text-gray-50 transition-colors duration-200 group-hover:border-gray-300 dark:group-hover:border-gray-700 relative">
        
        {/* Pin Button */}
        <button
          onClick={(e) => onTogglePin(project.id, e)}
          className={`absolute top-0 right-0 z-10 h-8 w-8 rounded-full bg-transparent hover:bg-transparent dark:hover:bg-transparent transition-opacity ${
            isPinned ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
          title={isPinned ? 'Unpin project' : 'Pin project'}
        >
          <Pin className={`h-4 w-4 text-gray-800 dark:text-gray-200 ${isPinned ? 'fill-current' : ''}`} />
        </button>

        {/* Card Header */}
        <div className="flex flex-col space-y-1.5 p-6">
          <div className="flex justify-between items-start gap-4">
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-semibold leading-none tracking-tight">
                {project.name}
              </h3>
              <p className="mt-1 text-sm font-medium text-gray-500 dark:text-gray-400">
                {project.pathogen}
              </p>
            </div>
            {project.hasViewerBadge && (
              <div className="text-xs flex-shrink-0 font-medium px-2 py-1 rounded-lg self-start inline-flex items-center gap-1.5 bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300">
                <Crown className="h-3.5 w-3.5 text-slate-500" />
                Viewer
              </div>
            )}
          </div>
        </div>

        {/* Card Content */}
        <div className="flex-grow p-6 pt-0">
          <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-3">
            {project.description}
          </p>
        </div>

        {/* Card Footer */}
        <div className="border-t border-gray-200 dark:border-gray-800 pt-4 flex items-center p-6 pt-0 justify-between">
          <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
            <Landmark className="h-4 w-4" />
            <span className="truncate">
              {project.organization === 'NICD' ? 'NICD South Africa' : project.organization}
            </span>
          </div>
          
          <div className={`text-xs font-medium px-2 py-1 rounded-lg inline-flex items-center gap-1.5 ${getVisibilityColors(project.visibility)}`}>
            {getVisibilityIcon(project.visibility)}
            <span className="hidden sm:inline">{project.visibility}</span>
          </div>
        </div>
      </div>
    </Link>
  )
}