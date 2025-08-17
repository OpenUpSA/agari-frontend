# Coding Guidelines — New Settings and Project Scopes

This applies only to code added/modified for the Settings and Project flows during this task.

## 1) Architecture and boundaries

- Routing (TanStack file router):
  - Use short dynamic segments “$id”; one route file per URL.
    - Example: [/$id/details.tsx](website/src/routes/projects/$id/details.tsx:1), [/$id/submissions.tsx](website/src/routes/projects/$id/submissions.tsx:1)
  - Keep routes thin; they compose screens by:
    - Wiring data with React Query
    - Managing dialog open/close and selected ids
    - Rendering custom/compound panels

- Components layering:
  - components/ui → shadcn primitives only (no data fetching)
    - Examples: [tabs.tsx](website/src/components/ui/tabs.tsx:1), [dialog.tsx](website/src/components/ui/dialog.tsx:1), [skeleton.tsx](website/src/components/ui/skeleton.tsx:1)
  - components/custom → compound/panel/dialog components (UI + local state; no fetch)
    - Examples: [ProjectSubmissionsPanel.tsx](website/src/components/custom/project/ProjectSubmissionsPanel.tsx:1), [ProjectSettingsPanel.tsx](website/src/components/custom/project/ProjectSettingsPanel.tsx:1)
  - routes → screen composition + data wiring
    - Examples: [/$id/details.tsx](website/src/routes/projects/$id/details.tsx:1), [/$id/log.tsx](website/src/routes/projects/$id/log.tsx:1)

## 2) React Query usage

- Reads:
  - Stable `queryKey` including the route params, e.g. `['project', id, 'submissions']`
  - Example: [/$id/cases.tsx](website/src/routes/projects/$id/cases.tsx:1), [/$id/log.tsx](website/src/routes/projects/$id/log.tsx:1)

- Writes:
  - Use `useMutation`, then `invalidateQueries` to refresh lists
  - Example new upload flow: [/$id/submissions.tsx](website/src/routes/projects/$id/submissions.tsx:1)

- Loading states:
  - Use [SettingsSkeleton.tsx](website/src/components/custom/settings/SettingsSkeleton.tsx:1) (shared simple skeleton)

## 3) Dialog conventions

- Each dialog is a controlled component:
  - Props: `open`, `onOpenChange`, `projectId`, and `submissionId` (when relevant), plus `loading`, `data`, `onRefresh`
  - Examples:
    - View: [ViewSubmissionDataDialog.tsx](website/src/components/custom/project/submissions/ViewSubmissionDataDialog.tsx:1)
    - Download: [DownloadDetailsDialog.tsx](website/src/components/custom/project/submissions/DownloadDetailsDialog.tsx:1)
    - Published: [PublishedDetailsDialog.tsx](website/src/components/custom/project/submissions/PublishedDetailsDialog.tsx:1)
    - New upload: [NewUploadDialog.tsx](website/src/components/custom/project/submissions/NewUploadDialog.tsx:1)

- Data-fetch for dialogs is kept in the route file; dialogs accept already-fetched props.

## 4) Panels (compound components)

- Panels expose a clear contract (initial/saving/onSave or rows/loading callbacks):
  - Details: [ProjectDetailsPanel.tsx](website/src/components/custom/project/ProjectDetailsPanel.tsx:1)
  - Submissions: [ProjectSubmissionsPanel.tsx](website/src/components/custom/project/ProjectSubmissionsPanel.tsx:1)
  - Cases: [ProjectCasesPanel.tsx](website/src/components/custom/project/ProjectCasesPanel.tsx:1)
  - Log: [ProjectLogPanel.tsx](website/src/components/custom/project/ProjectLogPanel.tsx:1)
  - Settings: [ProjectSettingsPanel.tsx](website/src/components/custom/project/ProjectSettingsPanel.tsx:1)
- Panels should not perform network requests directly.

## 5) Styling and UX standards

- Use shadcn primitives; ensure consistent sizes/spacing in panels and dialogs.
- Loading → Skeleton; Mutations → toasts (success/error) from route:
  - Examples: [/$id/details.tsx](website/src/routes/projects/$id/details.tsx:1), [/$id/settings.tsx](website/src/routes/projects/$id/settings.tsx:1)
- Tables:
  - Minimal semantic table structure with Th/Td helpers inside panels (see Submissions/Cases/Log panels).

## 6) API and mock-service

- All new endpoints live in [mock-service/index.ts](mock-service/index.ts:1)
  - Projects: GET /projects, GET /projects/:id, PATCH /projects/:id
  - Submissions: GET/POST + details/data endpoints
  - Cases: GET /projects/:id/cases
  - Activity: GET /projects/:id/log
  - Settings (org): existing; invites are “strict” (email must succeed)

- PATCH /projects/:id is the single update surface (includes project-level settings flags), keeping the mock simple.

## 7) Naming conventions

- Routes = files matching URLs; dynamic param = `$id`
- Panels end with `Panel.tsx`; dialogs end with `Dialog.tsx`
- Group dialogs by domain (e.g., submissions/…)
- Storybook:
  - Screens: `Screens/Project/*`, `Screens/Settings/*`
  - Components: `Components (custom)/Project/*` and `Components (custom)/Settings/*`

## 8) Testing and Storybook

- Stories exist for all screens and major components:
  - Example screens: [20-01-Project-Submissions.stories.tsx](website/src/stories/03-screens/20-01-Project-Submissions.stories.tsx:1)
  - Example components: [project-submissions-panel.stories.tsx](website/src/stories/02-components-custom/project/project-submissions-panel.stories.tsx:1)
- Prefer at least “Default”, “Empty”, and “Loading” states for panels/dialogs.

## 9) Accessibility

- Dialogs must include title/description and allow Escape/overlay close when not submitting
- Buttons and links must be reachable via keyboard
- Inputs and selects use accessible shadcn primitives