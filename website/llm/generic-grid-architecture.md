# Generic Grid and Filters — Minimal, Format-Agnostic Architecture

Goal: Provide a single, dumb, highly reusable grid + filters stack that:
- Is format-agnostic (works with any row type/shape with accessors)
- Minimizes downstream code (screens/components provide only config + data)
- Matches the prototype visually and functionally (no virtualization, paginated + filtered)
- Can replace existing grids incrementally (Project Submissions, Cases, Activity, etc.)

Primary deliverables (proposed files)
- Core hook (state + logic): [useDataGrid.ts](website/src/components/composable/grid/useDataGrid.ts:1)
- Core UI components:
  - Grid table: [DataGrid.tsx](website/src/components/composable/grid/DataGrid.tsx:1)
  - Toolbar (auto-renders filters): [GridToolbar.tsx](website/src/components/composable/grid/GridToolbar.tsx:1)
  - Column manager dropdown: [GridColumnManager.tsx](website/src/components/composable/grid/GridColumnManager.tsx:1)
- Filters library (generic, shadcn-based): [filters/*](website/src/components/composable/grid/filters/index.ts:1)
- CSV/export helper: [exporters/csv.ts](website/src/components/composable/grid/exporters/csv.ts:1)

Reference parity
- Prototype feature model captured in: [prototype-grid-system.md](website/llm/prototype-grid-system.md:1)
- Visual parity adheres to the same groups/UX as: [PathogensTable.tsx](agari-prototype-13/components/features/PathogensTable.tsx:1), [TableToolbar.tsx](agari-prototype-13/components/features/TableToolbar.tsx:1)

---

## 1) Design Principles

- Dumb core: The grid stack does not fetch data. Screens/routes fetch/shape data and pass to the grid.
- Format-agnostic: Columns use accessors; filter predicates operate on accessor-returned values, not fixed field names.
- Minimal downstream code: Consumers supply:
  - rows (array of any T)
  - columns config (accessors + meta: header, sortable, filter type, group)
  - filter registry entries (only when needed, otherwise inferred sugar)
  - optional download/log hooks
- One source of truth: [useDataGrid.ts](website/src/components/composable/grid/useDataGrid.ts:1) manages sorting, filtering, paging, selection, column visibility, and exposes derived slices.

---

## 2) Public API (high-level, no code)

DataGrid (UI)
- Props:
  - rows: T[]
  - columns: ColumnDef<T>[]
  - getRowId(row: T): string
  - state: from useDataGrid (sorting, pagination, selection, columnVisibility, isFiltered)
  - actions: { onToggleColumn(id), onDownload(), onResetFilters() }
  - options:
    - showDownload?: boolean
    - showRowSelection?: boolean
    - groups?: ColumnGroup[] (for the column manager grouping UI)
  - renderers (optional):
    - renderCell?(row, column, value): ReactNode
    - renderHeader?(column): ReactNode

GridToolbar (UI)
- Props:
  - registry: FilterRegistry<T>
  - columns: ColumnDef<T>[]
  - visibility: Record<ColumnId, boolean>
  - state bindings from useDataGrid (filter values + setters)
  - only renders controls for visible columns, preserving parity with the prototype behavior

useDataGrid (Hook)
- Inputs:
  - rows: T[]
  - columns: ColumnDef<T>[]
  - registry: FilterRegistry<T>
  - initial options: pageSize, default sort, default column visibility, etc.
- Outputs:
  - visibleColumns, columnVisibility + setters + reset
  - sorting + setSorting + handleSort(columnId)
  - pagination { pageIndex, pageSize } + setPagination + pageCount
  - selection (row IDs) + setSelection
  - filter state (per registry)
  - derived rows: filteredRows, sortedRows, paginatedRows
  - isFiltered, resetFilters()
  - downloadSelected(): returns { headers, rows } for exporter consumption

CSV Exporter
- csvFrom(rows: T[], columns: ColumnDef<T>[], getCell: (row, col) => unknown): string
- Client-level logging hook remains at the caller level for now (we provide an optional onAfterExport callback to integrate logs, mirroring prototype).

---

## 3) Columns and Accessors

ColumnDef<T> (shape)
- id: string (stable)
- header: string
- accessor:
  - key?: string (shorthand path; if present, default accessor = row[key])
  - get?(row: T): unknown (takes precedence; format-agnostic)
- sortable?: boolean
- sortBy?:
  - 'text' | 'number' | 'date' | custom comparator
- filter?: FilterSpec<T> | string (registry key)
  - 'text' | 'dateRange' | 'numberRange' | 'multiSelect' | 'arrayAny' | 'geoRange' | ...
- group?: string (UI grouping in column manager, e.g., “QC Metrics”, “Clinical”, “Location”)
- hiddenByDefault?: boolean
- cellClassName?: string (styling hook)
- csvTransform?(value): string (csv formatting override)

Notes
- If no filter is assigned, column contributes no toolbar control.
- Column defaults mirror prototype “default visible” set for Pathogen grids; projects can override per use-case.

---

## 4) Filter Registry

FilterRegistry<T> is a map: columnId -> FilterBinding<T>

FilterBinding<T> (conceptual)
- type: 'text' | 'dateRange' | 'numberRange' | 'multiSelect' | 'arrayAny' | 'geoRange'
- value + setValue: bound by useDataGrid
- predicate(row: T, column: ColumnDef<T>, value): boolean
  - Runs against accessor-produced value
  - Should be guarded by column visibility (apply only when visible)
- ui(props): ReactNode
  - Renders a standard control (TextFilter, DateRangePicker, MultiSelect, RangeSlider) using shadcn
  - GridToolbar wires these automatically
- options provider (for picklists):
  - getOptions?(rows: T[]): readonly string[]
  - Alternatively, static options?: readonly string[]

Provided core filters (parity with prototype)
- text: substring-insensitive predicate
- dateRange: inclusive end-of-day semantics
- numberRange: min/max bounds; clamp + inputs + slider
- multiSelect: any-of match for scalar values
- arrayAny: any-of match for array-typed cells
- geoRange: latitude/longitude ranges with fixed bounds

UI controls live under:
- [filters/TextFilter.tsx](website/src/components/composable/grid/filters/TextFilter.tsx:1)
- [filters/DateRangeFilter.tsx](website/src/components/composable/grid/filters/DateRangeFilter.tsx:1)
- [filters/NumberRangeFilter.tsx](website/src/components/composable/grid/filters/NumberRangeFilter.tsx:1)
- [filters/MultiSelectFilter.tsx](website/src/components/composable/grid/filters/MultiSelectFilter.tsx:1)
- [filters/ArrayAnyFilter.tsx](website/src/components/composable/grid/filters/ArrayAnyFilter.tsx:1)
- [filters/GeoRangeFilter.tsx](website/src/components/composable/grid/filters/GeoRangeFilter.tsx:1)

Sugar
- If a column declares filter: 'multiSelect' and no options provider, registry auto-computes unique options from current rows via the accessor.
- Bounds for numberRange can be auto-derived from current rows unless provided.

---

## 5) Visual Parity

Match the prototype exactly:
- Column groups and selector UX replicate: [PathogensTable.tsx](agari-prototype-13/components/features/PathogensTable.tsx:152)
- Toolbar shows controls only for visible columns: [TableToolbar.tsx](agari-prototype-13/components/features/TableToolbar.tsx:31)
- Sorting icons and header interactions mirror prototype affordances
- Selection model: per-row checkbox + tri-state header checkbox
- Paging controls: rows-per-page (10/25/50), page label, prev/next

Foundational UI primitives use existing shadcn components in website:
- Tabs/Dialog/Skeleton/Select/Popover/Table/Checkbox/Input/etc. under [components/ui/*](website/src/components/ui/tabs.tsx:1)

---

## 6) Behavior and Semantics

Filtering
- Column-visibility-gated filters (apply only when the column is visible), preserving prototype behavior
- Multiple filters combine via AND
- Multi-select and arrayAny use “any selected option appears in the cell” semantics

Sorting
- Default column + direction configurable (prototype default: collectionDate desc)
- Type-aware comparators; columns can override

Pagination
- Client-side only (no virtualization)
- Filter changes reset page index to 0

Selection
- Maintains selected row IDs; header checkbox acts on the current page slice
- Selection state cleared after export (configurable)

Download/Export
- DataGrid exposes selection via useDataGrid
- CSV exporter provided; caller can hook onAfterExport for logging side-effects (e.g., activity logs) to mirror prototype
  - Prototype parity detail in: [prototype-grid-system.md](website/llm/prototype-grid-system.md:1)

Accessibility
- Inputs are keyboard-accessible; dialogs/popovers support focus trap and escape close
- Header/action buttons receive aria labels

---

## 7) Minimal Downstream Usage

Screens/panels implement:
1) Fetch data (React Query or other)
2) Provide columns config and minimal registry entries (only where deviations from defaults are required)
3) Render:
   - const grid = useDataGrid({ rows, columns, registry, getRowId })
   - <GridToolbar registry={registry} columns={columns} visibility={grid.columnVisibility} ... />
   - <DataGrid rows={rows} columns={columns} state={grid} options={{ showDownload, showRowSelection }} />

No domain-specific filter components in downstream code; only configuration.

---

## 8) Replacement Plan (Submissions, Cases, Activity, Pathogen)

Targets to refactor to the generic grid:
- Project:
  - [ProjectSubmissionsPanel.tsx](website/src/components/custom/project/ProjectSubmissionsPanel.tsx:1)
  - [ProjectCasesPanel.tsx](website/src/components/custom/project/ProjectCasesPanel.tsx:1)
  - [ProjectLogPanel.tsx](website/src/components/custom/project/ProjectLogPanel.tsx:1)
- Pathogen (new in production):
  - Pathogen grids replicate prototype using the same groups/filters/columns but now via generic configs

Migration steps
1) Implement the generic stack under [website/src/components/composable/grid/*](website/src/components/composable/grid/useDataGrid.ts:1)
2) Create panel-specific configs:
   - submissions.columns.ts / submissions.registry.ts
   - cases.columns.ts / cases.registry.ts
   - log.columns.ts / log.registry.ts
   - pathogen.samples.columns.ts / pathogen.samples.registry.ts
   Each exports { columns, registry, getRowId }
3) Update panels to:
   - fetch rows (existing logic stays in routes)
   - import config and wire the generic grid (remove bespoke table/filter code)
4) Keep dialog flows (Submissions) intact; dialogs continue to be controlled by the route
5) Export behavior:
   - Use provided CSV exporter; wire onAfterExport to existing activity logging endpoints once available

---

## 9) Performance Notes

- Client-side memoization at each stage (filtering, sorting, pagination) similar to prototype
- No virtualization (requirement aligned with prototype)
- For very large datasets, consider a server-driven mode later (same UI contracts, pass totalCount, and slice rows)

---

## 10) Open Decisions (defaults suggested)

- Selection scope: page-only (prototype parity) vs. whole-dataset. Default: page-only.
- Download behavior: default CSV + optional hook for logging; project pages can inject their log handler.
- Column group definitions: provided by each consumer (we will ship common presets for Pathogen parity).

---

## 11) Task Breakdown (proposed order)

- Phase A — Core
  1) Build [useDataGrid.ts](website/src/components/composable/grid/useDataGrid.ts:1) with sorting/filtering/paging/visibility/selection state and derived slices
  2) Build [DataGrid.tsx](website/src/components/composable/grid/DataGrid.tsx:1) (table + column manager + paging + header sort/selection)
  3) Build [GridToolbar.tsx](website/src/components/composable/grid/GridToolbar.tsx:1) to auto-render registry-bound controls for visible columns
  4) Build filters in [filters/*](website/src/components/composable/grid/filters/index.ts:1) with shadcn primitives (Text/DateRange/NumberRange/MultiSelect/ArrayAny/GeoRange)
  5) Build [exporters/csv.ts](website/src/components/composable/grid/exporters/csv.ts:1)

- Phase B — Pathogen parity kit (config-only)
  6) Create configs for pathogen samples (columns + groups + registry), matching the prototype default visibility and groups

- Phase C — Replacement
  7) Replace [ProjectSubmissionsPanel.tsx](website/src/components/custom/project/ProjectSubmissionsPanel.tsx:1) internals with generic grid
  8) Replace [ProjectCasesPanel.tsx](website/src/components/custom/project/ProjectCasesPanel.tsx:1) internals with generic grid
  9) Replace [ProjectLogPanel.tsx](website/src/components/custom/project/ProjectLogPanel.tsx:1) internals with generic grid

- Phase D — Stories
  10) Add Stories under Components (custom)/Grid and Screens mirroring current screens to ensure visual parity

---

## 12) Parity Mapping (Prototype → Generic)

- Column manager: group titles and lists → ColumnGroup[] on DataGrid
- Filter gating by visibility: preserved in registry → predicate applies only if column visible
- Date inclusivity (end-of-day): built into dateRange filter
- Number range bounds: auto-derived from rows unless specified
- Multi-select/ArrayAny semantics: "any-of" match
- Download selection reset: default true

---

With this architecture, consumers provide concise configs and data while inheriting a consistent, feature-rich UX identical to the prototype. The generic grid remains agnostic to data shape and backend contracts, enabling reuse across Pathogen, Submissions, Cases, Logs, and future tables with minimal code.