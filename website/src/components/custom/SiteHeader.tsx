import React from 'react'
import { Button } from '@/components/ui/button'
import { Avatar } from '@/components/ui/avatar'
import { ThemeSwitch } from '@/components/custom/ThemeSwitch'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { ChevronDown, Settings, User, LogOut, Laptop, Moon, Sun, Menu } from 'lucide-react'
import { Link, useNavigate, useRouter } from '@tanstack/react-router'
import { useUser } from '@/components/providers/UserProvider'
import { Logo } from '@/components/custom/Logo'

const pathogenLinks: Record<string, string> = {
  Cholera: '/pathogen/cholera',
  'COVID-19': '/pathogen/covid-19',
  Malaria: '/pathogen/malaria',
  'Klebsiella pneumoniae': '/pathogen/klebsiella-pneumoniae',
  Mpox: '/pathogen/mpox',
  Tuberculosis: '/pathogen/tuberculosis',
}
const pathogenItems = Object.keys(pathogenLinks)

export function SiteHeader() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false)
  const { currentUser, logout } = useUser()
  const navigate = useNavigate()
  const router = useRouter()
  const pathname = router.state.location.pathname

  const isPathogenRoute = pathname.startsWith('/pathogen/')
  const isProjectsRoute = pathname === '/projects'
  const canSeeSettings = currentUser.role === 'Owner' || (currentUser.role === 'Admin' && currentUser.roleType === 'all_projects')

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

  const handleThemeChange = (theme: 'light' | 'dark' | 'system') => {
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-slate-900">
      <div className="container mx-auto px-4 sm:px-2 lg:px-8">
        <div className="flex items-center justify-between py-3">
          <div className="flex items-center gap-6">
            <Link to="/pathogen/cholera" aria-label="Homepage">
              <Logo />
            </Link>

            <div className="flex gap-1">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center px-4 py-2 min-h-10 rounded-md hover:bg-gray-50 transition-colors">
                    <div className="flex items-center px-1">
                      <span className="text-sm font-medium text-zinc-950">Pathogens</span>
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

              <Link to="/projects">
                <button
                  className={`flex items-center px-4 py-2 min-h-10 rounded-md transition-colors ${
                    isProjectsRoute
                      ? 'bg-gray-100 text-zinc-950'
                      : 'hover:bg-gray-50 text-zinc-950'
                  }`}
                >
                  <div className="flex items-center px-1">
                    <span className="text-sm font-medium">Projects</span>
                  </div>
                </button>
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="relative w-8 h-8 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center hover:bg-gray-100 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:ring-offset-2">
                  <span className="text-sm text-zinc-500">
                    {currentUser?.name
                      ? currentUser.name
                          .split(' ')
                          .map(n => n[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase()
                      : 'MT'}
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
                      className="inline-flex items-center rounded-md text-sm font-medium transition-colors text-gray-700 dark:text-gray-400 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-gray-50 h-9 px-3 w-full flex justify-center"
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
                      className="inline-flex items-center rounded-md text-sm font-medium transition-colors text-gray-700 dark:text-gray-400 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-gray-50 h-9 px-3 w-full flex justify-center"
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
                      className="inline-flex items-center rounded-md text-sm font-medium transition-colors bg-slate-100 text-gray-900 hover:bg-slate-200 dark:bg-slate-800 dark:text-gray-50 dark:hover:bg-slate-700 h-9 px-3 w-full flex justify-center"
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
                <DropdownMenuItem onSelect={() => {}}>Terms of Service</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => {}}>Privacy Policy</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={logout}>
                  <LogOut className="mr-1 h-4 w-4" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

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
          </div>
        </nav>
      )}
    </header>
  )
}
