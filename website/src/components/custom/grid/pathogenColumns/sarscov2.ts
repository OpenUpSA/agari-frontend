import type { ColumnDef } from '@/components/custom/grid/useDataGrid'
import type { FilterSpec } from '@/components/custom/grid/filters/registry'
import { c } from '@/components/custom/grid/columns'
import type { CommonCaseData } from './types'

export interface SarsCov2SpecificData {
  case_id: string
  biosample_accession: string
  sequence_read_accession: string
  assembly_accession: string

  // Sample collection and processing
  sample_received_date: string
  sample_collected_in_quarantine: string
  culture_collection: string
  anatomical_material: string
  other_anatomical_material: string
  anatomical_part: string
  other_anatomical_part: string
  body_product: string
  other_body_product: string
  environmental_material: string
  other_environmental_material: string
  environmental_site: string

  // Strain and isolation
  other_organism: string

  // Host information
  host_scientific_name: string
  other_host_scientific_name: string
  host_age: number | string
  host_age_unit: string
  host_age_bin: string
  host_gender: string
  other_host_gender: string
  host_subject_id: string
  host_health_state: string
  host_health_status_details: string
  other_host_health_status_details: string
  host_disease: string
  host_health_outcome: string
  other_host_health_outcome: string
  host_residence_geo_loc_name_country: string
  symptom_onset_date: string
  signs_and_symptoms: string
  pre_existing_conditions_and_risk_factors: string
  complications: string

  // Host vaccination information
  host_vaccination_status: string
  vaccine_name: string
  vaccination_history: string

  // Host exposure information
  location_of_exposure_geo_loc_name_country: string
  travel_history: string

  // Host reinfection information
  prior_sars_cov_2_infection_isolate: string
  prior_antiviral_treatment_during_prior_sars_cov_2_infection: string
  prior_sars_cov_2_treatment_agent: string

  // Sequencing
  sequenced_by: string
  other_purpose_of_sequencing: string
  other_sequencing_instrument: string

  // Bioinformatics and QC metrics
  breadth_of_coverage_value: number | string
  depth_of_coverage_value: number | string
  bioinformatics_protocol: string

  // Pathogen diagnostic testing
  gene_name_1: string
  gene_symbol_1: string
  diagnostic_pcr_protocol_1: string
  diagnostic_pcr_Ct_value_1: number | string
}

export type SarsCov2CaseRow = CommonCaseData & Partial<SarsCov2SpecificData>

