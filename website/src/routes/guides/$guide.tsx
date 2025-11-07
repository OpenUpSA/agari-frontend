import { guideRoutes } from '@/components/landing/guides'
import { createFileRoute } from '@tanstack/react-router'
import { Fragment } from 'react/jsx-runtime'

export const Route = createFileRoute('/guides/$guide')({
  component: RouteComponent,
})

function RouteComponent() {
  const { guide } = Route.useParams()
  const Component = guideRoutes[guide] || Fragment
  return <Component/>
}
