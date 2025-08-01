import { LoginScreen } from '@/components/screens/LoginScreen'
import { createFileRoute, Link } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  component: LoginScreen
})
