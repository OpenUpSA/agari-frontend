import { createFileRoute } from '@tanstack/react-router'
import { EmailConfirmationHandler } from '@/components/screens/profile/EmailConfirmationHandler'

export const Route = createFileRoute('/confirm-email-change')({
  component: EmailConfirmationHandler,
})