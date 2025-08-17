# AGARI — Sitemap and Flows (Settings + Project scopes)

This document maps the new areas implemented during this task: Settings (organization-level) and Project (view/edit) flow. It also includes a minimal “least steps” traversal to exercise all UI in one pass.

---

## 1) Routes overview (TanStack Router, file-based)

Settings (guarded by role)
- Layout and tabs host:
  - [/_layout.tsx](website/src/routes/settings/_layout.tsx:1)
- Tabs (deep-linkable):
  - Organization: [organization.tsx](website/src/routes/settings/organization.tsx:1)
  - Members: [members.tsx](website/src/routes/settings/members.tsx:1)
  - Policy: [policy.tsx](website/src/routes/settings/policy.tsx:1)

Projects
- Index (list):
  - [index.tsx](website/src/routes/projects/index.tsx:1)
- Project layout with tabs:
  - [/$id/_layout.tsx](website/src/routes/projects/$id/_layout.tsx:1)
- Tabs (deep-linkable):
  - Details: [/$id/details.tsx](website/src/routes/projects/$id/details.tsx:1)
  - Submissions: [/$id/submissions.tsx](website/src/routes/projects/$id/submissions.tsx:1)
  - Cases: [/$id/cases.tsx](website/src/routes/projects/$id/cases.tsx:1)
  - Activity Log: [/$id/log.tsx](website/src/routes/projects/$id/log.tsx:1)
  - Project Settings: [/$id/settings.tsx](website/src/routes/projects/$id/settings.tsx:1)

Notes
- Deprecated stub (not used): [projects.tsx](website/src/routes/projects.tsx:1)

---

## 2) In-page structures and dialogs

Settings (organization-level)
- Tabs host: [SettingsTabs.tsx](website/src/components/custom/settings/SettingsTabs.tsx:1)
- Organization:
  - Panel: [OrganisationSettingsPanel.tsx](website/src/components/custom/settings/OrganisationSettingsPanel.tsx:1)
- Members:
  - Table: [OrganizationMembersTable.tsx](website/src/components/custom/settings/OrganizationMembersTable.tsx:1)
  - Invite dialog: [InviteMembersDialog.tsx](website/src/components/custom/settings/InviteMembersDialog.tsx:1)
- Policy:
  - Panel: [PolicySettingsPanel.tsx](website/src/components/custom/settings/PolicySettingsPanel.tsx:1)

Project
- Tabs host:
  - [ProjectTabs.tsx](website/src/components/custom/project/ProjectTabs.tsx:1)
- Details:
  - Panel: [ProjectDetailsPanel.tsx](website/src/components/custom/project/ProjectDetailsPanel.tsx:1)
- Submissions:
  - Panel (list + filters + actions): [ProjectSubmissionsPanel.tsx](website/src/components/custom/project/ProjectSubmissionsPanel.tsx:1)
  - Dialogs:
    - New Upload: [NewUploadDialog.tsx](website/src/components/custom/project/submissions/NewUploadDialog.tsx:1)
    - View Data: [ViewSubmissionDataDialog.tsx](website/src/components/custom/project/submissions/ViewSubmissionDataDialog.tsx:1)
    - Download Details: [DownloadDetailsDialog.tsx](website/src/components/custom/project/submissions/DownloadDetailsDialog.tsx:1)
    - Published Details: [PublishedDetailsDialog.tsx](website/src/components/custom/project/submissions/PublishedDetailsDialog.tsx:1)
- Cases:
  - Panel: [ProjectCasesPanel.tsx](website/src/components/custom/project/ProjectCasesPanel.tsx:1)
- Activity Log:
  - Panel + dialog: [ProjectLogPanel.tsx](website/src/components/custom/project/ProjectLogPanel.tsx:1)
- Project Settings:
  - Panel: [ProjectSettingsPanel.tsx](website/src/components/custom/project/ProjectSettingsPanel.tsx:1)

UI primitives (examples)
- Tabs: [tabs.tsx](website/src/components/ui/tabs.tsx:1)
- Dialog: [dialog.tsx](website/src/components/ui/dialog.tsx:1)
- Skeleton: [skeleton.tsx](website/src/components/ui/skeleton.tsx:1)

---

## 3) Data wiring (mock-service and React Query)

Mock-service endpoints (Bun on 3001): [index.ts](mock-service/index.ts:1)
- Projects:
  - GET /projects
  - GET /projects/:id
  - PATCH /projects/:id (also persists project settings flags)
- Submissions:
  - GET /projects/:id/submissions
  - POST /projects/:id/submissions
  - GET /projects/:id/submissions/:sid/data
  - GET /projects/:id/submissions/:sid/details/download
  - GET /projects/:id/submissions/:sid/details/published
- Cases:
  - GET /projects/:id/cases
- Activity:
  - GET /projects/:id/log
- Settings (organization) retained:
  - /org, /org/members, /org/policy and strict invite flow

Route wiring (React Query usage)
- Details: [/$id/details.tsx](website/src/routes/projects/$id/details.tsx:1) → GET/PATCH project
- Submissions: [/$id/submissions.tsx](website/src/routes/projects/$id/submissions.tsx:1) → GET/POST submissions, and dialog GETs
- Cases: [/$id/cases.tsx](website/src/routes/projects/$id/cases.tsx:1) → GET cases
- Activity Log: [/$id/log.tsx](website/src/routes/projects/$id/log.tsx:1) → GET log
- Project Settings: [/$id/settings.tsx](website/src/routes/projects/$id/settings.tsx:1) → GET/PATCH project flags

---

## 4) Least-steps traversal (cover all UI quickly)

1) Projects index
- Go to Projects: [projects/index.tsx](website/src/routes/projects/index.tsx:1); select a project (proj_1)

2) Inside a project (tabs)
- Details → [/$id/details.tsx](website/src/routes/projects/$id/details.tsx:1)
- Submissions → [/$id/submissions.tsx](website/src/routes/projects/$id/submissions.tsx:1)
  - Open New Upload → [NewUploadDialog.tsx](website/src/components/custom/project/submissions/NewUploadDialog.tsx:1)
  - Open View Data → [ViewSubmissionDataDialog.tsx](website/src/components/custom/project/submissions/ViewSubmissionDataDialog.tsx:1)
  - Open Download Details → [DownloadDetailsDialog.tsx](website/src/components/custom/project/submissions/DownloadDetailsDialog.tsx:1)
  - Open Published Details → [PublishedDetailsDialog.tsx](website/src/components/custom/project/submissions/PublishedDetailsDialog.tsx:1)
- Cases → [/$id/cases.tsx](website/src/routes/projects/$id/cases.tsx:1)
- Activity Log → [/$id/log.tsx](website/src/routes/projects/$id/log.tsx:1)
- Project Settings → [/$id/settings.tsx](website/src/routes/projects/$id/settings.tsx:1)

3) Organization Settings (guarded)
- Go to Settings: [settings/_layout.tsx](website/src/routes/settings/_layout.tsx:1)
  - Organization → [organization.tsx](website/src/routes/settings/organization.tsx:1)
  - Members (open Invite) → [members.tsx](website/src/routes/settings/members.tsx:1)
  - Policy → [policy.tsx](website/src/routes/settings/policy.tsx:1)

This path touches every new screen, tab, and dialog with minimal navigation.