import React, { createContext, useContext, useMemo, useState, useCallback, useEffect, type ReactNode } from 'react'
import { useOnboardingStore } from '@/hooks/useOnboardingStore'
import { authService } from '@/services/authService'
import { projectService } from '@/services/projectService'
import { platformApi } from '@/utils/apiClient'
import { useTokenManager } from '@/hooks/useTokenManager'

type Role = 'Owner' | 'Organisation Admin' | 'Organisation Contributor' | 'Organisation Viewer' | 'Contributor' | 'Viewer'

export interface User {
  id: string
  name: string
  email: string
  role?: Role
  organizationId?: string[]
  organizationName?: string
}

interface UserContextValue {
  currentUser: User | null
  isAuthenticated: boolean
  logout: () => Promise<void>
  refetchUser: () => Promise<void>
}

const UserContext = createContext<UserContextValue | null>(null)

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const { profile, isReady } = useOnboardingStore()
  const { firstName, surname, email: profileEmail } = profile
  const onboardingName = [firstName, surname].filter(Boolean).join(' ').trim()
  const onboardingEmail = profileEmail?.trim() || ''

  useTokenManager()

  const fetchUserInfo = useCallback(async () => {
    if (!authService.isAuthenticated()) {
      setIsAuthenticated(false)
      setUser(null)
      return
    }
    
    const isFreshLogin = localStorage.getItem('agari_fresh_login') === 'true'
    if (isFreshLogin) {
      await new Promise(resolve => setTimeout(resolve, 500))
    }
    
    setIsAuthenticated(true)
    
    const fetchWithTimeoutAndRetry = async (
      fetchFn: () => Promise<any>,
      timeoutMs = 25000,
      maxRetries = 3,
      retryDelay = 2000
    ) => {
      let lastError: Error | null = null
      
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error(`Request timeout after ${timeoutMs}ms (attempt ${attempt}/${maxRetries})`)), timeoutMs)
          )
          
          const result = await Promise.race([fetchFn(), timeoutPromise])
          return result
        } catch (error) {
          lastError = error as Error
          
          if (error instanceof Error) {
            const errorMessage = error.message.toLowerCase()
            if (errorMessage.includes('401') || 
                errorMessage.includes('403') || 
                errorMessage.includes('unauthorized') ||
                errorMessage.includes('forbidden')) {

              if (isFreshLogin && attempt < maxRetries) {
                console.warn(`Auth error during fresh login, attempt ${attempt}, retrying...`)
                await new Promise(resolve => setTimeout(resolve, retryDelay * 2))
                continue
              }
              throw error
            }
          }
          
          if (attempt < maxRetries) {
            console.warn(`User info fetch attempt ${attempt} failed, retrying in ${retryDelay * attempt}ms...`, error)
            await new Promise(resolve => setTimeout(resolve, retryDelay * attempt))
          }
        }
      }
      
      throw lastError || new Error('All retry attempts failed')
    }
    
    try {
      const userInfo = await fetchWithTimeoutAndRetry(
        () => projectService.getUserInfo(),
        25000,
        3,
        2000
      )
      
      if (userInfo && userInfo.user_id) {
        const userResponse = await fetchWithTimeoutAndRetry(
          () => platformApi.getUser(userInfo.user_id),
          20000,
          3,
          2000
        )
        
        const userData = await userResponse.json()

        const fullName = [userData.name, userData.surname].filter(Boolean).join(' ').trim() || 
                        userInfo.username || 
                        userInfo.email?.split('@')[0] || 
                        'User'
        
        let userRole: Role | undefined = undefined
        
        if (userInfo.roles?.includes('agari-org-owner')) {
          userRole = 'Owner'
        } else if (userInfo.roles?.includes('agari-org-admin')) {
          userRole = 'Organisation Admin'
        } else if (userInfo.roles?.includes('agari-org-contributor')) {
          userRole = 'Organisation Contributor'
        } else if (userInfo.roles?.includes('agari-org-viewer')) {
          userRole = 'Organisation Viewer'
        }
        
        setUser({
          id: userInfo.user_id,
          name: fullName,
          email: userInfo.email || '',
          role: userRole,
          organizationId: userInfo.organisation_id,
          organizationName: userData.organization_name || undefined
        })

        if (isFreshLogin) {
          setTimeout(() => {
            window.dispatchEvent(new CustomEvent('user-info-loaded'))
          }, 100)
        }
      }
    } catch (error) {
      console.error('Failed to fetch user info:', error)
      if (error instanceof Error) {
        const errorMessage = error.message.toLowerCase()
        if (errorMessage.includes('401') || 
            errorMessage.includes('unauthorized') ||
            errorMessage.includes('session expired')) {
          console.warn('Authentication error detected, user may need to re-login')
        
          if (!isFreshLogin) {
            setIsAuthenticated(false)
            setUser(null)
          }
        }
      }
    }
  }, [])

  useEffect(() => {
    fetchUserInfo()
  }, [fetchUserInfo])

  useEffect(() => {
    const handleRefetch = () => {
      fetchUserInfo()
    }
    
    window.addEventListener('refetch-user', handleRefetch)
    return () => window.removeEventListener('refetch-user', handleRefetch)
  }, [fetchUserInfo])

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } catch (error) {
      console.error('Logout error:', error)
    }
    
    localStorage.removeItem('user')
    sessionStorage.removeItem('user')
    localStorage.removeItem('agari_login_email')
    localStorage.removeItem('agari_fresh_login')
    localStorage.removeItem('agari_redirect_after_onboarding')
    localStorage.removeItem('agari_onboarding_complete')
    localStorage.removeItem('magic_link_waiting')
    localStorage.removeItem('magic_link_waiting_timestamp')
    
    window.location.href = '/'
  }, [])

  const value = useMemo(
    () => ({
      currentUser: user
        ? {
            ...user,
            name: isReady && onboardingName ? onboardingName : user.name,
            email: isReady && onboardingEmail ? onboardingEmail : user.email,
          }
        : null,
      isAuthenticated,
      logout,
      refetchUser: fetchUserInfo,
    }),
    [user, onboardingName, onboardingEmail, isAuthenticated, logout, isReady, fetchUserInfo],
  )

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>
}

export function useUser() {
  const ctx = useContext(UserContext)
  if (!ctx) throw new Error('useUser must be used within UserProvider')
  return ctx
}

