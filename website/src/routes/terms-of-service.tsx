import TermsOfServicePage from '@/components/landing/pages/TermsOfService'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/terms-of-service')({
  component: RouteComponent,
})

function RouteComponent() {
  return <TermsOfServicePage/>
}
