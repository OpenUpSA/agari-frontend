import { createFileRoute } from '@tanstack/react-router'
import { SettingsMembersScreen } from '@/components/screens/settings/SettingsMembersScreen'

export const Route = createFileRoute('/settings/members')({
  component: SettingsMembersScreen,
})