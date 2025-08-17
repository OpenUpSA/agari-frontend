# AGARI Frontend LLM Handover

This document aggregates four developer-facing references for the recently added Settings and Project flows:
1) Sitemap and user flows for the new areas
2) Coding guidelines for the new code
3) Recipes and processes (how to do common tasks with this code)
4) Handover notes

Where relevant, references point to concrete files for rapid navigation.

---

## 1) Sitemap and user flows (new work)

Top-level routes (TanStack file routes)
- Login: [index.tsx](website/src/routes/index.tsx:1)
- Create Account: [create-account/index.tsx](website/src/routes/create-account/index.tsx:1), Terms: [create-account/terms.tsx](website/src/routes/create-account/terms.tsx:1)
- Welcome: [welcome.tsx](website/src/routes/welcome.tsx:1)
- Profile: [profile.tsx](website/src/routes/profile.tsx:1)
- Projects (list): [projects/index.tsx](website/src/routes/projects/index.tsx:1)
- Project (tabs layout): [projects/$id/_layout.tsx](website/src/routes/projects/$id/_layout.tsx:1)
  - Details: [projects/$id/details.tsx](website/src/routes/projects/$id/details.tsx:1)
  - Submissions: [projects/$id/submissions.tsx](website/src/routes/projects/$id/submissions.tsx:1)
  - Cases: [projects/$id/cases.tsx](website/src/routes/projects/$id/cases.tsx:1)
  - Activity Log: [projects/$id/log.tsx](website/src/routes/projects/$id/log.tsx:1)
  - Project Settings: [projects/$id/settings.tsx](website/src/routes/projects/$id/settings.tsx:1)
- Settings (org-level, guarded): [settings/_layout.tsx](website/src/routes/settings/_layout.tsx:1)
  - Organization: [settings/organization.tsx](website/src/routes/settings/organization.tsx:1)
  - Members: [settings/members.tsx](website/src/routes/settings/members.tsx:1)
  - Policy: [settings/policy.tsx](website/src/routes/settings/policy.tsx:1)

Non-URL flows (dialogs/components)
- Submissions (project):
  - New upload dialog: [NewUploadDialog.tsx](website/src/components/custom/project/submissions/NewUploadDialog.tsx:1)
  - View data dialog: [ViewSubmissionDataDialog.tsx](website/src/components/custom/project/submissions/ViewSubmissionDataDialog.tsx:1)
  - Download details dialog: [DownloadDetailsDialog.tsx](website/src/components/custom/project/submissions/DownloadDetailsDialog.tsx:1)
  - Published details dialog: [PublishedDetailsDialog.tsx](website/src/components/custom/project/submissions/PublishedDetailsDialog.tsx:1)
- Project list and tabs:
  - Tabs: [ProjectTabs.tsx](website/src/components/custom/project/ProjectTabs.tsx:1)
  - Details panel: [ProjectDetailsPanel.tsx](website/src/components/custom/project/ProjectDetailsPanel.tsx:1)
  - Submissions panel: [ProjectSubmissionsPanel.tsx](website/src/components/custom/project/ProjectSubmissionsPanel.tsx:1)
  - Cases panel: [ProjectCasesPanel.tsx](website/src/components/custom/project/ProjectCasesPanel.tsx:1)
  - Log panel (+ activity dialog): [ProjectLogPanel.tsx](website/src/components/custom/project/ProjectLogPanel.tsx:1)
  - Project settings panel: [ProjectSettingsPanel.tsx](website/src/components/custom/project/ProjectSettingsPanel.tsx:1)
- Settings (org-level):
  - Tabs: [SettingsTabs.tsx](website/src/components/custom/settings/SettingsTabs.tsx:1)
  - Organization panel: [OrganisationSettingsPanel.tsx](website/src/components/custom/settings/OrganisationSettingsPanel.tsx:1)
  - Members panel + table: [OrganizationMembersTable.tsx](website/src/components/custom/settings/OrganizationMembersTable.tsx:1)
  - Invite dialog: [InviteMembersDialog.tsx](website/src/components/custom/settings/InviteMembersDialog.tsx:1)
  - Policy panel: [PolicySettingsPanel.tsx](website/src/components/custom/settings/PolicySettingsPanel.tsx:1)

Least-steps traversal (to see everything quickly)
1. Projects list → open any project (e.g., proj_1): [projects/index.tsx](website/src/routes/projects/index.tsx:1)
2. In the project tabs: Details → Submissions → Cases → Log → Project Settings
   - In Submissions: open “New upload”, “View data”, “Download details”, “Published details”
3. Settings (org): Organization → Members (open Invite) → Policy
   - Settings guard is enforced in [settings/_layout.tsx](website/src/routes/settings/_layout.tsx:1)

