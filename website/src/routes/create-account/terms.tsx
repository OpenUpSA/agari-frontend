import { TermsConditionsScreen } from '@/components/screens/TermsConditionsScreen'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/create-account/terms')({
  component: TermsConditionsScreen
})