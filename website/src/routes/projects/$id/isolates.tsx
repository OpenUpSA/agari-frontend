import { createFileRoute, useParams } from '@tanstack/react-router'
import { PathogenPanel } from '@/components/custom/project/PathogenPanel'

function ProjectIsolatesRoute() {
  const { id } = useParams({ from: '/projects/$id/isolates' })
  
  return (
    <div className="py-2">
      <PathogenPanel 
        pathogenSlug={id}
        rows={[]} 
        loading={false} 
      />
    </div>
  )
}

export const Route = createFileRoute('/projects/$id/isolates')({
  component: ProjectIsolatesRoute,
})