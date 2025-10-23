import React, { createContext, useContext, useMemo, useState, useCallback, useEffect, type ReactNode } from 'react'
import { useOnboardingStore } from '@/hooks/useOnboardingStore'
import { authService } from '@/services/authService'
import { projectService } from '@/services/projectService'
import { folioApi } from '@/utils/apiClient'

type Role = 'Owner' | 'Admin' | 'Member' | 'Viewer'
type RoleType = 'all_projects' | 'project'

export interface User {
  id: string
  name: string
  email: string
  role: Role
  roleType: RoleType
}

interface UserContextValue {
  currentUser: User | null
  isAuthenticated: boolean
  logout: () => Promise<void>
}

const UserContext = createContext<UserContextValue | null>(null)

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(true)
  const { profile, isReady } = useOnboardingStore()
  const { firstName, surname, email: profileEmail } = profile
  const onboardingName = [firstName, surname].filter(Boolean).join(' ').trim()
  const onboardingEmail = profileEmail?.trim() || ''

  useEffect(() => {
    const fetchUserInfo = async () => {
      try {
        const userInfo = await projectService.getUserInfo()
        if (userInfo && userInfo.user_id) {
          const userResponse = await folioApi.getUser(userInfo.user_id)
          const userData = await userResponse.json()

          const fullName = [userData.name, userData.surname].filter(Boolean).join(' ').trim() || 
                          userInfo.username || 
                          userInfo.email?.split('@')[0] || 
                          'User'
          
          setUser({
            id: userInfo.user_id,
            name: fullName,
            email: userInfo.email || '',
            role: userInfo.roles?.includes('agari-org-owner') ? 'Owner' : 
                  userInfo.roles?.includes('system-admin') ? 'Admin' : 'Member',
            roleType: 'all_projects',
          })
        }
      } catch (error) {
        console.error('Failed to fetch user info:', error)
      }
    }
    fetchUserInfo()
  }, [])

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } catch (error) {
    }
    localStorage.removeItem('user')
    sessionStorage.removeItem('user')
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
    }),
    [user, onboardingName, onboardingEmail, isAuthenticated, logout, isReady],
  )

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>
}

export function useUser() {
  const ctx = useContext(UserContext)
  if (!ctx) throw new Error('useUser must be used within UserProvider')
  return ctx
}
