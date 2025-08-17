import React from 'react'
import { Button } from '@/components/ui/button'
import { Avatar } from '@/components/ui/avatar'
import { ThemeSwitch } from '@/components/custom/ThemeSwitch'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { ChevronDown, Menu, User, Settings, LogOut } from 'lucide-react'
import { Link, useNavigate, useRouter } from '@tanstack/react-router'
import { useUser } from '@/components/providers/UserProvider'
import { Logo } from '@/components/custom/Logo'

const pathogenLinks: Record<string, string> = {
  Cholera: '/pathogen/cholera',
  Tuberculosis: '/pathogen/tuberculosis',
  'COVID-19': '/pathogen/covid-19',
  Malaria: '/pathogen/malaria',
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

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-slate-900">
      <div className="container mx-auto px-4 sm:px-2 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center space-x-8">
            <Link to="/pathogen/cholera" className="flex items-center" aria-label="Homepage">
              <Logo className="h-8" />
            </Link>
            <nav className="hidden sm:flex items-center space-x-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className={[
                      'inline-flex items-center gap-1 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                      isPathogenRoute
                        ? 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-50'
                        : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-50',
                    ].join(' ')}
                  >
                    Pathogens
                    <ChevronDown className="h-4 w-4 opacity-70" />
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
              <Link
                to="/projects"
                className={[
                  'text-sm font-medium transition-colors px-3 py-2 rounded-md',
                  isProjectsRoute
                    ? 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-50'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-50',
                ].join(' ')}
              >
                Projects
              </Link>
            </nav>
          </div>
          <div className="flex items-center space-x-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
                  aria-label="User menu"
                >
                  <Avatar fallback={currentUser?.name || 'User'} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <div className="p-1">
                  <ThemeSwitch />
                </div>
                <DropdownMenuItem onSelect={() => handleNav('/profile')}>
                  <User className="mr-2 h-4 w-4" />
                  Profile
                </DropdownMenuItem>
                {canSeeSettings && (
                  <DropdownMenuItem onSelect={() => handleNav('/settings')}>
                    <Settings className="mr-2 h-4 w-4" />
                    Settings
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => {}}>Terms of Service</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => {}}>Privacy Policy</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={logout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <div className="sm:hidden">
              <Button onClick={() => setIsMobileMenuOpen(o => !o)} variant="ghost" size="icon" aria-label="Open menu">
                <Menu className="h-6 w-6" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {isMobileMenuOpen && (
        <nav className="sm:hidden border-t border-gray-200 dark:border-gray-800" id="mobile-menu">
          <div className="px-2 pt-2 pb-3 space-y-1">
            <div className="text-sm font-semibold text-gray-500 dark:text-gray-400 px-3 py-2">Pathogens</div>
            {pathogenItems.map(item => {
              const href = pathogenLinks[item]
              const active = pathname === href
              return (
                <Link
                  key={item}
                  to={href as any}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={[
                    'block rounded-md px-3 py-2 text-base font-medium',
                    active
                      ? 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-50'
                      : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100/80 dark:hover:bg-gray-800/80',
                  ].join(' ')}
                >
                  {item}
                </Link>
              )
            })}
            <div className="text-sm font-semibold text-gray-500 dark:text-gray-400 px-3 py-2 pt-4">Other</div>
            <Link
              to="/projects"
              onClick={() => setIsMobileMenuOpen(false)}
              className={[
                'block rounded-md px-3 py-2 text-base font-medium',
                isProjectsRoute
                  ? 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-50'
                  : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100/80 dark:hover:bg-gray-800/80',
              ].join(' ')}
            >
              Projects
            </Link>
          </div>
        </nav>
      )}
    </header>
  )
}
