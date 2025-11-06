import * as React from 'react'
import type { ColumnDef } from '@/components/custom/grid/useDataGrid'
import type { FilterSpec } from '@/components/custom/grid/filters/registry'
import { c } from '@/components/custom/grid/columns'
import { f } from '@/components/custom/grid/filters/builders'
import type { CommonCaseData } from './types'
import { COMMON_FIELD_LABELS } from './commonFields'

export function getCommonColumns<T extends CommonCaseData>(): ColumnDef<T>[] {
  return [
    // Sample Identification
    c.text<T>('specimen_collector_sample_id', COMMON_FIELD_LABELS.specimen_collector_sample_id, { 
      showByDefault: true,
      group: 'Sample Identification' 
    }),
    c.text<T>('biosample_accession', COMMON_FIELD_LABELS.biosample_accession, { showByDefault: false, group: 'Sample Identification' }),
    c.text<T>('isolate_id', COMMON_FIELD_LABELS.isolate_id, { 
      showByDefault: true,
      group: 'Sample Identification' 
    }),
    c.text<T>('fasta_header_name', COMMON_FIELD_LABELS.fasta_header_name, { showByDefault: false, group: 'Sample Identification' }),
    c.text<T>('fasta_file_name', COMMON_FIELD_LABELS.fasta_file_name, { showByDefault: false, group: 'Sample Identification' }),

    // Collection Details
    c.text<T>('sample_collected_by', COMMON_FIELD_LABELS.sample_collected_by, { 
      showByDefault: true,
      group: 'Collection Details' 
    }),
    c.date<T>('sample_collection_date', COMMON_FIELD_LABELS.sample_collection_date, { 
      showByDefault: true,
      group: 'Collection Details' 
    }),
    c.text<T>('purpose_of_sampling', COMMON_FIELD_LABELS.purpose_of_sampling, { 
      showByDefault: true,
      group: 'Collection Details' 
    }),

    // Geographic Information
    c.text<T>('geo_loc_name_country', 'Country', { 
      showByDefault: true,
      renderCell: (row, value) => {
        const countryName = String(value || '')
        return React.createElement('span', { className: 'font-semibold' }, countryName.replace(/_/g, ' '))
      }
    }),
    c.text<T>('geo_loc_name_state_province_territory', 'Province', { 
      showByDefault: true,
    }),

    // Sequencing Information
    c.text<T>('purpose_of_sequencing', COMMON_FIELD_LABELS.purpose_of_sequencing, { 
      showByDefault: true,
      group: 'Sequencing Information' 
    }),
    c.date<T>('sequencing_date', COMMON_FIELD_LABELS.sequencing_date, { showByDefault: false, group: 'Sequencing Information' }),
    c.text<T>('sequencing_instrument', COMMON_FIELD_LABELS.sequencing_instrument, { 
      showByDefault: true,
      group: 'Sequencing Information' 
    }),
    c.text<T>('reference_genome_accession', COMMON_FIELD_LABELS.reference_genome_accession, { showByDefault: false, group: 'Sequencing Information' }),
  ]
}

export function getCommonFilters<T extends CommonCaseData>(): FilterSpec<T, any>[] {
  return [
    // Universal defaults - always visible (gateByColumnVisibility: false)
    {
      id: 'specimen_collector_sample_id',
      type: 'text' as const,
      defaultValue: '',
      getValue: (r: T) => (r as any).specimen_collector_sample_id,
      gateByColumnVisibility: false,
    },
    {
      id: 'sample_collected_by',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).sample_collected_by,
      gateByColumnVisibility: false,
    },
    {
      id: 'sample_collection_date',
      type: 'dateRange' as const,
      defaultValue: { from: undefined, to: undefined },
      getValue: (r: T) => (r as any).sample_collection_date,
      gateByColumnVisibility: false,
    },
    {
      id: 'purpose_of_sampling',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).purpose_of_sampling,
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
      id: 'geo_loc_name_state_province_territory',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).geo_loc_name_state_province_territory,
      gateByColumnVisibility: false,
    },
    {
      id: 'isolate_id',
      type: 'text' as const,
      defaultValue: '',
      getValue: (r: T) => (r as any).isolate_id,
      gateByColumnVisibility: false,
    },
    {
      id: 'purpose_of_sequencing',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).purpose_of_sequencing,
      gateByColumnVisibility: false,
    },
    {
      id: 'sequencing_instrument',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).sequencing_instrument,
      gateByColumnVisibility: false,
    },
    
    // Gated filters
    { ...f.text<T>('biosample_accession'), gateByColumnVisibility: true },
    { ...f.text<T>('fasta_header_name'), gateByColumnVisibility: true },
    { ...f.text<T>('fasta_file_name'), gateByColumnVisibility: true },
    {
      id: 'sequencing_date',
      type: 'dateRange' as const,
      defaultValue: { from: undefined, to: undefined },
      getValue: (r: T) => (r as any).sequencing_date,
      gateByColumnVisibility: true,
    },
    { ...f.text<T>('reference_genome_accession'), gateByColumnVisibility: true },
  ]
}

