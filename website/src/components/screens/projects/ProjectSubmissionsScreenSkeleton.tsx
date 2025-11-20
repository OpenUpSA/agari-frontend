import * as React from 'react'
import { ProjectSubmissionsPanelSkeleton } from '@/components/custom/project/ProjectSubmissionsPanelSkeleton'

export const ProjectSubmissionsScreenSkeleton: React.FC = () => {
  return (
    <div className="py-1">
      <ProjectSubmissionsPanelSkeleton />
    </div>
  )
}
