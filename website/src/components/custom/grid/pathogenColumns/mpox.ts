import type { ColumnDef } from '@/components/custom/grid/useDataGrid'
import type { FilterSpec } from '@/components/custom/grid/filters/registry'
import { c } from '@/components/custom/grid/columns'
import type { CommonCaseData } from './types'

export interface MpoxSpecificData {
  // Database Identifiers
  case_id: string
  biosample_accession: string
  sequence_read_accession: string
  assembly_accession: string

  // Sample collection and processing
  sample_collected_by: string
  other_sample_collected_by: string
  purpose_of_sampling: string
  geo_loc_name_state_province_territory: string
  anatomical_material: string
  other_anatomical_material: string
  anatomical_part: string
  other_anatomical_part: string
  body_product: string
  other_body_product: string
  environmental_material: string
  other_environmental_material: string

  // Strain and isolation information
  organism: string
  other_organism: string

  // Host information
  host_subject_id: string
  host_scientific_name: string
  other_host_scientific_name: string
  host_age: number | string
  host_age_unit: string
  host_sex: string
  other_host_sex: string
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
  fasta_header_name: string
  fasta_file_name: string
  sequenced_by: string
  purpose_of_sequencing: string
  other_purpose_of_sequencing: string
  sequencing_date: string
  sequencing_assay_type: string
  sequencing_instrument: string
  other_sequencing_instrument: string

  // Bioinformatics and QC metrics
  breadth_of_coverage_value: number | string
  depth_of_coverage_value: number | string
  reference_genome_accession: string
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
    // Database Identifiers
    c.text<MpoxCaseRow>('case_id', 'Case ID', { showByDefault: false, group: 'Sample Identification' }),
    c.text<MpoxCaseRow>('biosample_accession', 'Biosample Accession', { showByDefault: false, group: 'Sample Identification' }),
    c.text<MpoxCaseRow>('sequence_read_accession', 'Read Accession', { showByDefault: false, group: 'Sample Identification' }),
    c.text<MpoxCaseRow>('assembly_accession', 'Assembly Accession', { showByDefault: false, group: 'Sample Identification' }),

    // Sample Collection and Processing
    c.text<MpoxCaseRow>('sample_collected_by', 'Collected By', { showByDefault: false, group: 'Collection Details' }),
    c.text<MpoxCaseRow>('other_sample_collected_by', 'Other Collected By', { showByDefault: false, group: 'Collection Details' }),
    c.text<MpoxCaseRow>('purpose_of_sampling', 'Sampling Purpose', { showByDefault: false, group: 'Collection Details' }),
    c.text<MpoxCaseRow>('geo_loc_name_state_province_territory', 'Province', { showByDefault: false, group: 'Geographic Information' }),
    c.text<MpoxCaseRow>('anatomical_material', 'Anatomical Material', { showByDefault: false, group: 'Collection Details' }),
    c.text<MpoxCaseRow>('other_anatomical_material', 'Other Anatomical Material', { showByDefault: false, group: 'Collection Details' }),
    c.text<MpoxCaseRow>('anatomical_part', 'Anatomical Part', { showByDefault: false, group: 'Collection Details' }),
    c.text<MpoxCaseRow>('other_anatomical_part', 'Other Anatomical Part', { showByDefault: false, group: 'Collection Details' }),
    c.text<MpoxCaseRow>('body_product', 'Body Product', { showByDefault: false, group: 'Collection Details' }),
    c.text<MpoxCaseRow>('other_body_product', 'Other Body Product', { showByDefault: false, group: 'Collection Details' }),
    c.text<MpoxCaseRow>('environmental_material', 'Environmental Material', { showByDefault: false, group: 'Collection Details' }),
    c.text<MpoxCaseRow>('other_environmental_material', 'Other Environmental Material', { showByDefault: false, group: 'Collection Details' }),

    // Strain and Isolation Information
    c.text<MpoxCaseRow>('organism', 'Organism', { showByDefault: false, group: 'Organism Information' }),
    c.text<MpoxCaseRow>('other_organism', 'Other Organism', { showByDefault: false, group: 'Organism Information' }),

    // Host Information
    c.text<MpoxCaseRow>('host_subject_id', 'Subject ID', { showByDefault: false, group: 'Host Information' }),
    c.text<MpoxCaseRow>('host_scientific_name', 'Scientific Name', { showByDefault: false, group: 'Host Information' }),
    c.text<MpoxCaseRow>('other_host_scientific_name', 'Other Scientific Name', { showByDefault: false, group: 'Host Information' }),
    c.number<MpoxCaseRow>('host_age', 'Age', { showByDefault: false, group: 'Host Information' }),
    c.text<MpoxCaseRow>('host_age_unit', 'Age Unit', { showByDefault: false, group: 'Host Information' }),
    c.text<MpoxCaseRow>('host_sex', 'Sex', { showByDefault: false, group: 'Host Information' }),
    c.text<MpoxCaseRow>('other_host_sex', 'Other Sex', { showByDefault: false, group: 'Host Information' }),
    c.text<MpoxCaseRow>('host_health_state', 'Health State', { showByDefault: false, group: 'Host Information' }),
    c.text<MpoxCaseRow>('host_health_status_details', 'Health Status', { showByDefault: false, group: 'Host Information' }),
    c.text<MpoxCaseRow>('other_host_health_status_details', 'Other Health Status', { showByDefault: false, group: 'Host Information' }),
    c.text<MpoxCaseRow>('host_disease', 'Disease', { showByDefault: false, group: 'Host Information' }),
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
    c.text<MpoxCaseRow>('fasta_header_name', 'Fasta Header', { showByDefault: false, group: 'Sequencing' }),
    c.text<MpoxCaseRow>('fasta_file_name', 'Fasta File', { showByDefault: false, group: 'Sequencing' }),
    c.text<MpoxCaseRow>('sequenced_by', 'Sequenced By', { showByDefault: false, group: 'Sequencing' }),
    c.text<MpoxCaseRow>('purpose_of_sequencing', 'Sequencing Purpose', { showByDefault: false, group: 'Sequencing' }),
    c.text<MpoxCaseRow>('other_purpose_of_sequencing', 'Other Sequencing Purpose', { showByDefault: false, group: 'Sequencing' }),
    c.date<MpoxCaseRow>('sequencing_date', 'Sequencing Date', { showByDefault: false, group: 'Sequencing' }),
    c.text<MpoxCaseRow>('sequencing_assay_type', 'Sequencing Assay', { showByDefault: false, group: 'Sequencing' }),
    c.text<MpoxCaseRow>('sequencing_instrument', 'Sequencing Instrument', { showByDefault: false, group: 'Sequencing' }),
    c.text<MpoxCaseRow>('other_sequencing_instrument', 'Other Sequencing Instrument', { showByDefault: false, group: 'Sequencing' }),

