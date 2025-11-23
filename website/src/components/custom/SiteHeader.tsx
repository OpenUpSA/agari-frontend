import React, { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Avatar } from '@/components/ui/avatar'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { ChevronDown, Settings, User, LogOut, Laptop, Moon, Sun, Menu } from 'lucide-react'
import { Link, useNavigate, useRouter, useRouterState } from '@tanstack/react-router'
import { useUser } from '@/components/providers/UserProvider'
import { Logo } from '@/components/custom/Logo'
import { useUserPrefs } from '@/hooks/useUserPrefs'
import path from 'path'

const pathogenLinks: Record<string, string> = {
  Mpox: '/pathogen/mpox',
  Klebsiella: '/pathogen/klebsiella',
  Cholera: '/pathogen/cholera',
  'Covid 19': '/pathogen/covid-19',
  'Malaria Human': '/pathogen/malaria-human',
  'Malaria Vector': '/pathogen/malaria-vector',
}
const pathogenItems = Object.keys(pathogenLinks)

export function SiteHeader({ sticky = true }: { sticky?: boolean }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false)
  const { currentUser, logout } = useUser()
  const navigate = useNavigate()
  const router = useRouter()
  const routerState = useRouterState()
  const pathname = routerState.location.pathname
  const { preference, setPreference } = useUserPrefs()

  const [isPathogenRoute, setIsPathogenRoute] = useState(pathname.startsWith('/pathogen/'))
  const [isProjectsRoute, setIsProjectsRoute] = useState(pathname === '/projects')
  const [isDashboardRoute, setIsDashboardRoute] = useState(pathname === '/dashboard')
  const [isGuidesRoute, setIsGuidesRoute] = useState(pathname.startsWith('/guides'))

  useEffect(() => {
    setIsPathogenRoute(pathname.startsWith('/pathogen/'))
    setIsProjectsRoute(pathname === '/projects')
    setIsDashboardRoute(pathname === '/dashboard')
    setIsGuidesRoute(pathname.startsWith('/guides'))
  }, [pathname])

  const canSeeSettings = 
  currentUser?.role === 'Owner' || 
  currentUser?.role === 'Organisation Admin'

  React.useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 640) setIsMobileMenuOpen(false)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const handleNav = (to: string) => {
    navigate({ to })
    setIsMobileMenuOpen(false)
  }

  const handleThemeChange = (theme: 'light' | 'dark' | 'system') => setPreference(theme)

  const themeButtonClass = (target: 'light' | 'dark' | 'system') =>
    `inline-flex items-center rounded-md text-sm font-medium transition-colors h-9 px-3 w-full flex justify-center ${
      preference === target
        ? 'bg-slate-100 text-gray-900 dark:bg-slate-800 dark:text-gray-50'
        : 'text-gray-700 dark:text-gray-400 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-gray-50'
    }`

  const tabClass = (active?:boolean) => `flex items-center px-2 py-2 min-h-10 rounded-md text-zinc-950 dark:text-zinc-50 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${active ? 'bg-gray-100 dark:bg-gray-800' : ''}`

  return (
    <header className={`${sticky ? 'sticky ' : ''}top-0 z-50 w-full border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-slate-900`}>
      <div className="max-w-[1440px] mx-auto px-6">
        <div className="flex items-center justify-between py-3">
          <div className="flex items-center gap-6">
          <Link to="/" aria-label="Homepage">
            <Logo />
          </Link>

            <div className="flex gap-1">
              <Link to="/dashboard">
                <button className={tabClass(isDashboardRoute)}>
                  <div className="flex items-center px-1">
                    <span className="text-sm font-medium">Dashboard</span>
                  </div>
                </button>
              </Link>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className={tabClass(isPathogenRoute)}>
                    <div className="flex items-center px-1">
                      <span className="text-sm font-medium ">Pathogens</span>
                    </div>
                    <ChevronDown className="w-3 h-3 ml-1" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  {pathogenItems.map(item => (
                    <DropdownMenuItem key={item} onSelect={() => handleNav(pathogenLinks[item])}>
                      {item}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              {currentUser && (
                <Link to="/projects">
                  <button
                    className={tabClass(isProjectsRoute)}
                  >
                    <div className="flex items-center px-1">
                      <span className="text-sm font-medium">Projects</span>
                    </div>
                  </button>
                </Link>
              )}
              <Link to="/guides">
                <button
                  className={tabClass(isGuidesRoute)}
                >
                  <div className="flex items-center px-1">
                    <span className="text-sm font-medium text-green-600">Guides</span>
                  </div>
                </button>
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {currentUser ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="relative w-8 h-8 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center hover:bg-gray-100 hover:dark:bg-gray-900 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:ring-offset-2">
                    <span className="text-sm text-zinc-500 dark:text-zinc-300">
                      {currentUser?.name
                        ? currentUser.name
                            .split(' ')
                            .map(n => n[0])
                            .join('')
                            .slice(0, 2)
                            .toUpperCase()
                        : ''}
                    </span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-[8rem]">
                  <div className="p-1">
                    <div className="flex items-center space-x-1 rounded-md bg-gray-200 dark:bg-gray-700 p-1">
                      <button
                        onMouseDown={e => {
                          e.preventDefault()
                          e.stopPropagation()
                          handleThemeChange('light')
                        }}
                        className={themeButtonClass('light')}
                        aria-label="Set light theme"
                      >
                        <Sun className="h-4 w-4" />
                      </button>
                      <button
                        onMouseDown={e => {
                          e.preventDefault()
                          e.stopPropagation()
                          handleThemeChange('dark')
                        }}
                        className={themeButtonClass('dark')}
                        aria-label="Set dark theme"
                      >
                        <Moon className="h-4 w-4" />
                      </button>
                      <button
                        onMouseDown={e => {
                          e.preventDefault()
                          e.stopPropagation()
                          handleThemeChange('system')
                        }}
                        className={themeButtonClass('system')}
                        aria-label="Set system theme"
                      >
                        <Laptop className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <DropdownMenuItem onSelect={() => handleNav('/profile')}>
                    <User className="mr-1 h-4 w-4" />
                    Profile
                  </DropdownMenuItem>
                  {canSeeSettings && (
                    <DropdownMenuItem onSelect={() => handleNav('/settings/organization')}>
                      <Settings className="mr-1 h-4 w-4" />
                      Settings
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => handleNav('/terms-of-service')}>Terms of Service</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => handleNav('/privacy-policy')}>Privacy Policy</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={logout}>
                    <LogOut className="mr-1 h-4 w-4" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center justify-center min-w-[80px] px-3 py-2 rounded-md bg-zinc-100 text-sm font-medium text-green-600 hover:bg-zinc-200 transition-colors"
              >
                Sign in
              </Link>
            )}

            <div className="sm:hidden">
              <Button
                onClick={() => setIsMobileMenuOpen(o => !o)}
                variant="ghost"
                size="icon"
                aria-label="Open menu"
              >
                <Menu className="h-6 w-6" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {isMobileMenuOpen && (
        <nav className="sm:hidden border-t border-gray-200 dark:border-gray-800" id="mobile-menu">
          <div className="px-2 pt-2 pb-3 space-y-1">
            <Link
              to="/dashboard"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`block rounded-md px-3 py-2 text-base font-medium ${
                isDashboardRoute
                  ? 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-50'
                  : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100/80 dark:hover:bg-gray-800/80'
              }`}
            >
              Dashboard
            </Link>
            
            <div className="text-sm font-semibold text-gray-500 dark:text-gray-400 px-3 py-2">
              Pathogens
            </div>
            {pathogenItems.map(item => {
              const href = pathogenLinks[item]
              const active = pathname === href
              return (
                <Link
                  key={item}
                  to={href as any}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`block rounded-md px-3 py-2 text-base font-medium ${
                    active
                      ? 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-50'
                      : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100/80 dark:hover:bg-gray-800/80'
                  }`}
                >
                  {item}
                </Link>
              )
            })}
            <div className="text-sm font-semibold text-gray-500 dark:text-gray-400 px-3 py-2 pt-4">
              Other
            </div>
            {currentUser && (
              <Link
                to="/projects"
                onClick={() => setIsMobileMenuOpen(false)}
                className={`block rounded-md px-3 py-2 text-base font-medium ${
                  isProjectsRoute
                    ? 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-50'
                    : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100/80 dark:hover:bg-gray-800/80'
                }`}
              >
                Projects
              </Link>
            )}
            <Link
              to="/guides"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`block rounded-md px-3 py-2 text-base font-medium ${
                isGuidesRoute
                  ? 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-50'
                  : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100/80 dark:hover:bg-gray-800/80'
              }`}
            >
              Guides
            </Link>
          </div>
        </nav>
      )}
    </header>
  )
}