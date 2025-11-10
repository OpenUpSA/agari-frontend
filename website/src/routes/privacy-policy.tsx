import PrivacyPolicyPage from '@/components/landing/pages/PrivacyPolicy'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/privacy-policy')({
  component: RouteComponent,
})

function RouteComponent() {
  return <PrivacyPolicyPage/>
}
