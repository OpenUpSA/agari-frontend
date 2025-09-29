import { createFileRoute } from '@tanstack/react-router'
import SubmissionDetailPage from '@/components/custom/project/submissions/ProjectSubmissionsDetails'

export const Route = createFileRoute('/projects/$id/submission/$submissionId')({
  component: RouteComponent,
})

function RouteComponent() {
  const { id: projectId, submissionId } = Route.useParams()
  
  return <SubmissionDetailPage projectId={projectId} submissionId={submissionId} />
}