import React, { createContext, useContext, useMemo, useState, type ReactNode } from 'react'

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
  logout: () => void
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

  const logout = () => {
    setUser(null)
    setIsAuthenticated(false)
    
    // Clear any stored authentication tokens
    localStorage.removeItem('authToken')
    localStorage.removeItem('refreshToken')
    sessionStorage.removeItem('authToken')
    sessionStorage.removeItem('refreshToken')
    
    // Clear any other auth-related data
    localStorage.removeItem('user')
    sessionStorage.removeItem('user')
    
    // Redirect to login page or home
    window.location.href = '/login'
    
  }

  const value = useMemo(
    () => ({
      currentUser: user,
      isAuthenticated,
      logout,
    }),
    [user, isAuthenticated],
  )

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>
}

export function useUser() {
  const ctx = useContext(UserContext)
  if (!ctx) throw new Error('useUser must be used within UserProvider')
  return ctx
}
