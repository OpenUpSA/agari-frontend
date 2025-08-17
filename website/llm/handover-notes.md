# Handover Notes — Context, Prototype Deep Dive, New Work Summary, and Gaps Checklist

This document is the definitive handover for the Settings and Project work. It covers:
- Context of both projects (the prototype and the production site)
- An exhaustive explanation of the prototype
- A brief summary of the new pieces added to the production site
- A checklist of prototype screens/flows that do not yet exist in the production site

Use the linked files to jump directly into implementation details.

--------------------------------------------------------------------------------

1) Context: Prototype vs. Production

Prototype (“agari-prototype-13”)
- Purpose: A fully client-side SPA used to explore UX, data model shape, permissions, and flows for a pathogen project tracker (Cholera, COVID-19, Malaria, TB).
- Tech:
  - React + TypeScript; hash-based routing with window.location.hash; Tailwind CSS in-browser config; no bundler beyond Vite for dev.
  - All data client-side using mock TypeScript modules.
  - Authentication is simulated (two-step email/password) with localStorage.
  - Permissions modeled client-side with a dedicated module.
- Entry points:
  - [index.html](agari-prototype-13/index.html:1)
  - [index.tsx](agari-prototype-13/index.tsx:1)
  - [App.tsx](agari-prototype-13/App.tsx:1) (router, auth gate, layout)
- Design intent: show “everything” quickly (routes, tabs, dialogs, tables, filters), even if all logic is client-side.

Production (“website”)
- Purpose: The real application codebase with:
  - TanStack Router file-based routing
  - TanStack React Query for data fetching/caching
  - shadcn-style primitives under components/ui (strict separation)
  - Compound (custom) components under components/custom
  - Storybook as a first-class documentation/testing surface
- Services:
  - A strict mock-service (Bun) for endpoints that simulate realistic HTTP, including outbound email (SendGrid) for invite flows
- Entry points:
  - Routes under [src/routes](website/src/routes/__root.tsx:1)
  - shadcn primitives under [components/ui](website/src/components/ui/tabs.tsx:1)
  - Compound components under [components/custom](website/src/components/custom/index.ts:1)
  - Mock server under [mock-service](mock-service/index.ts:1)

Why both are useful
- Prototype validates flows, IA, and UX quickly with zero backend dependencies.
- Production translates validated flows into a scalable architecture (routing + data fetching + composition + storybook), with a mock-service to simulate server contracts.

--------------------------------------------------------------------------------

2) Prototype Deep Dive (everything known)

High-level goals
- Provide a pathogen project tracker that allows org teams to:
  - Browse pathogen samples (Cholera, COVID-19, Malaria, Tuberculosis)
  - Manage projects, submissions, members, and policy
  - View case and activity logs
  - Enforce access restrictions by role
- Runs entirely in browser; “database” is TypeScript modules under /data.

Routing and auth
- Hash-based routing:
  - Default route: #/cholera
  - Unknown routes redirect to /cholera
  - Handled in [App.tsx](agari-prototype-13/App.tsx:16)
- Routes (top level):
  - /cholera, /covid-19, /malaria, /tuberculosis
  - /projects, /projects/:id
  - /settings (guarded)
  - /profile
- Auth:
  - Gate sits in [App.tsx](agari-prototype-13/App.tsx:39)
  - Two-step Login → Password (fake backend) via:
    - [LoginPage.tsx](agari-prototype-13/components/pages/LoginPage.tsx:1)
    - [PasswordPage.tsx](agari-prototype-13/components/pages/PasswordPage.tsx:1)
  - Password is fixed (“hominum”) — localStorage persists auth state
  - Persona switching to test permissions (Profile page)

Global providers and layout
- ThemeProvider (dark/light/system) stored in localStorage:
  - [ThemeProvider.tsx](agari-prototype-13/components/providers/ThemeProvider.tsx:1), initial class set by [index.html](agari-prototype-13/index.html:8)
- UserProvider:
  - Manages current user, localStorage, and simple auth
  - [UserProvider.tsx](agari-prototype-13/components/providers/UserProvider.tsx:1)
- Header:
  - Global nav across disease pages, projects, settings/profile
  - [Header.tsx](agari-prototype-13/components/layout/Header.tsx:1)
  - Theme toggle button present:
    - [ThemeToggleButton.tsx](agari-prototype-13/components/features/ThemeToggleButton.tsx:1)

Permissions
- Centralized logic:
  - [permissions.ts](agari-prototype-13/lib/permissions.ts:1)
  - Calculates effective roles for orgs and projects: Owner, Admin, Member, with subtype scopes (e.g., Admin with all_projects)
