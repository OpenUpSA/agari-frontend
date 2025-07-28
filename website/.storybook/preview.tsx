import type { Preview } from '@storybook/react-vite'
import { create } from 'storybook/internal/theming';
import { theme } from './theme';
import { storyRouterDecorator } from './router'
import { withThemeByClassName } from '@storybook/addon-themes';
 
import 'tailwindcss/index.css'
import '../src/styles/index.scss'
import { createMemoryHistory, RootRoute, Route, Router, RouterProvider } from '@tanstack/react-router';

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
        <RouterProvider router={router} defaultComponent={() => <Story {...context} />} />
        // <Story/>
      )
    },
    withThemeByClassName({
      themes: {
        light: 'light',
        dark: 'dark',
      },
      defaultTheme: 'light',
    })
    // storyRouterDecorator
  ]
};

export default preview;