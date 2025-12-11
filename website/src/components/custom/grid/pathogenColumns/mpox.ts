import type { ColumnDef } from '@/components/custom/grid/useDataGrid'
import type { FilterSpec } from '@/components/custom/grid/filters/registry'
import { c } from '@/components/custom/grid/utils'
import type { CommonCaseData } from './types'

export interface MpoxSpecificData {
  organism: string
  host_scientific_name: string
  host_disease: string
  sequenced_by: string
  
  // Database Identifiers
  case_id: string
  sequence_read_accession: string
  assembly_accession: string

  // Sample collection and processing
  anatomical_material: string
  other_anatomical_material: string
  anatomical_part: string
  other_anatomical_part: string
  body_product: string
  other_body_product: string
  environmental_material: string
  other_environmental_material: string

  // Strain and isolation information
  other_organism: string

  // Host information
  host_subject_id: string
  other_host_scientific_name: string
  host_age: number | string
  host_age_unit: string
  host_sex: string
  other_host_sex: string
  host_health_state: string
  host_health_status_details: string
  other_host_health_status_details: string
  host_health_outcome: string
  other_host_health_outcome: string
  host_residence_geo_loc_name_country: string
  symptom_onset_date: string
  signs_and_symptoms: string
  pre_existing_conditions_and_risk_factors: string
  complications: string
  antiviral_therapy: string

  // Host vaccination information
  host_vaccination_status: string
  vaccine_name: string
  vaccination_history: string

  // Host exposure information
  location_of_exposure_geo_loc_name_country: string
  travel_history: string

  // Host reinfection information
  prior_Mpox_infection_isolate: string
  prior_antiviral_treatment_during_prior_Mpox_infection: string
  prior_Mpox_treatment_agent: string

  // Sequencing
  other_purpose_of_sequencing: string
  sequencing_assay_type: string
  other_sequencing_instrument: string

  // Bioinformatics and QC metrics
  breadth_of_coverage_value: number | string
  depth_of_coverage_value: number | string
  bioinformatics_protocol: string

  // Lineage and Variant information
  lineage_clade_name: string
  other_lineage_clade_name: string

  // Pathogen diagnostic testing
  assay_target_name_1: string
  gene_name_1: string
  gene_symbol_1: string
  diagnostic_pcr_protocol_1: string
  diagnostic_pcr_Ct_value_1: number | string
}

export type MpoxCaseRow = CommonCaseData & Partial<MpoxSpecificData>

