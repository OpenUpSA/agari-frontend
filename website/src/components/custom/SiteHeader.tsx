import React, { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Avatar } from '@/components/ui/avatar'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { ChevronDown, Settings, User, LogOut, Laptop, Moon, Sun, Menu } from 'lucide-react'
import { Link, useNavigate, useRouter, useRouterState } from '@tanstack/react-router'
import { useUser } from '@/components/providers/UserProvider'
import { Logo } from '@/components/custom/Logo'
import { AfCDCLogo } from '@/components/custom/AfCDCLogo'
import { useUserPrefs } from '@/hooks/useUserPrefs'
import { useQuery } from '@tanstack/react-query'
import { pathogenService } from '@/services/pathogenService'
import { pathogenSlug } from '@/utils/pathogenSlug'

export function SiteHeader({ sticky = true }: { sticky?: boolean }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false)
  const { currentUser, logout } = useUser()
  const navigate = useNavigate()
  const router = useRouter()
  const routerState = useRouterState()
  const pathname = routerState.location.pathname
  const { preference, setPreference } = useUserPrefs()

  const pathogensQuery = useQuery({
    queryKey: ['pathogens'],
    queryFn: () => pathogenService.getPathogens(),
    enabled: !!currentUser,
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  })

  // Menu mirrors the backend /pathogens/ list: label = name, href = derived slug.
  const pathogenItems = React.useMemo(() => {
    const seen = new Set<string>()
    return (pathogensQuery.data ?? [])
      .filter((p) => p?.name)
      .map((p) => ({ label: p.name, href: `/pathogen/${pathogenSlug(p.name)}` }))
      .filter((item) => {
        if (seen.has(item.href)) return false
        seen.add(item.href)
        return true
      })
      .sort((a, b) => a.label.localeCompare(b.label))
  }, [pathogensQuery.data])

  const [isPathogenRoute, setIsPathogenRoute] = useState(pathname.startsWith('/pathogen/'))
  const [isProjectsRoute, setIsProjectsRoute] = useState(pathname === '/projects')
  const [isDashboardRoute, setIsDashboardRoute] = useState(pathname === '/dashboard')
  const [isGuidesRoute, setIsGuidesRoute] = useState(pathname.startsWith('/guides'))
  const isLightHeaderRoute =
    pathname === '/' ||
    pathname === '/guides' ||
    pathname.startsWith('/guides/') ||
    pathname === '/terms-of-service' ||
    pathname.startsWith('/terms-of-service/') ||
    pathname === '/privacy-policy' ||
    pathname.startsWith('/privacy-policy/')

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
        ? isLightHeaderRoute
          ? 'bg-slate-100 text-gray-900'
          : 'bg-slate-100 text-gray-900 dark:bg-slate-800 dark:text-gray-50'
        : isLightHeaderRoute
          ? 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
          : 'text-gray-700 dark:text-gray-400 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-gray-50'
    }`

  const tabClass = (active?: boolean) => {
    const base = 'flex items-center px-2 py-2 min-h-10 rounded-md transition-colors'
    if (isLightHeaderRoute) {
      return `${base} text-zinc-950 hover:bg-gray-50 ${active ? 'bg-gray-100' : ''}`
    }
    return `${base} text-zinc-950 dark:text-zinc-50 hover:bg-gray-50 dark:hover:bg-gray-700 ${active ? 'bg-gray-100 dark:bg-gray-800' : ''}`
  }

  return (
    <header
      className={`${sticky ? 'sticky ' : ''}top-0 z-50 w-full border-b ${
        isLightHeaderRoute ? 'border-gray-200 bg-white' : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-slate-900'
      }`}
    >
      <div className="max-w-[1440px] mx-auto px-6">
        <div className="flex items-center justify-between py-3">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3">
              <Link to="/" aria-label="Homepage">
                <Logo themeOverride={isLightHeaderRoute ? 'light' : undefined} />
              </Link>
              <div className={`h-8 w-px ${isLightHeaderRoute ? 'bg-gray-300' : 'bg-gray-300 dark:bg-gray-700'}`} />
              <AfCDCLogo themeOverride={isLightHeaderRoute ? 'light' : undefined} />
            </div>

            <div className="flex gap-1">
              {currentUser && <Link to="/dashboard">
                <button className={tabClass(isDashboardRoute)}>
                  <div className="flex items-center px-1">
                    <span className="text-sm font-medium">Dashboard</span>
                  </div>
                </button>
              </Link>}

              {currentUser && (<DropdownMenu>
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
                    <DropdownMenuItem key={item.href} onSelect={() => handleNav(item.href)}>
                      {item.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>)}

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
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <Link to="/guides">
                <button className={tabClass(isGuidesRoute)}>
                  <div className="flex items-center px-1">
                    <span className="text-sm font-medium text-green-600">Guides</span>
                  </div>
                </button>
              </Link>
            </div>
            <div className="hidden sm:block">
              <a href="https://support.agari.openup.org.za/" target="_blank" rel="noopener noreferrer">
                <button className={tabClass()}>
                  <div className="flex items-center px-1">
                    <span className="text-sm font-medium text-green-600">Support</span>
                  </div>
                </button>
              </a>
            </div>
            {currentUser ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className={`relative w-8 h-8 rounded-full border flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:ring-offset-2 ${
                      isLightHeaderRoute
                        ? 'bg-zinc-100 border-zinc-200 hover:bg-gray-100'
                        : 'bg-zinc-100 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:bg-gray-100 hover:dark:bg-gray-900'
                    }`}
                  >
                    <span className={`text-sm ${isLightHeaderRoute ? 'text-zinc-500' : 'text-zinc-500 dark:text-zinc-300'}`}>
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
                    <div className={`flex items-center space-x-1 rounded-md p-1 ${isLightHeaderRoute ? 'bg-gray-200' : 'bg-gray-200 dark:bg-gray-700'}`}>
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
        <nav
          className={`sm:hidden border-t ${isLightHeaderRoute ? 'border-gray-200' : 'border-gray-200 dark:border-gray-800'}`}
          id="mobile-menu"
        >
          <div className="px-2 pt-2 pb-3 space-y-1">
            <Link
              to="/dashboard"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`block rounded-md px-3 py-2 text-base font-medium ${
                isDashboardRoute
                  ? isLightHeaderRoute
                    ? 'bg-gray-200 text-gray-900'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-50'
                  : isLightHeaderRoute
                    ? 'text-gray-500 hover:bg-gray-100/80'
                    : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100/80 dark:hover:bg-gray-800/80'
              }`}
            >
              Dashboard
            </Link>
            
            {pathogenItems.length > 0 && (
              <div className={`text-sm font-semibold px-3 py-2 ${isLightHeaderRoute ? 'text-gray-500' : 'text-gray-500 dark:text-gray-400'}`}>
                Pathogens
              </div>
            )}
            {pathogenItems.map(item => {
              const href = item.href
              const active = pathname === href
              return (
                <Link
                  key={item.href}
                  to={href as any}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`block rounded-md px-3 py-2 text-base font-medium ${
                    active
                      ? isLightHeaderRoute
                        ? 'bg-gray-200 text-gray-900'
                        : 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-50'
                      : isLightHeaderRoute
                        ? 'text-gray-500 hover:bg-gray-100/80'
                        : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100/80 dark:hover:bg-gray-800/80'
                  }`}
                >
                  {item.label}
                </Link>
              )
            })}
            <div className={`text-sm font-semibold px-3 py-2 pt-4 ${isLightHeaderRoute ? 'text-gray-500' : 'text-gray-500 dark:text-gray-400'}`}>
              Other
            </div>
            {currentUser && (
              <Link
                to="/projects"
                onClick={() => setIsMobileMenuOpen(false)}
                className={`block rounded-md px-3 py-2 text-base font-medium ${
                  isProjectsRoute
                    ? isLightHeaderRoute
                      ? 'bg-gray-200 text-gray-900'
                      : 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-50'
                    : isLightHeaderRoute
                      ? 'text-gray-500 hover:bg-gray-100/80'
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
                  ? isLightHeaderRoute
                    ? 'bg-gray-200 text-gray-900'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-50'
                  : isLightHeaderRoute
                    ? 'text-gray-500 hover:bg-gray-100/80'
                    : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100/80 dark:hover:bg-gray-800/80'
              }`}
            >
              Guides
            </Link>
            <a
              href="https://support.agari.openup.org.za/"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`block rounded-md px-3 py-2 text-base font-medium ${
                isLightHeaderRoute
                  ? 'text-gray-500 hover:bg-gray-100/80'
                  : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100/80 dark:hover:bg-gray-800/80'
              }`}
            >
              Support
            </a>
          </div>
        </nav>
      )}
    </header>
  )
}