- Used by:
  - Settings access (must be Owner or Admin(all_projects))
  - Project-level role calculations (e.g., members table permissions)
- Role and user helpers:
  - [user.ts](agari-prototype-13/lib/user.ts:1)
  - [data-access.ts](agari-prototype-13/lib/data-access.ts:1)

Data model and data sources
- Mock data under /data:
  - Organization + projects + members:
    - [organization-data.ts](agari-prototype-13/data/organization-data.ts:1)
    - [projects-data.ts](agari-prototype-13/data/projects-data.ts:1)
  - Per-pathogen samples:
    - [pathogen-data.ts](agari-prototype-13/data/pathogen-data.ts:1)
    - [cholera-data.ts](agari-prototype-13/data/cholera-data.ts:1)
    - [covid-data.ts](agari-prototype-13/data/covid-data.ts:1)
    - [malaria-data.ts](agari-prototype-13/data/malaria-data.ts:1)
    - [tuberculosis-data.ts](agari-prototype-13/data/tuberculosis-data.ts:1)
- App config:
  - [app-data.ts](agari-prototype-13/data/app-data.ts:1)
  - [settings-data.ts](agari-prototype-13/data/settings-data.ts:1)

Pathogen area (Cholera/Covid/Malaria/TB)
- Pages:
  - [CholeraPage.tsx](agari-prototype-13/components/pages/CholeraPage.tsx:1)
  - [CovidPage.tsx](agari-prototype-13/components/pages/CovidPage.tsx:1)
  - [MalariaPage.tsx](agari-prototype-13/components/pages/MalariaPage.tsx:1)
  - [TuberculosisPage.tsx](agari-prototype-13/components/pages/TuberculosisPage.tsx:1)
- Tabs within page:
  - Dashboard (counts/charts placeholders):
    - [PathogenDashboardTab.tsx](agari-prototype-13/components/features/pathogens/PathogenDashboardTab.tsx:1), [DashboardPlaceholder.tsx](agari-prototype-13/components/features/DashboardPlaceholder.tsx:1)
  - Samples (rich table + deep filters):
    - [PathogenSamplesTab.tsx](agari-prototype-13/components/features/pathogens/PathogenSamplesTab.tsx:1)
    - Table:
      - [PathogensTable.tsx](agari-prototype-13/components/features/PathogensTable.tsx:1)
      - Toolbar with filters:
        - [TableToolbar.tsx](agari-prototype-13/components/features/TableToolbar.tsx:1)
        - Text, Date Range:
          - [TextFilter.tsx](agari-prototype-13/components/features/TextFilter.tsx:1), [DateRangePicker.tsx](agari-prototype-13/components/features/DateRangePicker.tsx:1)
        - Geography:
          - [CountryFilter.tsx](agari-prototype-13/components/features/CountryFilter.tsx:1), [LatitudeFilter.tsx](agari-prototype-13/components/features/LatitudeFilter.tsx:1), [LongitudeFilter.tsx](agari-prototype-13/components/features/LongitudeFilter.tsx:1)
        - Host metadata:
          - [HostAgeFilter.tsx](agari-prototype-13/components/features/HostAgeFilter.tsx:1), [HostGenderFilter.tsx](agari-prototype-13/components/features/HostGenderFilter.tsx:1), [SubjectHealthStatusFilter.tsx](agari-prototype-13/components/features/SubjectHealthStatusFilter.tsx:1), [VaccinationStatusFilter.tsx](agari-prototype-13/components/features/VaccinationStatusFilter.tsx:1), [RdtResultFilter.tsx](agari-prototype-13/components/features/RdtResultFilter.tsx:1)
        - Genomics/QC:
          - [CladeFilter.tsx](agari-prototype-13/components/features/CladeFilter.tsx:1), [AssemblySizeFilter.tsx](agari-prototype-13/components/features/AssemblySizeFilter.tsx:1), [ContigCountFilter.tsx](agari-prototype-13/components/features/ContigCountFilter.tsx:1), [N50Filter.tsx](agari-prototype-13/components/features/N50Filter.tsx:1), [PercentGcFilter.tsx](agari-prototype-13/components/features/PercentGcFilter.tsx:1), [PhredQualityScoreFilter.tsx](agari-prototype-13/components/features/PhredQualityScoreFilter.tsx:1), [ReadCoverageFilter.tsx](agari-prototype-13/components/features/ReadCoverageFilter.tsx:1), [SequencingDepthFilter.tsx](agari-prototype-13/components/features/SequencingDepthFilter.tsx:1)
        - Shared multi-select helper:
          - [MultiSelectFilter.tsx](agari-prototype-13/components/features/MultiSelectFilter.tsx:1)
