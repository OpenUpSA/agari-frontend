import { createFileRoute } from '@tanstack/react-router'
import { ProfileScreen } from '@/components/screens/profile/ProfileScreen'

export const Route = createFileRoute('/profile')({
  component: ProfileScreen,
})
