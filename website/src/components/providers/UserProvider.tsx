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
  currentUser: User
  isAuthenticated: boolean
  logout: () => void
}

const UserContext = createContext<UserContextValue | null>(null)

export function UserProvider({ children }: { children: ReactNode }) {
  const [user] = useState<User>({
    id: 'owner-1',
    name: 'Owner User',
    email: 'owner@example.com',
    role: 'Owner',
    roleType: 'all_projects',
  })

  const value = useMemo(
    () => ({
      currentUser: user,
      isAuthenticated: true,
      logout: () => {
        // no-op placeholder
        // could clear localStorage and navigate to '/'
      },
    }),
    [user],
  )

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>
}

export function useUser() {
  const ctx = useContext(UserContext)
  if (!ctx) throw new Error('useUser must be used within UserProvider')
  return ctx
}
