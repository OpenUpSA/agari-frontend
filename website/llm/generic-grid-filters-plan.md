# Generic Grid — Filters Plan (Minimal, Format-Agnostic, Prototype-Parity)

Objective
- Design a tiny, generic filter system that:
  - Is format-agnostic (operates on accessors, not field names)
  - Matches prototype visuals/behavior exactly for pathogen grids
  - Minimizes downstream code via a small DSL and registry
  - Can be reused in Submissions, Cases, Log, and Pathogen tables without bespoke code per screen

References
- Prototype hook and filters: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:1), [TableToolbar.tsx](agari-prototype-13/components/features/TableToolbar.tsx:1)
- Current generic grid base: [useDataGrid.ts](website/src/components/custom/grid/useDataGrid.ts:1), [DataGrid.tsx](website/src/components/custom/grid/DataGrid.tsx:1), [columns.ts](website/src/components/custom/grid/columns.ts:1)
- Prototype details catalogued: [prototype-grid-system.md](website/llm/prototype-grid-system.md:1), architecture: [generic-grid-architecture.md](website/llm/generic-grid-architecture.md:1)

---

## 1) Prototype Filter Surface (Complete Set)

Scalar text filters (substring, case-insensitive)
- sampleId, healthReportingFacility, caseIdentifier, geoLocState, geoLocCity, isolateId
  - Source: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:284) and toolbar controls in [TableToolbar.tsx](agari-prototype-13/components/features/TableToolbar.tsx:266)

Date range filters (inclusive of end day)
- collectionDate, symptomOnset, reportingDate, sampleRecievedDate, rdtTestDate, amrTestingDate, sequencingDate
  - Source: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:262), toolbar in [TableToolbar.tsx](agari-prototype-13/components/features/TableToolbar.tsx:274)

Scalar multi-select (exact match)
- country, clade, hostGender, biospecimenType, rdtTestResult, pcrSerogroup, subjectHealthStatus, vaccinationStatus, collectionDevice, purposeOfSampling, pcrToxigenicity, sequencingInstrument, subjectDiseaseOutcome
  - Source: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:292), toolbar controls e.g. Country/Clade/Gender etc.

Array multi-select (ANY-of match)
- diagnosticTechnique[], signsAndSymptoms[], preExistingConditions[], resistanceGenes[]
  - Source: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:306)

Numeric range (inclusive)
- hostAge, sequencingDepth, percentGc (decimal), phredQualityScore, n50, readCoverage, contigCount, assemblyGenomeSize
  - Source: bounds calculation and filters in [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:197)

Geo range (inclusive)
- latitude (-90..90), longitude (-180..180)
  - Source: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:215), toolbar: [LatitudeFilter.tsx](agari-prototype-13/components/features/LatitudeFilter.tsx:1), [LongitudeFilter.tsx](agari-prototype-13/components/features/LongitudeFilter.tsx:1)

Important prototype semantics
- Gated-by-visibility: a filter is applied only when the column is visible
  - Source: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:275)
- Date “to” bound inclusive (set to 23:59:59.999): [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:266)
- Unique options and numeric bounds derive from current raw data slice: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:244)
- Filter changes reset pagination to page 1: [use-pathogen-table.ts](agari-prototype-13/components/hooks/use-pathogen-table.ts:500)

---

## 2) Minimal Generic Model

We separate three concerns:
- A FilterSpec (what type of filter, where to get options/bounds, and the predicate)
- A FilterState (current user input value)
- A small UI control per filter type (shadcn primitives) that binds to state

Registry
- A central registry maps columnId (or filterId) → FilterEntry

Proposed types (public)
- [TypeScript.FilterSpec<T, V>](website/src/components/custom/grid/filters/registry.ts:1)
- [TypeScript.FilterEntry<T, V>](website/src/components/custom/grid/filters/registry.ts:1)
- [TypeScript.FilterRegistry<T>](website/src/components/custom/grid/filters/registry.ts:1)
- [TypeScript.createFilterRegistry<T>()](website/src/components/custom/grid/filters/registry.ts:1)

FilterSpec fields (minimal, per-type):
- id: string (usually columnId)
- type: 'text' | 'dateRange' | 'numberRange' | 'multiSelect' | 'arrayAny' | 'geoRange'
- getValue(row: T): unknown
  - Default: reuse the column accessor; can be overridden for complex cases (e.g., computed)
- options/bounds providers:
  - getOptions?(rows: T[]): readonly string[] (for multiSelect)
  - getBounds?(rows: T[]): { min: number; max: number } (for numberRange)
  - fixed bounds for geoRange; dateRange has no bounds by default
- defaults:
  - defaultValue: V (e.g., '' for text, undefined for dateRange, [] for multiSelect, [min,max] for numberRange)
- predicate(row: T, value: V): boolean
  - Optional; if omitted, a built-in predicate per type is used
- gateByColumnVisibility?: boolean (default true, to preserve prototype behavior)

