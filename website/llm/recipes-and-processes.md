# Recipes and Processes — Settings + Project (new code only)

This is a pragmatic, step-by-step reference for extending the newly added Settings and Project flows. Each recipe links to exact examples for copy/paste velocity.

---

## Add a new Project tab

1) Create the panel
- Place a compound panel in components/custom/project, e.g. FeatureXPanel.tsx. Model it on:
  - [ProjectCasesPanel.tsx](website/src/components/custom/project/ProjectCasesPanel.tsx:1)
  - [ProjectLogPanel.tsx](website/src/components/custom/project/ProjectLogPanel.tsx:1)

2) Add the route
- Create a file at routes/projects/$id/feature-x.tsx and wire data with React Query:
  - Reads: see [cases.tsx](website/src/routes/projects/$id/cases.tsx:1) or [log.tsx](website/src/routes/projects/$id/log.tsx:1)
  - Writes: see [details.tsx](website/src/routes/projects/$id/details.tsx:1)

3) Hook up the tab
- Add a TabsTrigger to [ProjectTabs.tsx](website/src/components/custom/project/ProjectTabs.tsx:1), routing to /projects/$id/feature-x.

4) Storybook
- Screen story (fullscreen): mirror [20-02-Project-Cases.stories.tsx](website/src/stories/03-screens/20-02-Project-Cases.stories.tsx:1)
- Component story: mirror [project-cases-panel.stories.tsx](website/src/stories/02-components-custom/project/project-cases-panel.stories.tsx:1)

---

## Add a new Submissions dialog

1) Create the dialog
- Place under components/custom/project/submissions, e.g. AnnotateDialog.tsx.
- Follow the controlled-dialog contract:
  - open, onOpenChange, projectId, submissionId, loading, data, onRefresh
- Examples:
  - [ViewSubmissionDataDialog.tsx](website/src/components/custom/project/submissions/ViewSubmissionDataDialog.tsx:1)
  - [DownloadDetailsDialog.tsx](website/src/components/custom/project/submissions/DownloadDetailsDialog.tsx:1)
  - [PublishedDetailsDialog.tsx](website/src/components/custom/project/submissions/PublishedDetailsDialog.tsx:1)

2) Wire it in the route
- Add local state for open/selected/loading/data.
- Fetch dialog data inside the route; pass results into the dialog.
- See [submissions.tsx](website/src/routes/projects/$id/submissions.tsx:1) for the full pattern.

3) Stories
- Provide “Open with data”, “Loading”, and “NoData/Empty” states:
  - [view-submission-data-dialog.stories.tsx](website/src/stories/02-components-custom/project/view-submission-data-dialog.stories.tsx:1)
  - [download-details-dialog.stories.tsx](website/src/stories/02-components-custom/project/download-details-dialog.stories.tsx:1)
  - [new-upload-dialog.stories.tsx](website/src/stories/02-components-custom/project/new-upload-dialog.stories.tsx:1)

---

## Wire a panel to the mock-service (read + write)

1) Read (useQuery)
- Define queryKey with id (and a tab namespace if needed):
  - Cases: [cases.tsx](website/src/routes/projects/$id/cases.tsx:1)
  - Log: [log.tsx](website/src/routes/projects/$id/log.tsx:1)
  - Details: [details.tsx](website/src/routes/projects/$id/details.tsx:1)
  - Settings: [settings.tsx](website/src/routes/projects/$id/settings.tsx:1)
- Render [SettingsSkeleton.tsx](website/src/components/custom/settings/SettingsSkeleton.tsx:1) during load.

2) Write (useMutation)
- On success, either toast or invalidate relevant queries:
  - See save mutation in [details.tsx](website/src/routes/projects/$id/details.tsx:1)
  - See upload mutation + invalidate in [submissions.tsx](website/src/routes/projects/$id/submissions.tsx:1)

3) API contracts
- Project object includes settings flags:
  - allowUploads, requireApproval, notifyOnUpload
- PATCH /projects/:id supports partial updates:
  - Endpoints live in [mock-service/index.ts](mock-service/index.ts:1)

---

## Extend the mock-service with a new endpoint

1) Update in-memory DB types + seed
- Types/DB near the top of [mock-service/index.ts](mock-service/index.ts:1)

2) Add route handling
- Parse ids with url.pathname.split('/')
- Use delay(ms) for realism
- Return via json(payload)

