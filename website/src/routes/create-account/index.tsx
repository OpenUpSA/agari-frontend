import { CreateAccountScreen } from '@/components/screens/CreateAccountScreen'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/create-account/')({
  component: CreateAccountScreen
})
