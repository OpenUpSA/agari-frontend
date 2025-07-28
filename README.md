# Agari Frontend Monorepo

## Overview
Monorepo for Agari frontend. Contains website subproject and supporting scripts.

## Structure
- **website/**: Main React app with Vite, TanStack Router, Tailwind, Shadcn UI, Storybook.
- **scripts/design-tokens/**: Processes Figma-exported JSON tokens into SCSS/JSON for website. Run `bun scripts/design-tokens/processTokens.ts` to regenerate.
- **scripts/docker/**: Scripts for building/saving/loading Docker images.
- **cli/**: Empty; intended for future CLI tools.

## Setup
- Install: `bun install` in root (if needed) and subprojects.
- Design tokens: Update exported JSON in `scripts/design-tokens/exported/`, then run process script.

## Build/Run
- Website: See website/README.md.
- No root-level build; manage subprojects individually.
