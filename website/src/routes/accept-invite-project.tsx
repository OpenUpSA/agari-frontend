import { createFileRoute, useNavigate, useSearch } from '@tanstack/react-router'
import { useEffect, useState, useRef } from 'react'
import { platformApi } from '@/utils/apiClient'
import { authService } from '@/services/authService'
import { Logo } from '@/components/custom/Logo'
import { useQueryClient } from '@tanstack/react-query'

export const Route = createFileRoute('/accept-invite-project')({
  component: AcceptInviteScreen,
  validateSearch: (search: Record<string, unknown>) => {
    return {
      userid: (search.userid as string) || undefined,
      token: (search.token as string) || undefined,
    }
  },
})

function AcceptInviteScreen() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const search = useSearch({ from: '/accept-invite-project' }) as { userid?: string; token?: string }
  const [error, setError] = useState<string | null>(null)
  const errorTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    const handleInvite = async () => {
      try {
        const { userid, token } = search
    
        if (!userid || !token) {
          errorTimeoutRef.current = setTimeout(() => {
            setError('Invalid invite link. Missing required parameters.')
          }, 1000)
          return
        }
    
        const data = await platformApi.acceptProjectInvite(token)
        
        if (data.access_token) {
          authService.storeAccessToken(data.access_token)
          
          if (data.refresh_token) {
            localStorage.setItem('agari_refresh_token', data.refresh_token)
          }
        }
        
        queryClient.clear()
        
        const projectId = data.project_id
        const userId = data.user_id

        let needsOnboarding = true
        
        try {
          const userResponse = await platformApi.getUser(userId)
          const userData = await userResponse.json()
          
          needsOnboarding = !(userData.name && userData.surname)
          
          if (!needsOnboarding) {
            localStorage.setItem('agari_onboarding_complete', 'true')
          }
        } catch (userError) {
          console.error('Failed to fetch user profile:', userError)
          needsOnboarding = true
        }
        
        if (needsOnboarding) {
          if (projectId) {
            localStorage.setItem('agari_redirect_after_onboarding', `/projects/${projectId}`)
          }
          navigate({ to: '/create-account' })
        } else {
          setTimeout(() => {
            try {
              window.dispatchEvent(new CustomEvent('project-invite-accepted'));
            } catch (error) {
              console.warn('Failed to dispatch project-invite-accepted event:', error);
            }
          }, 100);
          
          if (projectId) {
            window.location.href = `/projects/${projectId}?t=${Date.now()}`
          } else {
            window.location.href = `/projects?t=${Date.now()}`
          }
        }
      } catch (err) {
        errorTimeoutRef.current = setTimeout(() => {
          setError('Failed to accept invitation. The link may be invalid or expired.')
        }, 1000)
      }
    }

    handleInvite()

    return () => {
      if (errorTimeoutRef.current) {
        clearTimeout(errorTimeoutRef.current)
      }
    }
  }, [search, navigate, queryClient])

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 dark:bg-gray-900 px-4">
        <div className="w-full max-w-md space-y-8 text-center">
          <Logo className="mx-auto h-12 w-auto" />
          <div className="rounded-lg border border-red-200 bg-red-50 p-6 dark:border-red-900/50 dark:bg-red-950/30">
            <svg
              className="mx-auto h-12 w-12 text-red-600 dark:text-red-400"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
              />
            </svg>
            <h2 className="mt-4 text-lg font-semibold text-gray-900 dark:text-gray-100">
              Invitation Error
            </h2>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{error}</p>
            <button
              onClick={() => navigate({ to: '/' })}
              className="mt-6 inline-flex items-center justify-center rounded-md bg-green-800 px-4 py-2 text-sm font-medium text-white hover:bg-green-800/90 focus:outline-none focus:ring-2 focus:ring-green-800 focus:ring-offset-2"
            >
              Return to Home
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900" />
  )
}