export function getMpoxSpecificColumns(): ColumnDef<MpoxCaseRow>[] {
  return [
    c.text<MpoxCaseRow>('organism', 'Organism', { 
      showByDefault: true,
      group: 'Pathogen Information' 
    }),
    c.text<MpoxCaseRow>('host_scientific_name', 'Scientific Name', { 
      showByDefault: true,
      group: 'Host Information' 
    }),
    c.text<MpoxCaseRow>('host_disease', 'Disease', { 
      showByDefault: true,
      group: 'Host Information' 
    }),
    c.text<MpoxCaseRow>('sequenced_by', 'Sequenced By', { 
      showByDefault: true,
      group: 'Sequencing Information' 
    }),
    
    // Database Identifiers
    c.text<MpoxCaseRow>('case_id', 'Case ID', { showByDefault: false, group: 'Sample Identification' }),
    c.text<MpoxCaseRow>('sequence_read_accession', 'Read Accession', { showByDefault: false, group: 'Sample Identification' }),
    c.text<MpoxCaseRow>('assembly_accession', 'Assembly Accession', { showByDefault: false, group: 'Sample Identification' }),

    // Sample Collection and Processing
    c.text<MpoxCaseRow>('anatomical_material', 'Anatomical Material', { showByDefault: false, group: 'Collection Details' }),
    c.text<MpoxCaseRow>('other_anatomical_material', 'Other Anatomical Material', { showByDefault: false, group: 'Collection Details' }),
    c.text<MpoxCaseRow>('anatomical_part', 'Anatomical Part', { showByDefault: false, group: 'Collection Details' }),
    c.text<MpoxCaseRow>('other_anatomical_part', 'Other Anatomical Part', { showByDefault: false, group: 'Collection Details' }),
    c.text<MpoxCaseRow>('body_product', 'Body Product', { showByDefault: false, group: 'Collection Details' }),
    c.text<MpoxCaseRow>('other_body_product', 'Other Body Product', { showByDefault: false, group: 'Collection Details' }),
    c.text<MpoxCaseRow>('environmental_material', 'Environmental Material', { showByDefault: false, group: 'Collection Details' }),
    c.text<MpoxCaseRow>('other_environmental_material', 'Other Environmental Material', { showByDefault: false, group: 'Collection Details' }),

    // Strain and Isolation Information
    c.text<MpoxCaseRow>('other_organism', 'Other Organism', { showByDefault: false, group: 'Pathogen Information' }),

    // Host Information
    c.text<MpoxCaseRow>('host_subject_id', 'Subject ID', { showByDefault: false, group: 'Host Information' }),
    c.text<MpoxCaseRow>('other_host_scientific_name', 'Other Scientific Name', { showByDefault: false, group: 'Host Information' }),
    c.number<MpoxCaseRow>('host_age', 'Age', { showByDefault: false, group: 'Host Information' }),
    c.text<MpoxCaseRow>('host_age_unit', 'Age Unit', { showByDefault: false, group: 'Host Information' }),
    c.text<MpoxCaseRow>('host_sex', 'Sex', { showByDefault: false, group: 'Host Information' }),
    c.text<MpoxCaseRow>('other_host_sex', 'Other Sex', { showByDefault: false, group: 'Host Information' }),
    c.text<MpoxCaseRow>('host_health_state', 'Health State', { showByDefault: false, group: 'Host Information' }),
    c.text<MpoxCaseRow>('host_health_status_details', 'Health Status', { showByDefault: false, group: 'Host Information' }),
    c.text<MpoxCaseRow>('other_host_health_status_details', 'Other Health Status', { showByDefault: false, group: 'Host Information' }),
    c.text<MpoxCaseRow>('host_health_outcome', 'Health Outcome', { showByDefault: false, group: 'Host Information' }),
    c.text<MpoxCaseRow>('other_host_health_outcome', 'Other Health Outcome', { showByDefault: false, group: 'Host Information' }),
    c.text<MpoxCaseRow>('host_residence_geo_loc_name_country', 'Residence Country', { showByDefault: false, group: 'Host Information' }),
    c.date<MpoxCaseRow>('symptom_onset_date', 'Symptoms Begin', { showByDefault: false, group: 'Host Information' }),
    c.text<MpoxCaseRow>('signs_and_symptoms', 'Symptoms', { showByDefault: false, group: 'Host Information' }),
    c.text<MpoxCaseRow>('pre_existing_conditions_and_risk_factors', 'Risk Factors', { showByDefault: false, group: 'Host Information' }),
    c.text<MpoxCaseRow>('complications', 'Complications', { showByDefault: false, group: 'Host Information' }),
    c.text<MpoxCaseRow>('antiviral_therapy', 'Antiviral Therapy', { showByDefault: false, group: 'Host Information' }),

    // Host Vaccination Information
    c.text<MpoxCaseRow>('host_vaccination_status', 'Vaccination Status', { showByDefault: false, group: 'Vaccination Information' }),
    c.text<MpoxCaseRow>('vaccine_name', 'Vaccine', { showByDefault: false, group: 'Vaccination Information' }),
    c.text<MpoxCaseRow>('vaccination_history', 'Vaccination History', { showByDefault: false, group: 'Vaccination Information' }),

    // Host Exposure Information
    c.text<MpoxCaseRow>('location_of_exposure_geo_loc_name_country', 'Exposure Country', { showByDefault: false, group: 'Exposure Information' }),
    c.text<MpoxCaseRow>('travel_history', 'Travel History', { showByDefault: false, group: 'Exposure Information' }),

    // Host Reinfection Information
    c.text<MpoxCaseRow>('prior_Mpox_infection_isolate', 'Infection Isolate', { showByDefault: false, group: 'Reinfection Information' }),
    c.text<MpoxCaseRow>('prior_antiviral_treatment_during_prior_Mpox_infection', 'Treatment History', { showByDefault: false, group: 'Reinfection Information' }),
    c.text<MpoxCaseRow>('prior_Mpox_treatment_agent', 'Treatment Agent', { showByDefault: false, group: 'Reinfection Information' }),

    // Sequencing
    c.text<MpoxCaseRow>('other_purpose_of_sequencing', 'Other Sequencing Purpose', { showByDefault: false, group: 'Sequencing Information' }),
    c.text<MpoxCaseRow>('sequencing_assay_type', 'Sequencing Assay', { showByDefault: false, group: 'Sequencing Information' }),
    c.text<MpoxCaseRow>('other_sequencing_instrument', 'Other Sequencing Instrument', { showByDefault: false, group: 'Sequencing Information' }),

    // Bioinformatics and QC Metrics
    c.number<MpoxCaseRow>('breadth_of_coverage_value', 'Coverage Breadth', { showByDefault: false, group: 'Sequencing Quality' }),
    c.number<MpoxCaseRow>('depth_of_coverage_value', 'Coverage Depth', { showByDefault: false, group: 'Sequencing Quality' }),
    c.text<MpoxCaseRow>('bioinformatics_protocol', 'Bioinformatics Protocol', { showByDefault: false, group: 'Sequencing Quality' }),

    // Lineage and Variant Information
    c.text<MpoxCaseRow>('lineage_clade_name', 'Lineage Name', { 
      showByDefault: false,
      group: 'Pathogen Information' 
    }),
    c.text<MpoxCaseRow>('other_lineage_clade_name', 'Other Lineage Name', { showByDefault: false, group: 'Pathogen Information' }),

    // Pathogen Diagnostic Testing
    c.text<MpoxCaseRow>('assay_target_name_1', 'Assay Target', { showByDefault: false, group: 'Diagnostic Testing' }),
    c.text<MpoxCaseRow>('gene_name_1', 'Gene Name', { showByDefault: false, group: 'Diagnostic Testing' }),
    c.text<MpoxCaseRow>('gene_symbol_1', 'Gene Symbol', { showByDefault: false, group: 'Diagnostic Testing' }),
    c.text<MpoxCaseRow>('diagnostic_pcr_protocol_1', 'PCR Protocol', { showByDefault: false, group: 'Diagnostic Testing' }),
    c.number<MpoxCaseRow>('diagnostic_pcr_Ct_value_1', 'PCR Ct', { showByDefault: false, group: 'Diagnostic Testing' }),
  ]
}

