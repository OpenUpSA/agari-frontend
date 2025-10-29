import React, { createContext, useContext, useMemo, useState, useCallback, useEffect, type ReactNode } from 'react'
import { useOnboardingStore } from '@/hooks/useOnboardingStore'
import { authService } from '@/services/authService'
import { projectService } from '@/services/projectService'
import { folioApi } from '@/utils/apiClient'

type Role = 'Owner' | 'Organisation Admin' | 'Contributor' | 'Viewer'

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

  const fetchUserInfo = useCallback(async () => {
    if (!authService.isAuthenticated()) {
      setIsAuthenticated(false)
      return
    }
    
    setIsAuthenticated(true)
    
    try {
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('User info fetch timeout')), 2000)
      )
      
      const userInfo = await Promise.race([
        projectService.getUserInfo(),
        timeoutPromise
      ]) as any
      
      if (userInfo && userInfo.user_id) {
        const userResponse = await Promise.race([
          folioApi.getUser(userInfo.user_id),
          timeoutPromise
        ]) as Response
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
          userRole = 'Contributor'
        } else if (userInfo.roles?.includes('agari-org-viewer')) {
          userRole = 'Viewer'
        }
        
        setUser({
          id: userInfo.user_id,
          name: fullName,
          email: userInfo.email || '',
          role: userRole,
          organizationId: userInfo.organisation_id,
          organizationName: userData.organization_name || undefined
        })
      }
    } catch (error) {
      console.error('Failed to fetch user info:', error)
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