Mock-service endpoints backing this flow
- Projects: GET/GET:id/PATCH:id: [index.ts](mock-service/index.ts:1)
- Submissions: GET /projects/:id/submissions; POST /projects/:id/submissions; details/data endpoints
- Cases: GET /projects/:id/cases
- Activity: GET /projects/:id/log
- Project settings (part of project PATCH)
- Organization, Members, Policy retained from Settings work

---

## 2) Coding guidelines (new code only)

Routing and structure
- Use TanStack file routing with short dynamic segments (“$id”):
  - Example: [projects/$id/_layout.tsx](website/src/routes/projects/$id/_layout.tsx:1)
- Separate concerns consistently:
  - components/ui → shadcn primitives (e.g., [tabs.tsx](website/src/components/ui/tabs.tsx:1), [dialog.tsx](website/src/components/ui/dialog.tsx:1), [skeleton.tsx](website/src/components/ui/skeleton.tsx:1))
  - components/custom → compound components/panels/dialogs (e.g., [ProjectSubmissionsPanel.tsx](website/src/components/custom/project/ProjectSubmissionsPanel.tsx:1))
  - routes → screen composition + React Query wiring (e.g., [projects/$id/submissions.tsx](website/src/routes/projects/$id/submissions.tsx:1))

Data fetching and mutations
- Use React Query for all server interactions:
  - Read endpoints: useQuery with queryKey including project id/tab (e.g., [projects/$id/log.tsx](website/src/routes/projects/$id/log.tsx:1))
  - Mutations: useMutation and invalidate related query keys (e.g., on new upload in [projects/$id/submissions.tsx](website/src/routes/projects/$id/submissions.tsx:1))
- Always set proper Content-Type for JSON and keep payloads minimal.

