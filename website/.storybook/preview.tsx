import type { Preview } from '@storybook/react-vite'
import { create } from 'storybook/internal/theming';
import { theme } from './theme';
import { storyRouterDecorator } from './router'
import { withThemeByClassName } from '@storybook/addon-themes';
 
import '../src/styles/index.css'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryHistory, RootRoute, Route, Router, RouterProvider } from '@tanstack/react-router';

const queryClient = new QueryClient();
const rootRoute = new RootRoute()
const indexRoute = new Route({ getParentRoute: () => rootRoute, path: "/" })
const memoryHistory = createMemoryHistory({ initialEntries: ["/"] })
const routeTree = rootRoute.addChildren([indexRoute])
const router = new Router({ routeTree, history: memoryHistory })

const preview: Preview = {
  parameters: {
    docs: { theme },
    controls: {
      matchers: {
       color: /(background|color)$/i,
       date: /Date$/i,
      },
    },
  },
  decorators: [
    (Story, context) => {
      return (
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} defaultComponent={() => <Story {...context} />} />
        </QueryClientProvider>
      )
    },
    withThemeByClassName({
      themes: {
        light: 'light',
        dark: 'dark',
      },
      defaultTheme: 'light',
    })
  ]
};

export default preview;
