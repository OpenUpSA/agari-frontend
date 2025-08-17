import { createFileRoute } from '@tanstack/react-router'
import { useUser } from '@/components/providers/UserProvider'

function ProfilePage() {
  const { currentUser } = useUser()
  return (
    <div className="container mx-auto px-4 sm:px-2 lg:px-8 py-6">
      <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50">Profile</h1>
      <div className="mt-6 space-y-2 text-sm text-gray-700 dark:text-gray-200">
        <div><span className="text-gray-500 dark:text-gray-400">Name:</span> {currentUser.name}</div>
        <div><span className="text-gray-500 dark:text-gray-400">Email:</span> {currentUser.email}</div>
        <div><span className="text-gray-500 dark:text-gray-400">Role:</span> {currentUser.role}</div>
        <div><span className="text-gray-500 dark:text-gray-400">Scope:</span> {currentUser.roleType}</div>
      </div>
    </div>
  )
}

export const Route = createFileRoute('/profile')({
  component: ProfilePage,
})
