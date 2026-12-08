/// <reference types="vite/client" />
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import * as React from 'react'
import { HeadContent, Link, Outlet, Scripts, createRootRouteWithContext, useRouter, useRouterState } from '@tanstack/react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { RouterContext } from '../router'

import mainCss from '@/styles/index.css?url'
import { Toaster } from '@/components/ui/sonner'
import { UserProvider } from '@/components/providers/UserProvider'
import { SiteHeader } from '@/components/custom/SiteHeader'

export const Route = createRootRouteWithContext<RouterContext>()({
  head: () => ({
    links: [
      { rel: 'icon', href: '/favicon.png' },
      { rel: 'stylesheet', href: mainCss }, 
      // { rel: 'stylesheet', href: twCss }, 
    ],
    meta: [
      { title: 'AGARI - African Genomic Archive for Response & Insight' },
      { charSet: 'UTF-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1.0' }
    ],
    scripts: [
      // { src: 'https://unpkg.com/@tailwindcss/browser@4' },
      ...(!import.meta.env.PROD ? [
        {
          type: 'module',
          children: `import RefreshRuntime from "/@react-refresh"
RefreshRuntime.injectIntoGlobalHook(window)
window.$RefreshReg$ = () => {}
window.$RefreshSig$ = () => (type) => type
window.__vite_plugin_react_preamble_installed__ = true`
        },
        { type: 'module', src: '/@vite/client' }
      ] : []),
      { type: 'module', src: import.meta.env.PROD ? '/static/entry-client.js' : '/src/entry-client.tsx' }
    ]
  }),
  component: RootComponent
})


// const noHeaderPaths = ['/', '/create-account', '/login', '/guides', '/terms-and-conditions', '/privacy-policy']
// const noHeaderPaths = ['/create-account', '/login']
const noHeaderPaths = ['/create-account', '/login', 'accept-invite']
const getHeaderVisible = (path:string) => !noHeaderPaths.some((blocked) => blocked === '/' ? path === '/' : path.startsWith(blocked))

function RootComponent() {
  // One client per app instance. A module-level client would be shared by
  // every request the SSR server renders, and on the server React Query never
  // garbage-collects its cache, so it would grow for the life of the process.
  const [queryClient] = React.useState(() => new QueryClient())
  const path = useRouterState().resolvedLocation?.pathname || useRouter().state.location.pathname || ''
  const showHeader = getHeaderVisible(path)
  // const [showHeader, setShowHeader] = React.useState(getHeaderVisible(path))

  // React.useEffect(() => {
  //   const headerVisible = getHeaderVisible(path)
  //   setShowHeader(headerVisible)
  // }, [path])
  
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <QueryClientProvider client={queryClient}>
          <UserProvider>
            {showHeader && <SiteHeader />}
            <Outlet />
            <Toaster position='top-center' />
          </UserProvider>
        </QueryClientProvider>
        {/* <TanStackRouterDevtools position="bottom-right" /> */}
        <Scripts />
      </body>
    </html>
  )
}