FilterEntry adds runtime state and bindings:
- value: V
- setValue: React.Dispatch
- spec: FilterSpec
- ui(props): ReactNode
  - Renders the proper control (Text, DateRange, NumberRange, MultiSelect, ArrayAny, GeoRange) with minimal props, using shared shadcn primitives

Grid ownership
- The registry is created alongside the grid and holds state
- Data flow: rows → derive options/bounds → render controls → compute filteredRows via predicates → feed into sorting/paging

---

## 3) Built-in Filter Types and Predicates

Text (substring, case-insensitive)
- Value: string
- Predicate: value === '' OR includesIgnoreCase(toString(cellValue), value)

DateRange (inclusive “to”)
- Value: { from?: Date; to?: Date } | undefined
- Predicate:
  - If no from: pass
  - else: parse(cellDate), keep if cellDate ≥ from && cellDate ≤ toNormalized (23:59:59.999)

NumberRange (inclusive)
- Value: [min, max]
- Bounds: derive via getBounds or from rows
- Predicate: cellValue is number AND min ≤ cellValue ≤ max

MultiSelect (scalar match)
- Value: Set<string> (or string[])
- Predicate: selected.size === 0 OR selected.has(String(cellValue))

ArrayAny (vector match, ANY-of)
- Value: Set<string>
- Predicate: selected.size === 0 OR any(selected ∩ (cellArray.map(String))) is present

GeoRange
- Value: [min, max]
- Bounds: fixed defaults for lat/lon or provided
- Predicate: numeric inclusive range

Uniqueness and bounds helpers
- Unique options per current rows (using accessor): dedup + sort
- Bounds from rows: scan numbers, produce min/max, handle decimals (percentGc requires step of 0.1 in UI)

---

## 4) Tiny DSL for Filters (to match column DSL)

Export factory helpers:
- [TypeScript.f.text<T>()](website/src/components/custom/grid/filters/builders.ts:1)
- [TypeScript.f.dateRange<T>()](website/src/components/custom/grid/filters/builders.ts:1)
- [TypeScript.f.numberRange<T>()](website/src/components/custom/grid/filters/builders.ts:1)
- [TypeScript.f.multiSelect<T>()](website/src/components/custom/grid/filters/builders.ts:1)
- [TypeScript.f.arrayAny<T>()](website/src/components/custom/grid/filters/builders.ts:1)
- [TypeScript.f.geoRange<T>()](website/src/components/custom/grid/filters/builders.ts:1)

Each accepts:
- id (filter id; typically matches column id)
- accessor (getValue: (row) → unknown); default is to look up the column accessor by id
- options/bounds providers (optional; otherwise derived)
- UI options (label, icon, placeholder, step for numbers)
- misc options:
  - gateByColumnVisibility?: boolean (default true)

Example (Pathogen parity)
- Countries: [TypeScript.f.multiSelect<PathogenRow>('country')](website/src/components/custom/grid/filters/builders.ts:1)
- Signs & Symptoms (array field): [TypeScript.f.arrayAny<PathogenRow>('signsAndSymptoms')](website/src/components/custom/grid/filters/builders.ts:1)
- Host Age: [TypeScript.f.numberRange<PathogenRow>('hostAge')](website/src/components/custom/grid/filters/builders.ts:1)
- Collection Date: [TypeScript.f.dateRange<PathogenRow>('collectionDate')](website/src/components/custom/grid/filters/builders.ts:1)
- Latitude: [TypeScript.f.geoRange<PathogenRow>('latitude', { bounds: [-90, 90], step: 0.1 })](website/src/components/custom/grid/filters/builders.ts:1)

---

## 5) UI Controls (shadcn) and Toolbar

Controls
- Each filter type has a compact UI component (Popover + Command or Slider + Inputs) mirroring prototype visuals:
  - Text: “w-40”, optional prefix icon
  - DateRange: button trigger + 2-month calendar
  - MultiSelect, ArrayAny: Popover + Command + Checkbox
  - NumberRange: inputs + slider; decimal step when required
  - GeoRange: inputs + slider with fixed bounds

Auto-rendering toolbar
- [TypeScript.GridToolbar.tsx](website/src/components/custom/grid/GridToolbar.tsx:1) receives:
  - registry (map of id → FilterEntry)
  - optional gateByColumnVisibility (default true; per-filter spec can override)
  - columns and columnVisibility (if gating is enabled)
- Renders controls only for filters whose gate resolves to true

Reset and “isFiltered”
- The registry implements:
  - [TypeScript.registry.reset()](website/src/components/custom/grid/filters/registry.ts:1) to restore defaults and signal pagination reset
  - [TypeScript.registry.isFiltered()](website/src/components/custom/grid/filters/registry.ts:1) to show the Reset button like prototype
- Filter changes notify a “onChange” to reset page to 1 (caller wires to grid.setPagination)

---

## 6) Data Flow and Composition

