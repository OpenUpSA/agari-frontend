import { createFileRoute } from '@tanstack/react-router'
import { SettingsOrganizationScreen } from '@/components/screens/settings/SettingsOrganizationScreen'

export const Route = createFileRoute('/settings/organization')({
  component: SettingsOrganizationScreen,
})