import { createFileRoute } from '@tanstack/react-router'
import { PathogenScreen } from '@/components/screens/pathogen/PathogenScreen'

function PathogenRoute() {
  const { pathogenSlug } = Route.useParams()
  return <PathogenScreen pathogenSlug={pathogenSlug} />
}

export const Route = createFileRoute('/pathogen/$pathogenSlug')({
  component: PathogenRoute,
})
