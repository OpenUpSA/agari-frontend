import { useEffect, useState, useRef } from "react";
import { authService } from "@/services/authService";
import { Spinner } from "@/components/custom";
import { getOnboardingSnapshot } from "@/hooks/useOnboardingStore"

export function MagicLinkCallback() {
  const [status, setStatus] = useState<'idle' | 'processing' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState<string>('')
  const hasExchangedCode = useRef(false);

  const loggingMessage = 'Logging you in...'
  const [infoMessage, setInfoMessage] = useState(loggingMessage)

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    
    if (code)
      setStatus('processing')
    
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

      // setInfoMessage(loggingMessage)
      setStatus('processing')

      const codeKey = `auth_code_used_${code}`;
      sessionStorage.setItem(codeKey, 'true');
      try {
        let resolvedEmail = ''
        let projectRole = ''
        let projectId = ''
        const tokenResponse = await authService.exchangeCodeForToken(code)
        try {
          const payload = JSON.parse(atob(tokenResponse.access_token.split('.')[1]))
          resolvedEmail = payload.email || payload.preferred_username || 'User'
          localStorage.setItem('agari_login_email', resolvedEmail)
        } catch (decodeError) {
          console.warn('Could not decode token for email:', decodeError)
          resolvedEmail = localStorage.getItem('agari_login_email') || 'User'
          localStorage.setItem('agari_login_email', resolvedEmail)
        }

        window.history.replaceState({}, document.title, window.location.pathname)
        localStorage.setItem('agari_fresh_login', 'true')

        const onboarding = getOnboardingSnapshot(resolvedEmail)
        let target = ''
        
        if (onboarding.progress.completed) {
          try {
            const permissionsData = await authService.getUserPermissions()
            const projectAttributes = permissionsData.user.attributes
 
            const adminProjects = projectAttributes['project-admin'] || []
            const contributorProjects = projectAttributes['project-contributor'] || []
            const viewerProjects = projectAttributes['project-viewer'] || []
            
            const allProjects = [...new Set([...adminProjects, ...contributorProjects, ...viewerProjects])]
            
            if (allProjects.length === 1) {
              const singleProjectId = allProjects[0]
              
              if (adminProjects.includes(singleProjectId)) {
                target = `/projects/${singleProjectId}/settings`
              } else if (contributorProjects.includes(singleProjectId)) {
                target = `/projects/${singleProjectId}/submissions`
              } else if (viewerProjects.includes(singleProjectId)) {
                target = `/projects/${singleProjectId}/isolates`
              } else {
                target = '/projects'
              }
            } else {
              target = '/projects'
            }
          } catch (error) {
            console.warn('Failed to fetch permissions for redirect, defaulting to /projects:', error)
            target = '/projects'
          }
        } else {
          try {
            const permissionsData = await authService.getUserPermissions()
            const projectAttributes = permissionsData.user.attributes
            
            const adminProjects = projectAttributes['project-admin'] || []
            const contributorProjects = projectAttributes['project-contributor'] || []
            const viewerProjects = projectAttributes['project-viewer'] || []
            const allProjects = [...new Set([...adminProjects, ...contributorProjects, ...viewerProjects])]
            
            if (allProjects.length === 1) {
              const singleProjectId = allProjects[0]
              localStorage.setItem('agari_invited_project_id', singleProjectId)
              
              if (adminProjects.includes(singleProjectId)) {
                localStorage.setItem('agari_invited_project_role', 'project-admin')
              } else if (contributorProjects.includes(singleProjectId)) {
                localStorage.setItem('agari_invited_project_role', 'project-contributor')
              } else if (viewerProjects.includes(singleProjectId)) {
                localStorage.setItem('agari_invited_project_role', 'project-viewer')
              }
            }
          } catch (error) {
            console.warn('Failed to fetch permissions for storing project info:', error)
          }
          
          target = onboarding.progress.termsStarted ? '/create-account/terms' : '/create-account'
        }
        
        window.location.href = target
      } catch (error) {
        console.error('Magic link callback error:', error)
        setStatus('error')
        setErrorMessage(
          error instanceof Error 
            ? error.message 
            : 'Authentication failed. Please try logging in again.'
        )
      }
    }
    handleCallback()
  }, [])

  if (status === 'idle') {
    return null
  }

  if (status === 'error') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 m-4">
          <div className="text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
              <svg 
                className="h-6 w-6 text-red-600" 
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
            <h2 className="text-2xl font-semibold text-gray-900 mb-2">
              Authentication Failed
            </h2>
            <p className="text-gray-600 mb-6">
              {errorMessage}
            </p>
            <button
              onClick={() => {
                window.history.replaceState({}, document.title, window.location.pathname)
                window.location.reload()
              }}
              className="w-full bg-green-800 hover:bg-green-800/90 text-white font-medium py-2 px-4 rounded-md"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50">
      <div className="bg-white rounded-lg shadow-lg p-8 text-center space-y-4">
        <Spinner size="lg" />
        <p className="text-sm text-gray-600">{infoMessage}</p>
      </div>
    </div>
  )
}
