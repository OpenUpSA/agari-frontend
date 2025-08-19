import { AccessDeniedNotice } from '@/components/custom/AccessDeniedNotice'

export function SettingsAccessDeniedScreen() {
  return (
    <AccessDeniedNotice
      title="Settings"
      message="You don't have permission to view Settings."
    />
  )
}