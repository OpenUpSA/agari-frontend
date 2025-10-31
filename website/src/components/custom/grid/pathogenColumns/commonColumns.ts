import type { ColumnDef } from '@/components/custom/grid/useDataGrid'
import type { FilterSpec } from '@/components/custom/grid/filters/registry'
import { c } from '@/components/custom/grid/columns'
import { f } from '@/components/custom/grid/filters/builders'
import type { CommonCaseData } from './types'
import { COMMON_FIELD_LABELS } from './commonFields'

export function getCommonColumns<T extends CommonCaseData>(): ColumnDef<T>[] {
  return [
    // Sample Identification
    c.text<T>('fasta_header_name', COMMON_FIELD_LABELS.fasta_header_name, { showByDefault: false, group: 'Sample Identification' }),
    c.text<T>('fasta_file_name', COMMON_FIELD_LABELS.fasta_file_name, { showByDefault: false, group: 'Sample Identification' }),
    c.text<T>('specimen_collector_sample_id', COMMON_FIELD_LABELS.specimen_collector_sample_id, { showByDefault: false, group: 'Sample Identification' }),
    c.text<T>('biosample_accession', COMMON_FIELD_LABELS.biosample_accession, { showByDefault: false, group: 'Sample Identification' }),
    c.text<T>('isolate_id', COMMON_FIELD_LABELS.isolate_id, { showByDefault: true, group: 'Sample Identification' }),
    c.text<T>('study_id', 'Study ID', { showByDefault: true, group: 'Sample Identification' }),

    // Collection Details
    c.text<T>('sample_collected_by', COMMON_FIELD_LABELS.sample_collected_by, { showByDefault: false, group: 'Collection Details' }),
    c.date<T>('sample_collection_date', COMMON_FIELD_LABELS.sample_collection_date, { showByDefault: true, group: 'Collection Details' }),
    c.text<T>('purpose_of_sampling', COMMON_FIELD_LABELS.purpose_of_sampling, { showByDefault: false, group: 'Collection Details' }),

    // Geographic Information
    c.text<T>('geo_loc_name_country', COMMON_FIELD_LABELS.geo_loc_name_country, { 
      showByDefault: true, 
      group: 'Geographic Information',
      renderCell: (row, value) => {
        const countryName = String(value || '')
        return countryName.replace(/_/g, ' ')
      }
    }),
    c.text<T>('geo_loc_name_state_province_territory', COMMON_FIELD_LABELS.geo_loc_name_state_province_territory, { showByDefault: false, group: 'Geographic Information' }),

    // Pathogen Information
    c.text<T>('organism', COMMON_FIELD_LABELS.organism, { showByDefault: false, group: 'Pathogen Information' }),
    c.text<T>('lineage_clade_name', 'Lineage Name', { showByDefault: true, group: 'Pathogen Information' }),
    
    // Subject Information
    c.number<T>('subject_age_at_time_of_specimen_collection', 'Subject Age', { showByDefault: true, group: 'Subject Information' }),

    // Sequencing Information
    c.text<T>('purpose_of_sequencing', COMMON_FIELD_LABELS.purpose_of_sequencing, { showByDefault: false, group: 'Sequencing Information' }),
    c.date<T>('sequencing_date', COMMON_FIELD_LABELS.sequencing_date, { showByDefault: false, group: 'Sequencing Information' }),
    c.text<T>('sequencing_instrument', COMMON_FIELD_LABELS.sequencing_instrument, { showByDefault: false, group: 'Sequencing Information' }),
    c.text<T>('reference_genome_accession', COMMON_FIELD_LABELS.reference_genome_accession, { showByDefault: false, group: 'Sequencing Information' }),
  ]
}

export function getCommonFilters<T extends CommonCaseData>(): FilterSpec<T, any>[] {
  return [
    { ...f.text<T>('isolate_id'), gateByColumnVisibility: false },
    { ...f.text<T>('study_id'), gateByColumnVisibility: false },
    {
      id: 'sample_collection_date',
      type: 'dateRange' as const,
      defaultValue: { from: undefined, to: undefined },
      getValue: (r: T) => (r as any).sample_collection_date,
      gateByColumnVisibility: false,
    },
    {
      id: 'geo_loc_name_country',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).geo_loc_name_country,
      gateByColumnVisibility: false,
    },
    {
      id: 'lineage_clade_name',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).lineage_clade_name,
      gateByColumnVisibility: false,
    },
    {
      id: 'subject_age_at_time_of_specimen_collection',
      type: 'numberRange' as const,
      defaultValue: [0, 0] as [number, number],
      getValue: (r: T) => (r as any).subject_age_at_time_of_specimen_collection,
      gateByColumnVisibility: false,
    },
    // Gated filters
    
    { ...f.text<T>('fasta_header_name'), gateByColumnVisibility: true },
    { ...f.text<T>('fasta_file_name'), gateByColumnVisibility: true },
    { ...f.text<T>('specimen_collector_sample_id'), gateByColumnVisibility: true },
    { ...f.text<T>('biosample_accession'), gateByColumnVisibility: true },
    {
      id: 'sample_collected_by',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).sample_collected_by,
      gateByColumnVisibility: true,
    },
    {
      id: 'purpose_of_sampling',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).purpose_of_sampling,
      gateByColumnVisibility: true,
    },
    {
      id: 'geo_loc_name_state_province_territory',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).geo_loc_name_state_province_territory,
      gateByColumnVisibility: true,
    },
    { ...f.text<T>('organism'), gateByColumnVisibility: true },
    {
      id: 'purpose_of_sequencing',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).purpose_of_sequencing,
      gateByColumnVisibility: true,
    },
    {
      id: 'sequencing_date',
      type: 'dateRange' as const,
      defaultValue: { from: undefined, to: undefined },
      getValue: (r: T) => (r as any).sequencing_date,
      gateByColumnVisibility: true,
    },
    {
      id: 'sequencing_instrument',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).sequencing_instrument,
      gateByColumnVisibility: true,
    },
    { ...f.text<T>('reference_genome_accession'), gateByColumnVisibility: true },
  ]
}
