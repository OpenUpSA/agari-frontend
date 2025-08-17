# Prototype Pathogen Grid System — Architecture and Behavior

This document captures the end-to-end design of the client-side pathogen samples grid (Cholera, COVID-19, Malaria, TB) from the prototype. It enumerates data shapes, access contexts, filters, sorting/pagination, column visibility, download logging, and UX conventions, with deep links into source.

Primary anchors
- Hook (core state, filtering, sorting, pagination, selection, download): [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:1)
- Grid tab wrapper (wires user and hook to UI): [PathogenSamplesTab.tsx](agari-prototype-13/components/features/pathogens/PathogenSamplesTab.tsx:1)
- Table render + column manager + selection + paging: [PathogensTable.tsx](agari-prototype-13/components/features/PathogensTable.tsx:1)
- Filters toolbar (renders only for visible columns): [TableToolbar.tsx](agari-prototype-13/components/features/TableToolbar.tsx:1)
- Data model + combined dataset: [pathogen-data.ts](agari-prototype-13/data/pathogen-data.ts:1)
- Richest dataset example (Cholera): [cholera-data.ts](agari-prototype-13/data/cholera-data.ts:1)
- App store and permissions: [app-data.ts](agari-prototype-13/data/app-data.ts:1), [organization-data.ts](agari-prototype-13/data/organization-data.ts:1), [permissions.ts](agari-prototype-13/lib/permissions.ts:1)

---

## Data model and datasets

- Type and enums
  - Pathogen row shape: [PathogenData](agari-prototype-13/data/pathogen-data.ts:16)
  - Enumerations (devices, techniques, genes, etc.): [pathogen-data.ts](agari-prototype-13/data/pathogen-data.ts:8)
- Combined data source (in-memory)
  - All pathogen arrays merged to one list: [pathogen-data.ts](agari-prototype-13/data/pathogen-data.ts:70)
- Datasets
  - Cholera (complete coverage of fields, used to validate filter suite): [cholera-data.ts](agari-prototype-13/data/cholera-data.ts:1)
  - COVID-19: [covid-data.ts](agari-prototype-13/data/covid-data.ts:1)
  - Malaria: [malaria-data.ts](agari-prototype-13/data/malaria-data.ts:1)
  - Tuberculosis: [tuberculosis-data.ts](agari-prototype-13/data/tuberculosis-data.ts:1)

Notes
- Many fields are optional by design; filter logic handles undefined values safely.
- Lat/Lon exist on most samples for geo filtering.

---

## Access contexts and visibility model

Raw data derivation lives inside the table hook: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:88)

- Context 4: Explicit sampleIds view
  - When a set of sampleIds is provided (e.g., viewing a download log), restrict to those rows. [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:90)
- Context 3: Submission view
  - When submissionId is provided (e.g., dialog context), restrict to that submission’s rows. [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:95)
- Context 2: Project-scoped grid
  - When projectId is provided, compute user role and filter submissions accordingly:
    - Owner/Admin: all (Draft + Published)
    - Contributor: own Drafts + all Published
    - Viewer: Published only
  - Implementation uses app store and role resolution: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:100), [permissions.ts](agari-prototype-13/lib/permissions.ts:10), [app-data.ts](agari-prototype-13/data/app-data.ts:58)
- Context 1: Pathogen top-level page (no project/submission/sampleIds)
  - Only Published submissions are considered.
  - If user has any role in the relevant project → full visibility of that project’s rows
  - Otherwise include rows for projects with sharingPolicy === "public"
  - Implementation loop: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:131)

App store normalization and seeds
- Normalization of orgs/projects/members/submissions: [app-data.ts](agari-prototype-13/data/app-data.ts:29)
- Download log seeds for demo parity: [app-data.ts](agari-prototype-13/data/app-data.ts:65)
- Member/Project/Submission types: [organization-data.ts](agari-prototype-13/data/organization-data.ts:34)

Permissions
- Role resolution and cross-org visibility rules: [permissions.ts](agari-prototype-13/lib/permissions.ts:10)

---

## Columns and defaults

Columns
- Declarative base column list with sort flags: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:18)

Default visibility
- Default set favors identity + high-signal fields (Sample ID, Collection Date, Country, Clade, Host Age, Resistance Genes). [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:73)

Column groups for the UI selector
- Grouped by domain for quick discoverability: [PathogensTable.tsx](agari-prototype-13/components/features/PathogensTable.tsx:36)