export function getMpoxSpecificFilters<T extends MpoxCaseRow>(): FilterSpec<T, any>[] {
  const filters: FilterSpec<T, any>[] = [
    // Universal defaults
    {
      id: 'organism',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).organism,
      gateByColumnVisibility: false,
    },
    {
      id: 'host_scientific_name',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).host_scientific_name,
      gateByColumnVisibility: false,
    },
    {
      id: 'host_disease',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).host_disease,
      gateByColumnVisibility: false,
    },
    {
      id: 'sequenced_by',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).sequenced_by,
      gateByColumnVisibility: false,
      optionSource: { type: 'aggregation', field: 'sequenced_by', keyword: false },
    },
    
    // Lineage
    {
      id: 'lineage_clade_name',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).lineage_clade_name,
      gateByColumnVisibility: true,
    },
    
    // Sample Collection
    {
      id: 'anatomical_material',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).anatomical_material,
      gateByColumnVisibility: true,
    },
    {
      id: 'anatomical_part',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).anatomical_part,
      gateByColumnVisibility: true,
    },
    {
      id: 'body_product',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).body_product,
      gateByColumnVisibility: true,
    },
    {
      id: 'environmental_material',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).environmental_material,
      gateByColumnVisibility: true,
    },

    // Host Information
    {
      id: 'host_age',
      type: 'numberRange' as const,
      defaultValue: [0, 0] as [number, number],
      getValue: (r: T) => (r as any).host_age,
      gateByColumnVisibility: true,
    },
    {
      id: 'host_age_unit',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).host_age_unit,
      gateByColumnVisibility: true,
    },
    {
      id: 'host_sex',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).host_sex,
      gateByColumnVisibility: true,
    },
    {
      id: 'host_health_state',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).host_health_state,
      gateByColumnVisibility: true,
    },
    {
      id: 'host_health_status_details',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).host_health_status_details,
      gateByColumnVisibility: true,
    },
    {
      id: 'host_health_outcome',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).host_health_outcome,
      gateByColumnVisibility: true,
    },
    {
      id: 'host_residence_geo_loc_name_country',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).host_residence_geo_loc_name_country,
      gateByColumnVisibility: true,
    },
    {
      id: 'signs_and_symptoms',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).signs_and_symptoms,
      gateByColumnVisibility: true,
    },
    {
      id: 'pre_existing_conditions_and_risk_factors',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).pre_existing_conditions_and_risk_factors,
      gateByColumnVisibility: true,
    },
    {
      id: 'complications',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).complications,
      gateByColumnVisibility: true,
    },

    // Vaccination Information
    {
      id: 'host_vaccination_status',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).host_vaccination_status,
      gateByColumnVisibility: true,
    },

    // Exposure Information
    {
      id: 'location_of_exposure_geo_loc_name_country',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).location_of_exposure_geo_loc_name_country,
      gateByColumnVisibility: true,
    },

    // Sequencing Information
    {
      id: 'sequencing_assay_type',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).sequencing_assay_type,
      gateByColumnVisibility: true,
    },

    // Database Identifiers
    {
      id: 'case_id',
      type: 'text' as const,
      defaultValue: '',
      getValue: (r: T) => (r as any).case_id,
      gateByColumnVisibility: true,
    },
    {
      id: 'sequence_read_accession',
      type: 'text' as const,
      defaultValue: '',
      getValue: (r: T) => (r as any).sequence_read_accession,
      gateByColumnVisibility: true,
    },
    {
      id: 'assembly_accession',
      type: 'text' as const,
      defaultValue: '',
      getValue: (r: T) => (r as any).assembly_accession,
      gateByColumnVisibility: true,
    },

    // Additional Collection Details
    {
      id: 'other_anatomical_material',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_anatomical_material,
      gateByColumnVisibility: true,
    },
    {
      id: 'other_anatomical_part',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_anatomical_part,
      gateByColumnVisibility: true,
    },
    {
      id: 'other_body_product',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_body_product,
      gateByColumnVisibility: true,
    },
    {
      id: 'other_environmental_material',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_environmental_material,
      gateByColumnVisibility: true,
    },

    // Host Information (Additional)
    {
      id: 'host_subject_id',
      type: 'text' as const,
      defaultValue: '',
      getValue: (r: T) => (r as any).host_subject_id,
      gateByColumnVisibility: true,
    },
    {
      id: 'other_host_scientific_name',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_host_scientific_name,
      gateByColumnVisibility: true,
    },
    {
      id: 'other_host_sex',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_host_sex,
      gateByColumnVisibility: true,
    },
    {
      id: 'other_host_health_status_details',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_host_health_status_details,
      gateByColumnVisibility: true,
    },
    {
      id: 'other_host_health_outcome',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_host_health_outcome,
      gateByColumnVisibility: true,
    },
    {
      id: 'symptom_onset_date',
      type: 'dateRange' as const,
      defaultValue: { from: undefined, to: undefined },
      getValue: (r: T) => (r as any).symptom_onset_date,
      gateByColumnVisibility: true,
    },
    {
      id: 'antiviral_therapy',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).antiviral_therapy,
      gateByColumnVisibility: true,
    },

    // Vaccination (Additional)
    {
      id: 'vaccine_name',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).vaccine_name,
      gateByColumnVisibility: true,
    },
    {
      id: 'vaccination_history',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).vaccination_history,
      gateByColumnVisibility: true,
    },

    // Sequencing & QC
    {
      id: 'breadth_of_coverage_value',
      type: 'numberRange' as const,
      defaultValue: [0, 1] as [number, number],
      getValue: (r: T) => (r as any).breadth_of_coverage_value,
      gateByColumnVisibility: true,
    },
    {
      id: 'depth_of_coverage_value',
      type: 'numberRange' as const,
      defaultValue: [0, 1000] as [number, number],
      getValue: (r: T) => (r as any).depth_of_coverage_value,
      gateByColumnVisibility: true,
    },
    {
      id: 'bioinformatics_protocol',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).bioinformatics_protocol,
      gateByColumnVisibility: true,
    },
    {
      id: 'other_lineage_clade_name',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_lineage_clade_name,
      gateByColumnVisibility: true,
    },

    // Diagnostic Testing
    {
      id: 'assay_target_name_1',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).assay_target_name_1,
      gateByColumnVisibility: true,
    },
    {
      id: 'gene_name_1',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).gene_name_1,
      gateByColumnVisibility: true,
    },
    {
      id: 'gene_symbol_1',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).gene_symbol_1,
      gateByColumnVisibility: true,
    },
    {
      id: 'diagnostic_pcr_protocol_1',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).diagnostic_pcr_protocol_1,
      gateByColumnVisibility: true,
    },
    {
      id: 'diagnostic_pcr_Ct_value_1',
      type: 'numberRange' as const,
      defaultValue: [0, 40] as [number, number],
      getValue: (r: T) => (r as any).diagnostic_pcr_Ct_value_1,
      gateByColumnVisibility: true,
    },
  ]

  return filters.map((spec) => {
    if (spec.type === 'multiSelect' && !spec.optionSource) {
      return {
        ...spec,
        optionSource: { type: 'aggregation', field: spec.id, keyword: false },
      }
    }
    return spec
  })
}