3) Example patterns
- GET list + by id: see Projects section in [mock-service/index.ts](mock-service/index.ts:1)
- Tab lists: submissions/cases/log endpoints in [mock-service/index.ts](mock-service/index.ts:1)
- Dialog details endpoints (download/published/data) also in [mock-service/index.ts](mock-service/index.ts:1)

---

## Add an Organization Settings feature (Settings area)

1) Add UI inside the relevant panel
- Organization: [OrganisationSettingsPanel.tsx](website/src/components/custom/settings/OrganisationSettingsPanel.tsx:1)
- Members: [OrganizationMembersTable.tsx](website/src/components/custom/settings/OrganizationMembersTable.tsx:1), [InviteMembersDialog.tsx](website/src/components/custom/settings/InviteMembersDialog.tsx:1)
- Policy: [PolicySettingsPanel.tsx](website/src/components/custom/settings/PolicySettingsPanel.tsx:1)

2) Route wiring
- Do reads/writes in:
  - [settings/organization.tsx](website/src/routes/settings/organization.tsx:1)
  - [settings/members.tsx](website/src/routes/settings/members.tsx:1)
  - [settings/policy.tsx](website/src/routes/settings/policy.tsx:1)

3) Strict invite flow
- Invites must send successfully or return 500 (strict): see /org/members/invite in [mock-service/index.ts](mock-service/index.ts:1)

---

## Add a Screen story (Screens/*)

1) Create a thin wrapper that renders the panel
- Example screens:
  - Details: [20-00-Project-Details.stories.tsx](website/src/stories/03-screens/20-00-Project-Details.stories.tsx:1)
  - Submissions: [20-01-Project-Submissions.stories.tsx](website/src/stories/03-screens/20-01-Project-Submissions.stories.tsx:1)
  - Cases: [20-02-Project-Cases.stories.tsx](website/src/stories/03-screens/20-02-Project-Cases.stories.tsx:1)
  - Log: [20-03-Project-Log.stories.tsx](website/src/stories/03-screens/20-03-Project-Log.stories.tsx:1)
  - Settings: [20-04-Project-Settings.stories.tsx](website/src/stories/03-screens/20-04-Project-Settings.stories.tsx:1)
- Set parameters.layout = 'fullscreen'

2) Provide minimal demo data for readability

---

## Add a Component story (Components (custom)/*)

- Place stories under Components (custom)/Project or Settings.
- Provide Default + Empty (+ Loading for dialogs) states.
- Examples:
  - [project-details-panel.stories.tsx](website/src/stories/02-components-custom/project/project-details-panel.stories.tsx:1)
  - [project-submissions-panel.stories.tsx](website/src/stories/02-components-custom/project/project-submissions-panel.stories.tsx:1)
  - [project-cases-panel.stories.tsx](website/src/stories/02-components-custom/project/project-cases-panel.stories.tsx:1)
  - [project-log-panel.stories.tsx](website/src/stories/02-components-custom/project/project-log-panel.stories.tsx:1)
  - [new-upload-dialog.stories.tsx](website/src/stories/02-components-custom/project/new-upload-dialog.stories.tsx:1)

---

## Guard Settings access

- The Settings layout protects content based on Owner/Admin(all_projects):
  - [settings/_layout.tsx](website/src/routes/settings/_layout.tsx:1)

---

## Query key & invalidation conventions

- Use ['project', id, 'resource'] per tab:
  - submissions, cases, log
- Invalidate with the same shape after writes:
  - Example: upload → invalidate ['project', id, 'submissions'] in [submissions.tsx](website/src/routes/projects/$id/submissions.tsx:1)

---

## Error handling + toasts

- Mutations trigger toast.success/error at the route level:
  - [details.tsx](website/src/routes/projects/$id/details.tsx:1)
  - [settings.tsx](website/src/routes/projects/$id/settings.tsx:1)

---

## Loading states

- Use [SettingsSkeleton.tsx](website/src/components/custom/settings/SettingsSkeleton.tsx:1) for quick loading placeholders.
- Prefer Skeleton primitive for elements in custom layouts: [skeleton.tsx](website/src/components/ui/skeleton.tsx:1)

---

## File and naming patterns (summary)

- project panels/dialogs:
  - components/custom/project/* and components/custom/project/submissions/*
- settings panels/dialogs:
  - components/custom/settings/*
- routes:
  - routes/projects/$id/* and routes/settings/*
- stories:
  - stories/03-screens/20-*.stories.tsx (Project)
  - stories/02-components-custom/project/* (Project components)
  - stories/03-screens/10-*.stories.tsx (Settings)
  - stories/02-components-custom/settings/* (Settings components)