1) Caller defines columns (with [c.*](website/src/components/custom/grid/columns.ts:103)) and filter specs (with [f.*](website/src/components/custom/grid/filters/builders.ts:1))
2) Caller creates registry with rows:
   - const registry = createFilterRegistry({ rows, columns, specs })
   - registry derives picklist options and bounds based on current rows
3) Filtering happens first: filtered = rows.filter((row) => registry.apply(row, columnVisibility))
4) Pass filtered into [useDataGrid.ts](website/src/components/custom/grid/useDataGrid.ts:1) for sorting/paging
5) Render:
   - <GridToolbar registry={registry} columns={columns} columnVisibility={columnVisibility} />
   - <DataGrid rows={filtered} columns={columns} … />

Note: for maximal simplicity, v1 can skip columnVisibility (always apply filters) and add “gate” behavior as a switch (default true for pathogen). The registry will support both.

---

## 7) Downstream Ergonomics (target “one-liners”)

Submissions (example)
- Columns via c.* (already done)
- Filters: one line per control, no custom predicates needed

Example (illustrative)
- [TypeScript.buildSubmissionsFilters()](website/src/components/custom/grid/examples/submissions.filters.ts:1)
  - return [
    [TypeScript.f.text<SubmissionRow>('name')](website/src/components/custom/grid/filters/builders.ts:1),
    [TypeScript.f.text<SubmissionRow>('technology')](website/src/components/custom/grid/filters/builders.ts:1),
    [TypeScript.f.multiSelect<SubmissionRow>('status', { options: ['processing','ready','failed','published'] })](website/src/components/custom/grid/filters/builders.ts:1),
  ]

Cases (example)
- [TypeScript.f.text<CaseRow>('patientId')](website/src/components/custom/grid/filters/builders.ts:1)
- [TypeScript.f.text<CaseRow>('country')](website/src/components/custom/grid/filters/builders.ts:1)
- [TypeScript.f.multiSelect<CaseRow>('status', { options: [...] })](website/src/components/custom/grid/filters/builders.ts:1)
- [TypeScript.f.multiSelect<CaseRow>('gender', { options: [...] })](website/src/components/custom/grid/filters/builders.ts:1)

Pathogen (parity kit)
- Provide a prebuilt array of filters matching the prototype tabs (using f.* helpers), so the route can import a single config.

---

## 8) File Structure (small and clear)

- Core state/logic (already): [useDataGrid.ts](website/src/components/custom/grid/useDataGrid.ts:1), [DataGrid.tsx](website/src/components/custom/grid/DataGrid.tsx:1), [columns.ts](website/src/components/custom/grid/columns.ts:1)
- Filters:
  - [filters/registry.ts](website/src/components/custom/grid/filters/registry.ts:1) — registry and types
  - [filters/builders.ts](website/src/components/custom/grid/filters/builders.ts:1) — f.* DSL
  - [filters/TextFilter.tsx](website/src/components/custom/grid/filters/TextFilter.tsx:1)
  - [filters/DateRangeFilter.tsx](website/src/components/custom/grid/filters/DateRangeFilter.tsx:1)
  - [filters/NumberRangeFilter.tsx](website/src/components/custom/grid/filters/NumberRangeFilter.tsx:1)
  - [filters/MultiSelectFilter.tsx](website/src/components/custom/grid/filters/MultiSelectFilter.tsx:1)
  - [filters/ArrayAnyFilter.tsx](website/src/components/custom/grid/filters/ArrayAnyFilter.tsx:1)
  - [filters/GeoRangeFilter.tsx](website/src/components/custom/grid/filters/GeoRangeFilter.tsx:1)
- Toolbar:
  - [GridToolbar.tsx](website/src/components/custom/grid/GridToolbar.tsx:1)

All UI mirrors the prototype: Popover+Command, Slider+Inputs, same sizing, same icons where applicable.

---

## 9) Sequencing and Scope

Phase 1 (core filters)
- Implement registry, builders, text, dateRange, numberRange, multiSelect, arrayAny, geoRange
- Implement GridToolbar that:
  - Maps registry entries to controls
  - Gates filters by column visibility when enabled
  - Shows Reset when any filter active
  - Emits onChange to reset pagination

Phase 2 (adoption)
- Submissions and Cases adopt the filter registry (few one-liners)
- Provide a Pathogen “parity kit” spec set (columns + filters) to match demo exactly

Phase 3 (enhancements)
- Optional: export query params for filters (route persistence)
- Optional: server-driven mode (send filter descriptors upstream)

---

## 10) Design Choices (kept minimal)

- Predicate-in-registry approach avoids coupling to any data shape
- Builders encapsulate 95% of common cases; custom behavior is possible via predicate override
- Gated-by-visibility default keeps prototype intuition; can be disabled per-filter for simple grids
- Options and bounds are derived from current rows to keep picklists and sliders meaningful without extra code

---

This plan yields a tiny, reusable filter layer with one-liner ergonomics, preserving prototype functionality and visuals, while keeping the core component dumb and format-agnostic.