export function getSarsCov2SpecificColumns(): ColumnDef<SarsCov2CaseRow>[] {
  return [
    // Database Identifiers
    c.text<SarsCov2CaseRow>('case_id', 'Case ID', { showByDefault: false, group: 'Sample Identification' }),
    c.text<SarsCov2CaseRow>('biosample_accession', 'Biosample Accession', { showByDefault: false, group: 'Sample Identification' }),
    c.text<SarsCov2CaseRow>('sequence_read_accession', 'Read Accession', { showByDefault: false, group: 'Sample Identification' }),
    c.text<SarsCov2CaseRow>('assembly_accession', 'Assembly Accession', { showByDefault: false, group: 'Sample Identification' }),

    // Sample Collection Details
    c.date<SarsCov2CaseRow>('sample_received_date', 'Received Date', { showByDefault: false, group: 'Collection Details' }),
    c.text<SarsCov2CaseRow>('sample_collected_in_quarantine', 'Quarantine Sample', { showByDefault: false, group: 'Collection Details' }),
    c.text<SarsCov2CaseRow>('culture_collection', 'Culture Collection', { showByDefault: false, group: 'Collection Details' }),
    c.text<SarsCov2CaseRow>('anatomical_material', 'Anatomical Material', { showByDefault: false, group: 'Collection Details' }),
    c.text<SarsCov2CaseRow>('other_anatomical_material', 'Other Anatomical Material', { showByDefault: false, group: 'Collection Details' }),
    c.text<SarsCov2CaseRow>('anatomical_part', 'Anatomical Part', { showByDefault: false, group: 'Collection Details' }),
    c.text<SarsCov2CaseRow>('other_anatomical_part', 'Other Anatomical Part', { showByDefault: false, group: 'Collection Details' }),
    c.text<SarsCov2CaseRow>('body_product', 'Body Product', { showByDefault: false, group: 'Collection Details' }),
    c.text<SarsCov2CaseRow>('other_body_product', 'Other Body Product', { showByDefault: false, group: 'Collection Details' }),
    c.text<SarsCov2CaseRow>('environmental_material', 'Environmental Material', { showByDefault: false, group: 'Collection Details' }),
    c.text<SarsCov2CaseRow>('other_environmental_material', 'Other Environmental Material', { showByDefault: false, group: 'Collection Details' }),
    c.text<SarsCov2CaseRow>('environmental_site', 'Environmental Site', { showByDefault: false, group: 'Collection Details' }),

    // Strain and Isolation
    c.text<SarsCov2CaseRow>('other_organism', 'Other Organism', { showByDefault: false, group: 'Pathogen Information' }),

    // Host Information
    c.text<SarsCov2CaseRow>('host_scientific_name', 'Scientific Name', { showByDefault: false, group: 'Host Information' }),
    c.text<SarsCov2CaseRow>('other_host_scientific_name', 'Other Scientific Name', { showByDefault: false, group: 'Host Information' }),
    c.number<SarsCov2CaseRow>('host_age', 'Age', { showByDefault: false, group: 'Host Information' }),
    c.text<SarsCov2CaseRow>('host_age_unit', 'Age Unit', { showByDefault: false, group: 'Host Information' }),
    c.text<SarsCov2CaseRow>('host_age_bin', 'Age Bin', { showByDefault: false, group: 'Host Information' }),
    c.text<SarsCov2CaseRow>('host_gender', 'Gender', { showByDefault: false, group: 'Host Information' }),
    c.text<SarsCov2CaseRow>('other_host_gender', 'Other Gender', { showByDefault: false, group: 'Host Information' }),
    c.text<SarsCov2CaseRow>('host_subject_id', 'Subject ID', { showByDefault: false, group: 'Host Information' }),
    c.text<SarsCov2CaseRow>('host_health_state', 'Health State', { showByDefault: false, group: 'Host Information' }),
    c.text<SarsCov2CaseRow>('host_health_status_details', 'Health Status', { showByDefault: false, group: 'Host Information' }),
    c.text<SarsCov2CaseRow>('other_host_health_status_details', 'Other Health Status', { showByDefault: false, group: 'Host Information' }),
    c.text<SarsCov2CaseRow>('host_disease', 'Disease', { showByDefault: false, group: 'Host Information' }),
    c.text<SarsCov2CaseRow>('host_health_outcome', 'Health Outcome', { showByDefault: false, group: 'Host Information' }),
    c.text<SarsCov2CaseRow>('other_host_health_outcome', 'Other Health Outcome', { showByDefault: false, group: 'Host Information' }),
    c.text<SarsCov2CaseRow>('host_residence_geo_loc_name_country', 'Residence Country', { showByDefault: false, group: 'Host Information' }),
    c.date<SarsCov2CaseRow>('symptom_onset_date', 'Symptoms Begin', { showByDefault: false, group: 'Host Information' }),
    c.text<SarsCov2CaseRow>('signs_and_symptoms', 'Symptoms', { showByDefault: false, group: 'Host Information' }),
    c.text<SarsCov2CaseRow>('pre_existing_conditions_and_risk_factors', 'Risk Factors', { showByDefault: false, group: 'Host Information' }),
    c.text<SarsCov2CaseRow>('complications', 'Complications', { showByDefault: false, group: 'Host Information' }),

    // Vaccination Information
    c.text<SarsCov2CaseRow>('host_vaccination_status', 'Vaccination Status', { showByDefault: false, group: 'Vaccination Information' }),
    c.text<SarsCov2CaseRow>('vaccine_name', 'Vaccine', { showByDefault: false, group: 'Vaccination Information' }),
    c.text<SarsCov2CaseRow>('vaccination_history', 'Vaccination History', { showByDefault: false, group: 'Vaccination Information' }),

    // Exposure Information
    c.text<SarsCov2CaseRow>('location_of_exposure_geo_loc_name_country', 'Exposure Country', { showByDefault: false, group: 'Exposure Information' }),
    c.text<SarsCov2CaseRow>('travel_history', 'Travel History', { showByDefault: false, group: 'Exposure Information' }),

    // Reinfection Information
    c.text<SarsCov2CaseRow>('prior_sars_cov_2_infection_isolate', 'Prior Infection Isolate', { showByDefault: false, group: 'Reinfection Information' }),
    c.text<SarsCov2CaseRow>('prior_antiviral_treatment_during_prior_sars_cov_2_infection', 'Prior Treatment', { showByDefault: false, group: 'Reinfection Information' }),
    c.text<SarsCov2CaseRow>('prior_sars_cov_2_treatment_agent', 'Treatment Agent', { showByDefault: false, group: 'Reinfection Information' }),

    // Sequencing
    c.text<SarsCov2CaseRow>('sequenced_by', 'Sequenced By', { showByDefault: false, group: 'Sequencing Information' }),
    c.text<SarsCov2CaseRow>('other_purpose_of_sequencing', 'Other Sequencing Purpose', { showByDefault: false, group: 'Sequencing Information' }),
    c.text<SarsCov2CaseRow>('other_sequencing_instrument', 'Other Sequencing Instrument', { showByDefault: false, group: 'Sequencing Information' }),

    // Bioinformatics & QC
    c.number<SarsCov2CaseRow>('breadth_of_coverage_value', 'Coverage Breadth', { showByDefault: false, group: 'Sequencing Quality' }),
    c.number<SarsCov2CaseRow>('depth_of_coverage_value', 'Coverage Depth', { showByDefault: false, group: 'Sequencing Quality' }),
    c.text<SarsCov2CaseRow>('bioinformatics_protocol', 'Bioinformatics Protocol', { showByDefault: false, group: 'Sequencing Quality' }),

    // Diagnostic Testing
    c.text<SarsCov2CaseRow>('gene_name_1', 'Gene Name', { showByDefault: false, group: 'Diagnostic Testing' }),
    c.text<SarsCov2CaseRow>('gene_symbol_1', 'Gene Symbol', { showByDefault: false, group: 'Diagnostic Testing' }),
    c.text<SarsCov2CaseRow>('diagnostic_pcr_protocol_1', 'PCR Protocol', { showByDefault: false, group: 'Diagnostic Testing' }),
    c.number<SarsCov2CaseRow>('diagnostic_pcr_Ct_value_1', 'PCR Ct', { showByDefault: false, group: 'Diagnostic Testing' }),
  ]
}

export function getSarsCov2SpecificFilters<T extends SarsCov2CaseRow>(): FilterSpec<T, any>[] {
  return [
    // Sample Collection
    {
      id: 'sample_collected_in_quarantine',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).sample_collected_in_quarantine,
      gateByColumnVisibility: true,
    },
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
    {
      id: 'environmental_site',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).environmental_site,
      gateByColumnVisibility: true,
    },

    // Host Information
    {
      id: 'host_scientific_name',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).host_scientific_name,
      gateByColumnVisibility: true,
    },
    {
      id: 'host_age_bin',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).host_age_bin,
      gateByColumnVisibility: true,
    },
    {
      id: 'host_gender',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).host_gender,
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
      id: 'host_disease',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).host_disease,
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

    // Diagnostic Testing
    {
      id: 'gene_name_1',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).gene_name_1,
      gateByColumnVisibility: true,
    },
  ]
}