- Key takeaway: The prototype contains an end-to-end pathogen exploration UX with a very rich filter set, entirely client-side.

Projects area
- Projects list:
  - [ProjectsPage.tsx](agari-prototype-13/components/pages/ProjectsPage.tsx:1)
  - Cards + “New project” modal:
    - [ProjectCard.tsx](agari-prototype-13/components/features/ProjectCard.tsx:1)
    - [NewProjectDialog.tsx](agari-prototype-13/components/features/NewProjectDialog.tsx:1)
- Project detail (tabs):
  - [ProjectDetailPage.tsx](agari-prototype-13/components/pages/ProjectDetailPage.tsx:1)
  - Tabs and components:
    - Details: [ProjectDetailsTab.tsx](agari-prototype-13/components/features/project-detail/ProjectDetailsTab.tsx:1)
    - Submissions: [ProjectSubmissionsTab.tsx](agari-prototype-13/components/features/project-detail/ProjectSubmissionsTab.tsx:1)
      - Cards and dialogs:
        - [SubmissionCard.tsx](agari-prototype-13/components/features/project-detail/SubmissionCard.tsx:1)
        - [NewUploadDialog.tsx](agari-prototype-13/components/features/project-detail/NewUploadDialog.tsx:1)
        - [ViewSubmissionDataDialog.tsx](agari-prototype-13/components/features/project-detail/ViewSubmissionDataDialog.tsx:1)
        - [PublishedDetailsDialog.tsx](agari-prototype-13/components/features/project-detail/PublishedDetailsDialog.tsx:1)
        - [DownloadDetailsDialog.tsx](agari-prototype-13/components/features/project-detail/DownloadDetailsDialog.tsx:1)
    - Cases: [ProjectCasesTab.tsx](agari-prototype-13/components/features/project-detail/ProjectCasesTab.tsx:1)
    - Activity Log: [ProjectLogTab.tsx](agari-prototype-13/components/features/project-detail/ProjectLogTab.tsx:1)
      - [ActivityLogTable.tsx](agari-prototype-13/components/features/ActivityLogTable.tsx:1), [ActivityLogDialog.tsx](agari-prototype-13/components/features/ActivityLogDialog.tsx:1)
    - Project Settings: [ProjectSettingsTab.tsx](agari-prototype-13/components/features/project-detail/ProjectSettingsTab.tsx:1)
      - [ProjectMembersTable.tsx](agari-prototype-13/components/features/ProjectMembersTable.tsx:1)
      - Invite: [InviteMembersDialog.tsx](agari-prototype-13/components/features/InviteMembersDialog.tsx:1)

Settings (organization-level)
- Guarded route /settings:
  - [SettingsPage.tsx](agari-prototype-13/components/pages/SettingsPage.tsx:1)
  - Tabs:
    - Organization: [OrganisationSettingsTab.tsx](agari-prototype-13/components/features/settings/OrganisationSettingsTab.tsx:1)
    - Members: [MembersSettingsTab.tsx](agari-prototype-13/components/features/settings/MembersSettingsTab.tsx:1)
      - Shared org members table + invite dialog (see above)
    - Policy: [PolicySettingsTab.tsx](agari-prototype-13/components/features/settings/PolicySettingsTab.tsx:1)

Profile and persona switching
- Profile page /profile shows user details:
  - [UserProfilePage.tsx](agari-prototype-13/components/pages/UserProfilePage.tsx:1)
- Persona switching + edit profile:
  - [PersonaSwitcherDialog.tsx](agari-prototype-13/components/features/PersonaSwitcherDialog.tsx:1)
  - [EditProfileDialog.tsx](agari-prototype-13/components/features/EditProfileDialog.tsx:1)

The essence
- Prototype is comprehensive: multi-disease exploration (rich filters), full projects + tabs + dialogs, organization settings + members + policy, persona switching, and strong permissions modeling.

--------------------------------------------------------------------------------

3) Brief Summary of New Work in Production

