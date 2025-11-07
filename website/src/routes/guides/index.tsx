import GuidesPage from '@/components/landing/pages/Guides'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/guides/')({
  component: RouteComponent,
})

function RouteComponent() {
  return <GuidesPage/>
}
