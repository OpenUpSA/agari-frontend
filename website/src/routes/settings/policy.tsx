import { createFileRoute } from '@tanstack/react-router'
import { SettingsPolicyScreen } from '@/components/screens/settings/SettingsPolicyScreen'

export const Route = createFileRoute('/settings/policy')({
  component: SettingsPolicyScreen,
})