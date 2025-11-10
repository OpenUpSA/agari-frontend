/// <reference types="vite/client" />
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import * as React from 'react'
import { HeadContent, Link, Outlet, Scripts, createRootRouteWithContext, useRouter } from '@tanstack/react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { RouterContext } from '../routerContext'

import mainCss from '@/styles/index.css?url'
import { Toaster } from 'sonner'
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
      { title: 'Agari' },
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

const queryClient = new QueryClient()

function RootComponent() {
  const router = useRouter()
  const path = router.state.location.pathname
  
  const showHeader = !path.startsWith('/login') && 
                    !path.startsWith('/create-account') && 
                    !path.startsWith('/accept-invite') &&
                    path !== '/' &&
                    path !== '/welcome'
  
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