    // Bioinformatics and QC Metrics
    c.number<MpoxCaseRow>('breadth_of_coverage_value', 'Coverage Breadth', { showByDefault: false, group: 'Sequencing Quality' }),
    c.number<MpoxCaseRow>('depth_of_coverage_value', 'Coverage Depth', { showByDefault: false, group: 'Sequencing Quality' }),
    c.text<MpoxCaseRow>('reference_genome_accession', 'Reference Accession', { showByDefault: false, group: 'Sequencing Quality' }),
    c.text<MpoxCaseRow>('bioinformatics_protocol', 'Bioinformatics Protocol', { showByDefault: false, group: 'Sequencing Quality' }),

    // Lineage and Variant Information
    c.text<MpoxCaseRow>('lineage_clade_name', 'Lineage Name', { showByDefault: false, group: 'Lineage Information' }),
    c.text<MpoxCaseRow>('other_lineage_clade_name', 'Other Lineage Name', { showByDefault: false, group: 'Lineage Information' }),

    // Pathogen Diagnostic Testing
    c.text<MpoxCaseRow>('assay_target_name_1', 'Assay Target', { showByDefault: false, group: 'Diagnostic Testing' }),
    c.text<MpoxCaseRow>('gene_name_1', 'Gene Name', { showByDefault: false, group: 'Diagnostic Testing' }),
    c.text<MpoxCaseRow>('gene_symbol_1', 'Gene Symbol', { showByDefault: false, group: 'Diagnostic Testing' }),
    c.text<MpoxCaseRow>('diagnostic_pcr_protocol_1', 'PCR Protocol', { showByDefault: false, group: 'Diagnostic Testing' }),
    c.number<MpoxCaseRow>('diagnostic_pcr_Ct_value_1', 'PCR Ct', { showByDefault: false, group: 'Diagnostic Testing' }),
  ]
}

export function getMpoxSpecificFilters<T extends MpoxCaseRow>(): FilterSpec<T, any>[] {
  return [
    // Sample Collection (filterable fields from spec)
    {
      id: 'sample_collected_by',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).sample_collected_by,
      gateByColumnVisibility: true,
    },
    {
      id: 'geo_loc_name_state_province_territory',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).geo_loc_name_state_province_territory,
      gateByColumnVisibility: true,
    },

    // Organism Information
    {
      id: 'organism',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).organism,
      gateByColumnVisibility: true,
    },

    // Host Information (filterable fields from spec)
    {
      id: 'host_scientific_name',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).host_scientific_name,
      gateByColumnVisibility: true,
    },
    {
      id: 'host_disease',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).host_disease,
      gateByColumnVisibility: true,
    },

    // Sequencing (filterable fields from spec)
    {
      id: 'sequenced_by',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).sequenced_by,
      gateByColumnVisibility: true,
    },
    {
      id: 'purpose_of_sequencing',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).purpose_of_sequencing,
      gateByColumnVisibility: true,
    },
    {
      id: 'sequencing_instrument',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).sequencing_instrument,
      gateByColumnVisibility: true,
    },

    // Age as a number range filter (recommended field)
    {
      id: 'host_age',
      type: 'numberRange' as const,
      defaultValue: [0, 0] as [number, number],
      gateByColumnVisibility: true,
      getValue: (r: T) => (r as any).host_age,
      getBounds: (rows: T[]) => {
        const ages = rows
          .map((r: T) => {
            const age = (r as any).host_age
            return typeof age === 'string' ? parseFloat(age) : age
          })
          .filter((age) => !isNaN(age) && age != null)
        return ages.length > 0 ? { min: Math.min(...ages), max: Math.max(...ages) } : { min: 0, max: 120 }
      },
      predicate: (row: T, value: [number, number]) => {
        const [min, max] = value ?? [0, 0]
        const cellValue = (row as any).host_age
        const age = typeof cellValue === 'string' ? parseFloat(cellValue) : cellValue
        if (age == null || isNaN(age)) return false
        
        if (min === 0 && max === 0) return true
        
        return age >= min && age <= max
      },
    },

    // Sex as multiSelect filter
    {
      id: 'host_sex',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).host_sex,
      gateByColumnVisibility: true,
    },

    // Vaccination status filter
    {
      id: 'host_vaccination_status',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).host_vaccination_status,
      gateByColumnVisibility: true,
    },

    // Health outcome filter
    {
      id: 'host_health_outcome',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).host_health_outcome,
      gateByColumnVisibility: true,
    },

    // Risk factors filter
    {
      id: 'pre_existing_conditions_and_risk_factors',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).pre_existing_conditions_and_risk_factors,
      gateByColumnVisibility: true,
    },
  ]
}
