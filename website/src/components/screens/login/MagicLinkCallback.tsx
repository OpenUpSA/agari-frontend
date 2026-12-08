import { useEffect, useState, useRef } from "react";
import { authService } from "@/services/authService";
import { useQueryClient } from '@tanstack/react-query'
import { getOnboardingSnapshot } from '@/hooks/useOnboardingStore'
import { platformApi } from '@/utils/apiClient'
import { inviteService } from '@/services/inviteService'

export function MagicLinkCallback() {
  const [status, setStatus] = useState<'idle' | 'processing' | 'error'>('processing')
  const [errorMessage, setErrorMessage] = useState<string>('')
  const hasExchangedCode = useRef(false);
  const errorTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const queryClient = useQueryClient()

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    
    if (hasExchangedCode.current) 
      return
    
    if (code) {
      const codeKey = `auth_code_used_${code}`;
      if (sessionStorage.getItem(codeKey)) 
        return
    }
    
    hasExchangedCode.current = true
    
    const handleCallback = async () => {
      if (!code) {
        setStatus('idle')
        return
      }

      setStatus('processing')

      const codeKey = `auth_code_used_${code}`;
      sessionStorage.setItem(codeKey, 'true');
      try {
        const tokenResponse = await authService.exchangeCodeForToken(code)
        
        let resolvedEmail = ''
        let shouldSkipOnboarding = false
        
        try {
          const payload = JSON.parse(atob(tokenResponse.access_token.split('.')[1]))
          resolvedEmail = payload.email || payload.preferred_username || 'User'
          localStorage.setItem('agari_login_email', resolvedEmail)
        } catch (decodeError) {
          resolvedEmail = localStorage.getItem('agari_login_email') || 'User'
        }
      
        try {
          await authService.refreshAccessToken()
        } catch (refreshError) {
          console.warn('Token refresh warning:', refreshError)
        }

        try {
          const { user } = await authService.getUserPermissions()
          if (user.accepted_terms) {
            shouldSkipOnboarding = true
          }
        } catch (error) {
          console.warn('Get user permissions warning:', error)
        }

        const onboardingSnapshot = getOnboardingSnapshot(resolvedEmail)
        const hasCompletedOnboardingLocally = onboardingSnapshot.completed === true

        let hasCompletedOnboarding = 
          hasCompletedOnboardingLocally || 
          localStorage.getItem('agari_onboarding_complete') === 'true'

        window.history.replaceState({}, document.title, window.location.pathname)
        localStorage.setItem('agari_fresh_login', 'true')

        let target = ''

        const pendingInviteStr = localStorage.getItem('agari_pending_invite')
        let acceptedInviteProjectId = null
        let acceptedInviteOrganisationId = null
        
        if (pendingInviteStr) {
          try {
            const pendingInvite = JSON.parse(pendingInviteStr)
            const { token, type } = pendingInvite
            
            if (type === 'organisation' || token.includes('organisation')) {
              const data = await inviteService.acceptOrganisationInvite(token)
              acceptedInviteOrganisationId = data.organisation_id
            } else {
              const data = await inviteService.acceptProjectInvite(token)
              acceptedInviteProjectId = data.project_id
              
              try {
                const { user } = await authService.getUserPermissions()
                const userOrgIds = user.organisation_id || []
                
                if (userOrgIds.length > 0) {
                  const organisationId = userOrgIds[0]
                  
                  const orgMembersResponse = await platformApi.listOrganisationMembers(organisationId)
                  if (orgMembersResponse.ok) {
                    const orgData = await orgMembersResponse.json()
                    const orgMembers = Array.isArray(orgData) ? orgData : orgData.members || orgData.users || []
                    
                    const existingMember = orgMembers.find((member: any) => 
                      member.user_id === user.user_id
                    )
                    
                    if (!existingMember || existingMember.role === 'agari-org-partial') {
                      try {
                        await platformApi.addMemberToOrganisation(organisationId, {
                          user_id: user.user_id,
                          email: user.email,
                          role: 'agari-org-partial',
                          redirect_uri: window.location.origin,
                          send_email: false
                        })
                      } catch (orgError) {
                        console.warn('Failed to assign org-partial role:', orgError)
                      }
                    }
                  }
                }
              } catch (error) {
                console.warn('Failed to process org-partial role assignment:', error)
              }
            }
            
            localStorage.removeItem('agari_pending_invite')
            
            try {
              await authService.refreshAccessToken()
              await authService.getUserPermissions()
            } catch (refreshError) {
              console.error('Failed to refresh permissions:', refreshError)
              throw new Error('Could not refresh permissions after accepting invite')
            }
            
            await queryClient.invalidateQueries({ queryKey: ['user-info'] })
            await queryClient.invalidateQueries({ queryKey: ['user-and-organization'] })
            await queryClient.invalidateQueries({ queryKey: ['projects', 'all'] })
            
            await Promise.all([
              queryClient.refetchQueries({ queryKey: ['user-and-organization'] }),
              queryClient.refetchQueries({ queryKey: ['projects', 'all'] })
            ])
            
            await new Promise(resolve => setTimeout(resolve, 500))
            
          } catch (inviteError) {
            console.error('Failed to accept invite:', inviteError)
            localStorage.removeItem('agari_pending_invite')
            acceptedInviteProjectId = null
            acceptedInviteOrganisationId = null
          }
        }
        
        if (!hasCompletedOnboarding && !shouldSkipOnboarding) {
          try {
            const { user } = await authService.getUserPermissions()
            if (user.user_id) {
              const userResponse = await platformApi.getUser(user.user_id)
              const userData = await userResponse.json()
              
              if (userData.name && userData.surname) {
                localStorage.setItem('agari_onboarding_complete', 'true')
                shouldSkipOnboarding = true
                hasCompletedOnboarding = true
              }
            }
          } catch (error) {
            console.warn('Failed to check user profile:', error)
          }
          
          if (!hasCompletedOnboarding) {
            if (acceptedInviteProjectId) {
              localStorage.setItem('agari_redirect_after_onboarding', `/projects/${acceptedInviteProjectId}`)
            } else if (acceptedInviteOrganisationId) {
              localStorage.setItem('agari_redirect_after_onboarding', `/projects`)
            }
            target = '/create-account'
          } else {
            if (acceptedInviteProjectId) {
              target = `/projects/${acceptedInviteProjectId}`
            } else if (acceptedInviteOrganisationId) {
              target = '/projects'
            } else {
              target = '/projects'
            }
          }
        } else {
          if (acceptedInviteProjectId) {
            target = `/projects/${acceptedInviteProjectId}`
          } else if (acceptedInviteOrganisationId) {
            target = '/projects'
          } else {
            target = '/projects'
          }
        }
        
        window.location.href = target
      } catch (error) {

        errorTimeoutRef.current = setTimeout(() => {
          setStatus('error')
          setErrorMessage(
            error instanceof Error 
              ? error.message 
              : 'Authentication failed. Please try logging in again.'
          )
        }, 1000)
      }
    }
    handleCallback()
    return () => {
      if (errorTimeoutRef.current) {
        clearTimeout(errorTimeoutRef.current)
      }
    }
  }, [queryClient])

  if (status === 'idle' || status === 'processing') {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950" />
    )
  }

  if (status === 'error') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50">
        <div className="max-w-md w-full bg-white dark:bg-gray-900 rounded-lg shadow-lg p-8 m-4">
          <div className="text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 dark:bg-red-900/20 mb-4">
              <svg 
                className="h-6 w-6 text-red-600 dark:text-red-400" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth="2" 
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </div>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-50 mb-2">
              Authentication Failed
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              {errorMessage}
            </p>
            <button
              onClick={() => {
                window.history.replaceState({}, document.title, window.location.pathname)
                window.location.reload()
              }}
              className="w-full bg-green-800 hover:bg-green-900 text-white font-medium py-2 px-4 rounded-md transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    )
  }

  return null
}