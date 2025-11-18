import React from 'react';
import { Link } from '@tanstack/react-router';
import { Pin, Crown, UserCheck, Eye, Globe, Shield, ShieldCheck, Landmark } from 'lucide-react';

type Project = {
  id: string
  name: string
  pathogen: string
  description: string
  organization: string
  privacy: 'Public' | 'Semi-private' | 'Private'
  hasViewerBadge?: boolean
  hasContributorBadge?: boolean
  hasAdminBadge?: boolean
  userRole?: 'Admin' | 'Contributor' | 'Viewer'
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
  const getPrivacyIcon = (privacy: string) => {
    switch (privacy) {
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

  const getPrivacyColors = (privacy: string) => {
    switch (privacy) {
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

  const getRoleBadge = () => {
    if (!project.userRole) return null;

    const badgeConfigs = {
      Admin: {
        icon: Crown,
        text: 'Admin',
        colors: 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-200'
      },
      Contributor: {
        icon: UserCheck,
        text: 'Contributor',
        colors: 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-200'
      },
      Viewer: {
        icon: Eye,
        text: 'Viewer',
        colors: 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-200'
      }
    };

    const config = badgeConfigs[project.userRole];
    if (!config) return null;

    const IconComponent = config.icon;

    return (
      <div className={`text-xs flex-shrink-0 font-medium px-2 py-1 rounded-lg self-start inline-flex items-center gap-1.5 ${config.colors}`}>
        <IconComponent className="h-3.5 w-3.5" />
        {config.text}
      </div>
    );
  }

  return (
    <Link
      to="/projects/$id"
      params={{ id: project.id }}
      className="group block rounded-lg cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-50 dark:focus-visible:ring-offset-slate-950 h-full"
    >
      <div className="rounded-[10.5px] border border-gray-200 bg-white text-gray-900 shadow-sm dark:border-gray-800 dark:bg-slate-900 dark:text-gray-50 h-full flex flex-col group-hover:border-gray-300 dark:group-hover:border-gray-700 transition-colors duration-200 relative">

        {/* Pin Button */}
        <button
          onClick={(e) => onTogglePin(project.id, e)}
          className={`absolute top-3 right-3 z-10 p-1 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800 transition-all ${
            isPinned ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
          title={isPinned ? 'Unpin project' : 'Pin project'}
        >
          <Pin className={`h-4 w-4 text-gray-600 dark:text-gray-400 ${isPinned ? 'fill-current' : ''}`} />
        </button>

        {/* Card Header */}
        <div className="flex flex-col space-y-1.5 p-6 pb-5">
          <div className="flex justify-between items-start gap-4">
            <div className="flex-1 min-w-0">
              <h3 className="text-[21px] font-semibold leading-none tracking-[-0.525px]">
                {project.name}
              </h3>
              <p className="mt-1 text-[12.25px] font-semibold text-gray-500 dark:text-gray-400 leading-[17.5px]">
                {project.pathogen}
              </p>
            </div>
            {getRoleBadge()}
          </div>
        </div>

        {/* Card Content */}
        <div className="px-6 pb-5 flex-grow">
          {project.description && project.description.trim() !== '' ? (
            <p className="text-[12.25px] text-gray-500 dark:text-gray-400 line-clamp-5 leading-[17.5px]">
              {project.description}
            </p>
          ) : (
            <p className="text-[12.25px] text-gray-500 dark:text-gray-400 line-clamp-5 leading-[17.5px]">
              &nbsp;
            </p>
          )}
        </div>

        {/* Card Footer */}
        <div className="flex items-center px-6 pb-6 pt-5 border-t border-gray-200 dark:border-gray-800 justify-between">
          <div className="flex items-center gap-2 text-[12.25px] leading-[17.5px] text-gray-700 dark:text-gray-300">
            <Landmark className="h-4 w-4" />
            <span className="truncate">
              {project.organization}
            </span>
          </div>
          
          <div className={`text-[10.5px] leading-[14px] font-medium px-2 py-1 rounded-[7px] inline-flex items-center gap-1.5 ${getPrivacyColors(project.privacy)}`}>
            {getPrivacyIcon(project.privacy)}
            <span className="hidden sm:inline">{project.privacy}</span>
          </div>
        </div>
      </div>
    </Link>
  )
}