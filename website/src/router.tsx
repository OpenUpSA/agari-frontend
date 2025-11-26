import { createRouter as createReactRouter } from '@tanstack/react-router'
import { routeTree } from './routeTree.gen'
import { getAgariEnv, setRuntimeConfig } from './runtimeConfig'

export type RouterContext = {
  head: string
  agariEnv: 'staging' | 'production'
}

export function createRouter(opts?: { agariEnv?: RouterContext['agariEnv'] }) {
  const agariEnv = opts?.agariEnv ?? getAgariEnv()

  // keep runtime config in sync with the router (server + client)
  setRuntimeConfig({ agariEnv })

  return createReactRouter({
    routeTree,
    context: {
      head: '',
      agariEnv,
    },
    defaultPreload: 'intent',
    scrollRestoration: true,
    dehydrate: () => ({ agariEnv }),
    hydrate: async (data?: { agariEnv?: RouterContext['agariEnv'] }) => {
      if (data?.agariEnv) {
        setRuntimeConfig({ agariEnv: data.agariEnv })
      }
    },
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createRouter>
  }
}
