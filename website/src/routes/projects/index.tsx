import { createFileRoute } from '@tanstack/react-router'
import { ProjectsIndexScreen } from '@/components/screens/projects/ProjectsIndexScreen'

export const Route = createFileRoute('/projects/')({
  component: ProjectsIndexScreen,
})