Routing and composition (TanStack)
- Settings:
  - Nested settings with guarded access in [/_layout.tsx](website/src/routes/settings/_layout.tsx:1)
  - Organization/Members/Policy deep links under /settings/*
- Projects:
  - Nested project tabs:
    - [/_layout.tsx](website/src/routes/projects/$id/_layout.tsx:1) + [ProjectTabs.tsx](website/src/components/custom/project/ProjectTabs.tsx:1)
    - Details/Submissions/Cases/Log/Settings routes under /projects/$id/*

Compound components (custom)
- Settings:
  - [OrganisationSettingsPanel.tsx](website/src/components/custom/settings/OrganisationSettingsPanel.tsx:1)
  - [OrganizationMembersTable.tsx](website/src/components/custom/settings/OrganizationMembersTable.tsx:1)
  - [InviteMembersDialog.tsx](website/src/components/custom/settings/InviteMembersDialog.tsx:1)
  - [PolicySettingsPanel.tsx](website/src/components/custom/settings/PolicySettingsPanel.tsx:1)
  - [AccessDeniedNotice.tsx](website/src/components/custom/AccessDeniedNotice.tsx:1), [SettingsSkeleton.tsx](website/src/components/custom/settings/SettingsSkeleton.tsx:1)
- Projects:
  - [ProjectDetailsPanel.tsx](website/src/components/custom/project/ProjectDetailsPanel.tsx:1)
  - [ProjectSubmissionsPanel.tsx](website/src/components/custom/project/ProjectSubmissionsPanel.tsx:1)
  - Submissions dialogs: [NewUploadDialog.tsx](website/src/components/custom/project/submissions/NewUploadDialog.tsx:1), [ViewSubmissionDataDialog.tsx](website/src/components/custom/project/submissions/ViewSubmissionDataDialog.tsx:1), [DownloadDetailsDialog.tsx](website/src/components/custom/project/submissions/DownloadDetailsDialog.tsx:1), [PublishedDetailsDialog.tsx](website/src/components/custom/project/submissions/PublishedDetailsDialog.tsx:1)
  - [ProjectCasesPanel.tsx](website/src/components/custom/project/ProjectCasesPanel.tsx:1)
  - [ProjectLogPanel.tsx](website/src/components/custom/project/ProjectLogPanel.tsx:1)
  - [ProjectSettingsPanel.tsx](website/src/components/custom/project/ProjectSettingsPanel.tsx:1)

Mock service (strict)
- Endpoints for projects, submissions, cases, activity, and project-level settings:
  - [index.ts](mock-service/index.ts:1)
- Strict behavior for invites; Endpoints simulate server delays and return realistic payloads.

Data wiring (React Query)
- Reads and writes wired in routes:
  - Details: [details.tsx](website/src/routes/projects/$id/details.tsx:1)
  - Submissions (list + dialogs): [submissions.tsx](website/src/routes/projects/$id/submissions.tsx:1)
  - Cases: [cases.tsx](website/src/routes/projects/$id/cases.tsx:1)
  - Activity: [log.tsx](website/src/routes/projects/$id/log.tsx:1)
  - Project Settings: [settings.tsx](website/src/routes/projects/$id/settings.tsx:1)

Storybook
- Screens under “Screens/Project/*”
- Components (custom) under “Components (custom)/Project/*” and existing Settings stories under “Screens/Settings/*”

--------------------------------------------------------------------------------

4) Checklist: Prototype items not yet present in Production

Pathogen exploration (major gap)
- Disease pages and routes:
  - #/cholera, #/covid-19, #/malaria, #/tuberculosis (plus default redirect)
  - Pages: [CholeraPage.tsx](agari-prototype-13/components/pages/CholeraPage.tsx:1), [CovidPage.tsx](agari-prototype-13/components/pages/CovidPage.tsx:1), [MalariaPage.tsx](agari-prototype-13/components/pages/MalariaPage.tsx:1), [TuberculosisPage.tsx](agari-prototype-13/components/pages/TuberculosisPage.tsx:1)
- Tabs and components:
  - Dashboard: [PathogenDashboardTab.tsx](agari-prototype-13/components/features/pathogens/PathogenDashboardTab.tsx:1)
  - Samples table with full filter suite:
    - [PathogenSamplesTab.tsx](agari-prototype-13/components/features/pathogens/PathogenSamplesTab.tsx:1), [PathogensTable.tsx](agari-prototype-13/components/features/PathogensTable.tsx:1), [TableToolbar.tsx](agari-prototype-13/components/features/TableToolbar.tsx:1)
    - Filters to be ported (non-exhaustive):
      - Text/date: [TextFilter.tsx](agari-prototype-13/components/features/TextFilter.tsx:1), [DateRangePicker.tsx](agari-prototype-13/components/features/DateRangePicker.tsx:1)
      - Geography: [CountryFilter.tsx](agari-prototype-13/components/features/CountryFilter.tsx:1), [LatitudeFilter.tsx](agari-prototype-13/components/features/LatitudeFilter.tsx:1), [LongitudeFilter.tsx](agari-prototype-13/components/features/LongitudeFilter.tsx:1)
      - Host metadata: [HostAgeFilter.tsx](agari-prototype-13/components/features/HostAgeFilter.tsx:1), [HostGenderFilter.tsx](agari-prototype-13/components/features/HostGenderFilter.tsx:1), [SubjectHealthStatusFilter.tsx](agari-prototype-13/components/features/SubjectHealthStatusFilter.tsx:1), [VaccinationStatusFilter.tsx](agari-prototype-13/components/features/VaccinationStatusFilter.tsx:1), [RdtResultFilter.tsx](agari-prototype-13/components/features/RdtResultFilter.tsx:1)
      - Genomics/QC: [CladeFilter.tsx](agari-prototype-13/components/features/CladeFilter.tsx:1), [AssemblySizeFilter.tsx](agari-prototype-13/components/features/AssemblySizeFilter.tsx:1), [ContigCountFilter.tsx](agari-prototype-13/components/features/ContigCountFilter.tsx:1), [N50Filter.tsx](agari-prototype-13/components/features/N50Filter.tsx:1), [PercentGcFilter.tsx](agari-prototype-13/components/features/PercentGcFilter.tsx:1), [PhredQualityScoreFilter.tsx](agari-prototype-13/components/features/PhredQualityScoreFilter.tsx:1), [ReadCoverageFilter.tsx](agari-prototype-13/components/features/ReadCoverageFilter.tsx:1), [SequencingDepthFilter.tsx](agari-prototype-13/components/features/SequencingDepthFilter.tsx:1)
- Status in production: not implemented (no pathogen routes/tables/filters).

Persona switching and profile dialogs
- Persona switcher and edit profile:
  - [PersonaSwitcherDialog.tsx](agari-prototype-13/components/features/PersonaSwitcherDialog.tsx:1), [EditProfileDialog.tsx](agari-prototype-13/components/features/EditProfileDialog.tsx:1)
- Production /profile is basic; persona switching not implemented.

Projects list parity
- Prototype has full cards and new project creation:
  - [ProjectCard.tsx](agari-prototype-13/components/features/ProjectCard.tsx:1), [NewProjectDialog.tsx](agari-prototype-13/components/features/NewProjectDialog.tsx:1)
- Production “Projects index” exists as a placeholder screen/story; card grid and dialog not ported.

Project settings (membership at project scope)
- Prototype Project Settings includes project-level members table + invite:
  - [ProjectSettingsTab.tsx](agari-prototype-13/components/features/project-detail/ProjectSettingsTab.tsx:1), [ProjectMembersTable.tsx](agari-prototype-13/components/features/ProjectMembersTable.tsx:1)
- Production ProjectSettingsPanel currently surfaces “allowUploads/requireApproval/notifyOnUpload” switches (org membership is in org Settings). Project-scoped membership management not implemented.

Permissions parity
- Prototype uses [permissions.ts](agari-prototype-13/lib/permissions.ts:1) to compute effective roles and scopes (Owner/Admin(all_projects)/Member plus per-project overrides).
- Production currently uses a simple guard in Settings layout. Full effective-role calculations and per-screen checks not yet implemented.

Misc pathogen dashboard visualizations
- Dashboard placeholder exists in prototype; no production equivalent dashboards (pathogen) currently.

Summary of “done” vs “missing”
- Done (Production):
  - Org Settings (Org/Members/Policy), strict invite flow
  - Project tabs (Details, Submissions with dialogs, Cases, Activity Log, Project Settings) + API wiring + stories
- Missing (Production):
  - Entire pathogen exploration module (pages, tabs, tables, filter suite, dashboard)
  - Persona switcher + edit profile dialogs
  - Projects page parity (cards + “New project” dialog)
  - Project-scoped member management inside Project Settings
  - Robust permission calculator equivalent to prototype’s permissions.ts

--------------------------------------------------------------------------------

Appendices

Docs to read next
- Sitemap: [sitemap.md](website/llm/sitemap.md:1)
- Coding guidelines: [coding-guidelines.md](website/llm/coding-guidelines.md:1)
- Recipes and processes: [recipes-and-processes.md](website/llm/recipes-and-processes.md:1)

Key code anchors
- Mock service: [index.ts](mock-service/index.ts:1)
- Project Submissions integration pattern: [submissions.tsx](website/src/routes/projects/$id/submissions.tsx:1)
- Settings guard + tabs: [/_layout.tsx](website/src/routes/settings/_layout.tsx:1), [SettingsTabs.tsx](website/src/components/custom/settings/SettingsTabs.tsx:1)