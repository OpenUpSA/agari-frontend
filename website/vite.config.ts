import { defineConfig } from 'vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
// import tailwindcss from '@tailwindcss/postcss';
// import autoprefixer from 'autoprefixer';

import { TanStackRouterVite } from '@tanstack/router-plugin/vite'
import { resolve } from 'node:path'

// https://vitejs.dev/config/
export default defineConfig(({ isSsrBuild }) => ({
  appType: 'custom',
  plugins: [
    TanStackRouterVite({ autoCodeSplitting: true }),
    viteReact(),
    tailwindcss(),
    // autoprefixer(),
  ],
  build: isSsrBuild
    ? {
      ssr: resolve(__dirname, 'src/entry-server.tsx'),
      outDir: 'dist/server',
      rollupOptions: {
        input: resolve(__dirname, 'src/entry-server.tsx'),
        output: {
          assetFileNames: 'static/[name]-[hash][extname]',
        },
      },
    }
    : {
      outDir: 'dist/client',
      manifest: true,
      rollupOptions: {
        input: resolve(__dirname, 'src/entry-client.tsx'),
        output: {
          compact: true,
          entryFileNames: 'static/entry-client.js',
          chunkFileNames: 'static/[name]-[hash].js',
          assetFileNames: 'static/[name]-[hash][extname]',
        },        
        
      },
    },
  test: {
    globals: true,
    environment: 'jsdom',
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
  server: {
    allowedHosts: true
  }
}))