Reset to defaults
- Column visibility reset helper: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:84)
- Column selector "Reset to default" action: [PathogensTable.tsx](agari-prototype-13/components/features/PathogensTable.tsx:215)

---

## Filter system

Central principles
- Filter state lives in the hook; toolbar renders controls only for currently visible columns: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:160), [TableToolbar.tsx](agari-prototype-13/components/features/TableToolbar.tsx:31)
- A filter is applied only if its column is currently visible. This coupling avoids accidental hidden filtering: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:275)

Unique-option sets (computed from rawData)
- Countries, clades, instruments, RDT results, PCR serogroups, etc., are derived per current data slice for contextual picklists: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:244)

Date ranges
- Date range picker with inclusive end-of-day treatment for the "to" date: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:262), UI [DateRangePicker.tsx](agari-prototype-13/components/features/DateRangePicker.tsx:27)

Numeric ranges
- Bounds computed from current data for host age, depth, %GC, Phred, N50, read coverage, contigs, assembly size: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:198)
- State and bounds sync + effects to react to data changes: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:219)

Text filters (substring, case-insensitive)
- Sample ID, reporting facility, case ID, state/province, city, isolate ID: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:285)
- Shared control: [TextFilter.tsx](agari-prototype-13/components/features/TextFilter.tsx:1)

Single/multi-select picklists
- Countries (with flags): [CountryFilter.tsx](agari-prototype-13/components/features/CountryFilter.tsx:1), codes [country-codes.ts](agari-prototype-13/data/country-codes.ts:1)
- Host Gender: [HostGenderFilter.tsx](agari-prototype-13/components/features/HostGenderFilter.tsx:1)
- Biospecimen Type: [BiospecimenTypeFilter.tsx](agari-prototype-13/components/features/BiospecimenTypeFilter.tsx:1)
- RDT result: [RdtResultFilter.tsx](agari-prototype-13/components/features/RdtResultFilter.tsx:1)
- PCR Serogroup: [PcrSerogroupFilter.tsx](agari-prototype-13/components/features/PcrSerogroupFilter.tsx:1)
- Vaccination Status: [VaccinationStatusFilter.tsx](agari-prototype-13/components/features/VaccinationStatusFilter.tsx:1)
- Subject Health Status: [SubjectHealthStatusFilter.tsx](agari-prototype-13/components/features/SubjectHealthStatusFilter.tsx:1)
- Clade: [CladeFilter.tsx](agari-prototype-13/components/features/CladeFilter.tsx:1)
- Generic multi-select helper for many others: [MultiSelectFilter.tsx](agari-prototype-13/components/features/MultiSelectFilter.tsx:1)

Array-field filters (ANY-of semantics)
- diagnosticTechnique, signsAndSymptoms, preExistingConditions, resistanceGenes are matched by checking presence of any selected option: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:306)

Range filters (slider + numeric inputs)
- Host Age: [HostAgeFilter.tsx](agari-prototype-13/components/features/HostAgeFilter.tsx:1)
- % GC: [PercentGcFilter.tsx](agari-prototype-13/components/features/PercentGcFilter.tsx:1)
- Phred Quality Score: [PhredQualityScoreFilter.tsx](agari-prototype-13/components/features/PhredQualityScoreFilter.tsx:1)
- N50: [N50Filter.tsx](agari-prototype-13/components/features/N50Filter.tsx:1)
- Read Coverage: [ReadCoverageFilter.tsx](agari-prototype-13/components/features/ReadCoverageFilter.tsx:1)
- Contig Count: [ContigCountFilter.tsx](agari-prototype-13/components/features/ContigCountFilter.tsx:1)
- Assembly Genome Size: [AssemblySizeFilter.tsx](agari-prototype-13/components/features/AssemblySizeFilter.tsx:1)
- Sequencing Depth: [SequencingDepthFilter.tsx](agari-prototype-13/components/features/SequencingDepthFilter.tsx:1)
- Latitude/Longitude: [LatitudeFilter.tsx](agari-prototype-13/components/features/LatitudeFilter.tsx:1), [LongitudeFilter.tsx](agari-prototype-13/components/features/LongitudeFilter.tsx:1)

Reset UX
- Show contextual "Reset" only when any filter is active: [TableToolbar.tsx](agari-prototype-13/components/features/TableToolbar.tsx:321)
- Reset handler restores defaults and returns to page 1: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:438)

---

## Sorting, pagination, selection

Sorting
- Default sort by Collection Date desc: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:71)
- Sort comparator handles numbers, dates, arrays (joined), strings, nulls: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:338)
- Header triggers sortable columns; icon reflects active column: [PathogensTable.tsx](agari-prototype-13/components/features/PathogensTable.tsx:242)

