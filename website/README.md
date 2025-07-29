# Agari Website

## Overview!
React app for Agari frontend. Uses Vite, TanStack Router, Tailwind, Shadcn UI, Storybook. Integrates design tokens from Figma via scripts/design-tokens.

## Structure
- **src/components/**: UI components (Shadcn, custom screens like LoginScreen).
- **src/routes/**: TanStack Router routes (file-based, root in __root.tsx).
- **src/stories/**: Storybook stories for components, screens, docs (MDX).
- **src/styles/**: SCSS with generated tokens.
- **src/constants/**: Generated token JSON.
- **server.ts**: Fastify server for SSR/dev.
- **vite.config.ts**: Vite config with React, Router plugins.

## Setup
- Install: `bun install`.
- Design tokens: Update via root scripts/design-tokens, outputs to src/styles/tokens.generated.scss and src/constants/tokens.generated.json.

## Commands
- Dev: `bun run dev` (watches server.ts).
- Build: `bun run build` (client + server).
- Serve: `bun run serve` (production).
- Storybook: `bun run storybook`.
- Build Storybook: `bun run build-storybook`.

## Notes
- Routing: File-based; add routes in src/routes/.
- Components: Add Shadcn via `bunx shadcn@latest add <component>`.
- Tokens: Regenerate after Figma exports.
