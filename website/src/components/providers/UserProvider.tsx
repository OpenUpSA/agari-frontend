import React, { createContext, useContext, useMemo, useState, useCallback, type ReactNode } from 'react'
import { useOnboardingStore } from '@/hooks/useOnboardingStore'
import { authService } from '@/services/authService'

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
  const [user, setUser] = useState<User | null>({
    id: 'owner-1',
    name: 'Owner User',
    email: 'owner@example.com',
    role: 'Owner',
    roleType: 'all_projects',
  })

  const [isAuthenticated, setIsAuthenticated] = useState(true)
  const { profile, isReady } = useOnboardingStore()
  const { firstName, surname, email: profileEmail } = profile
  const onboardingName = [firstName, surname].filter(Boolean).join(' ').trim()
  const onboardingEmail = profileEmail?.trim() || ''

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } catch (error) {
    }
    localStorage.removeItem('user')
    sessionStorage.removeItem('user')
    
    // Redirect to login page or home
    window.location.href = '/'
  }, [])

  const value = useMemo(
    () => ({
      currentUser: user
        ? {
            ...user,
            name: isReady ? onboardingName || user.name : '',
            email: isReady ? onboardingEmail || user.email : '',
          }
        : null,
      isAuthenticated,
      logout,
    }),
    [user, onboardingName, onboardingEmail, isAuthenticated, logout],
  )

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>
}

export function useUser() {
  const ctx = useContext(UserContext)
  if (!ctx) throw new Error('useUser must be used within UserProvider')
  return ctx
}