Pagination
- Client-side paging; page index resets on any filter change: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:500)
- Controls for page size and prev/next: [PathogensTable.tsx](agari-prototype-13/components/features/PathogensTable.tsx:319)
- Page count computed from filtered + sorted data: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:364)

Row selection
- Per-row checkbox keyed by sampleId + tri-state header checkbox ("select all on page"): [PathogensTable.tsx](agari-prototype-13/components/features/PathogensTable.tsx:230)
- Selected count display (respects whether selection is shown): [PathogensTable.tsx](agari-prototype-13/components/features/PathogensTable.tsx:312)

---

## Column manager UX

- Grouped column selector with search input; toggles reflect columnVisibility: [PathogensTable.tsx](agari-prototype-13/components/features/PathogensTable.tsx:152)
- Reset to defaults entry anchored at the bottom of the dropdown: [PathogensTable.tsx](agari-prototype-13/components/features/PathogensTable.tsx:215)
- Visible column computation via baseColumns filtered by columnVisibility: [PathogensTable.tsx](agari-prototype-13/components/features/PathogensTable.tsx:120)

---

## Download behavior

- Availability
  - Download is hidden for submission/sampleIds contexts; available for pathogen and project contexts: [PathogenSamplesTab.tsx](agari-prototype-13/components/features/pathogens/PathogenSamplesTab.tsx:39)
- Operation
  - Collect selected row IDs, group by project, create a DownloadLog per project, and push a "Downloaded" entry into current member’s activity log; then generate CSV with all base columns and trigger download; finally clear selection: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:504)
- CSV
  - Headers from baseColumns; arrays joined by semicolons; blank if undefined: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:546)

---

## Geo and country details

- Country filter with flag images via ISO mapping: [CountryFilter.tsx](agari-prototype-13/components/features/CountryFilter.tsx:1), map [country-codes.ts](agari-prototype-13/data/country-codes.ts:1)
- Lat/Lon bounds fixed to [-90, 90] and [-180, 180]; default to full span; step 0.1 for precision: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:215)

---

## Performance and UX safeguards

- All operations (filtering, sorting, paging) are client-side and heavily memoized: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:262)
- Filter changes reset page index to avoid empty pages: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:500)
- Sorting treats nulls consistently and supports array/string/number/date fields: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:344)

---

## Implementation patterns and conventions

- Filter application is conditional on column visibility to prevent hidden, confusing filters: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:275)
- Unique option sets and numeric bounds are computed from the current rawData slice to keep picklists and ranges meaningful: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:244)
- Toolbar renders only controls for visible columns, keeping UI compact: [TableToolbar.tsx](agari-prototype-13/components/features/TableToolbar.tsx:35)

---

## Porting notes (prototype → production)

While the prototype is fully client-side, production code should replicate:
- Data scoping and role-based access rules from the contexts: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:88), [permissions.ts](agari-prototype-13/lib/permissions.ts:10)
- Column grouping/selector UX and default visibility: [PathogensTable.tsx](agari-prototype-13/components/features/PathogensTable.tsx:152), [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:73)
- Filter semantics (date inclusivity, ANY-of array fields, numeric ranges with data-driven bounds): [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:262)
- Reset logic and page reset on filter changes: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:438)
- Download workflow (group by project, record logs, CSV): [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:504)

Recommended production adjustments
- Move filtering/sorting/pagination to server for large datasets; mirror query params to server contracts.
- Keep UI contracts of toolbar and column manager; preserve column-visibility coupling for filters.
- Enforce permissions server-side; keep client-side guards as defense-in-depth.
- Provide export endpoints and server-side logging for downloads; preserve CSV columns mapping baseColumns.

---

## Glossary of key fields

- Clinical: subjectHealthStatus, signsAndSymptoms, preExistingConditions, vaccinationStatus, subjectDiseaseOutcome
- Diagnostics: rdtTestResult, rdtTestDate, pcrSerogroup, pcrToxigenicity, diagnosticTechnique
- Sequencing/QC: sequencingInstrument, sequencingDate, sequencingDepth, phredQualityScore, n50, percentGc, readCoverage, contigCount, assemblyGenomeSize
- Geo: country, geoLocState, geoLocCity, latitude, longitude
- Admin: healthReportingFacility, reportingDate, caseIdentifier, isolateId, amrTestingDate
- Sample meta: biospecimenType, collectionDate, sampleRecievedDate, collectionDevice, purposeOfSampling