State and dialogs
- Keep transient UI state local to route components; pass selected ids and loading flags into dialogs.
  - See the pattern in [projects/$id/submissions.tsx](website/src/routes/projects/$id/submissions.tsx:1) and dialogs under [project/submissions/*](website/src/components/custom/project/submissions/NewUploadDialog.tsx:1)

Styling and UX
- Use shadcn primitives and Tailwind utility classes; prefer [Skeleton](website/src/components/ui/skeleton.tsx:1) for loading states (see [SettingsSkeleton.tsx](website/src/components/custom/settings/SettingsSkeleton.tsx:1)).
- Prefer small, informational toasts (success/error) for mutations (see [details.tsx](website/src/routes/projects/$id/details.tsx:1), [settings.tsx](website/src/routes/projects/$id/settings.tsx:1)).

Accessibility
- Dialogs: titles, accessible descriptions, close/cancel affordances (see [Dialog](website/src/components/ui/dialog.tsx:1)-based components).
- Buttons and links must be keyboard accessible; avoid onClick on non-interactive elements.

Naming conventions
- Panels → “XxxPanel.tsx” under components/custom
- Dialogs → “XxxDialog.tsx” grouped under a relevant folder (e.g., submissions)
- Routes → File path equals public URL path; keep $id consistent

Storybook
- Screens under Screens/Project and Settings (layout: fullscreen)
- Component stories under Components (custom)/Settings/* and Components (custom)/Project/*; group per area to keep lists maintainable.

---

## 3) Recipes and processes

Add a new Project tab
1. Create the panel under components/custom/project: e.g., FeatureXPanel.tsx
2. Add route file: [projects/$id/feature-x.tsx](website/src/routes/projects/$id/details.tsx:1) (copy an existing tab route)
3. Add a TabsTrigger in [ProjectTabs.tsx](website/src/components/custom/project/ProjectTabs.tsx:1) to navigate to /projects/$id/feature-x
4. Wire React Query in the route: useQuery/useMutation, invalidate on writes
5. Add Stories:
   - Screen: Screens/Project/Feature-X
   - Component: Components (custom)/Project/FeatureXPanel

Add a dialog to Submissions
1. Create a dialog under components/custom/project/submissions (e.g., AnnotateDialog.tsx)
2. In [projects/$id/submissions.tsx](website/src/routes/projects/$id/submissions.tsx:1), add local state {open, selectedId, loading, data}
3. Implement fetch functions to GET details; refresh function should re-fetch dialog data
4. Pass handlers to [ProjectSubmissionsPanel.tsx](website/src/components/custom/project/ProjectSubmissionsPanel.tsx:1)
5. Add stories for dialog (open with demo data, loading, empty/no-data)

Add/extend a mock endpoint
1. Update in-memory db + types in [mock-service/index.ts](mock-service/index.ts:1)
2. Add route branch (method + pathname), parse id segments from url.pathname.split('/')
3. Add delay() to simulate network
4. Return JSON via json(payload)
5. If emails are sent (settings invites), keep “strict” behavior (all sends must succeed)

Wire a panel to mock-service
1. Add a useQuery with stable queryKey (include $id)
2. Handle loading with [SettingsSkeleton.tsx](website/src/components/custom/settings/SettingsSkeleton.tsx:1) or a panel-specific variant
3. For writes, useMutation and invalidate relevant query keys
4. Emit toast.success/error after mutation

Storybook recipe
- Screens: small wrapper that renders the panel appropriate to the route
- Components: provide minimal demo data; include at least Default and Empty (and Loading for dialogs/panels that fetch) stories
- Put Project components under Components (custom)/Project/* and Settings-only under Components (custom)/Settings/*

---

## 4) Handover notes

Status summary
- Settings: Nested routes complete, panels and dialogs implemented and wired to strict mock-service endpoints
- Project: Nested routes complete with panels + dialogs; wired to mock-service (projects, submissions, cases, activity, settings)
- Stories: Screens and components added for Settings and Project; grouped under area-specific titles for maintainability

Key entry points
- Project tabs layout: [/_layout.tsx](website/src/routes/projects/$id/_layout.tsx:1)
- Project Submissions (with dialogs + fetch wiring): [submissions.tsx](website/src/routes/projects/$id/submissions.tsx:1)
- Mock-service (strict SendGrid invites kept; Projects/Cases/Activity/Settings endpoints added): [index.ts](mock-service/index.ts:1)

Developer setup expectations
- Frontend starts per repository instructions; ensure Storybook config is already in place
- Mock-service (Bun) runs on 3001 per [mock-service/README.md](mock-service/README.md:1). It provides:
  - /projects, /projects/:id (GET/PATCH)
  - /projects/:id/submissions (GET/POST)
  - /projects/:id/submissions/:sid/data|details/download|details/published (GET)
  - /projects/:id/cases (GET)
  - /projects/:id/log (GET)
  - Org endpoints from the Settings scope remain available

Decisions and rationale
- Dynamic segment “$id” for TanStack alignment
- Shadcn primitives for consistent UI; Skeleton used for loading; toasts for mutations
- Panels own display logic; routes own data-fetching/mutations to keep component reuse simple
- Dialogs receive explicit props and handlers (open, selectedId, loading, data, onRefresh), simplifying story creation and testability

Future notes (optional follow-ups)
- Add pagination/sorting for tables (members, submissions, cases)
- Replace demo “Project” page headers on screens with shared PageHeader if desired
- Consider extracting shared table header/filters into composables if duplication grows

Appendix: quick links
- Project panels and dialogs:
  - [ProjectDetailsPanel.tsx](website/src/components/custom/project/ProjectDetailsPanel.tsx:1)
  - [ProjectSubmissionsPanel.tsx](website/src/components/custom/project/ProjectSubmissionsPanel.tsx:1)
  - [NewUploadDialog.tsx](website/src/components/custom/project/submissions/NewUploadDialog.tsx:1)
  - [ViewSubmissionDataDialog.tsx](website/src/components/custom/project/submissions/ViewSubmissionDataDialog.tsx:1)
  - [DownloadDetailsDialog.tsx](website/src/components/custom/project/submissions/DownloadDetailsDialog.tsx:1)
  - [PublishedDetailsDialog.tsx](website/src/components/custom/project/submissions/PublishedDetailsDialog.tsx:1)
  - [ProjectCasesPanel.tsx](website/src/components/custom/project/ProjectCasesPanel.tsx:1)
  - [ProjectLogPanel.tsx](website/src/components/custom/project/ProjectLogPanel.tsx:1)
  - [ProjectSettingsPanel.tsx](website/src/components/custom/project/ProjectSettingsPanel.tsx:1)
- Routes (Project):
  - [index.tsx](website/src/routes/projects/index.tsx:1)
  - [/_layout.tsx](website/src/routes/projects/$id/_layout.tsx:1)
  - [details.tsx](website/src/routes/projects/$id/details.tsx:1)
  - [submissions.tsx](website/src/routes/projects/$id/submissions.tsx:1)
  - [cases.tsx](website/src/routes/projects/$id/cases.tsx:1)
  - [log.tsx](website/src/routes/projects/$id/log.tsx:1)
  - [settings.tsx](website/src/routes/projects/$id/settings.tsx:1)
- Routes (Settings):
  - [/_layout.tsx](website/src/routes/settings/_layout.tsx:1)
  - [organization.tsx](website/src/routes/settings/organization.tsx:1)
  - [members.tsx](website/src/routes/settings/members.tsx:1)
  - [policy.tsx](website/src/routes/settings/policy.tsx:1)