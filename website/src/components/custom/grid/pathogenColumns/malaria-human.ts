import type { ColumnDef } from '@/components/custom/grid/useDataGrid'
import type { FilterSpec } from '@/components/custom/grid/filters/registry'
import { c } from '@/components/custom/grid/columns'
import type { CommonCaseData } from './types'

export interface MalariaHumanSpecificData {
  // Database Identifiers
  case_id: string
  biosample_accession: string
  sequence_read_accession: string
  assembly_accession: string
  
  // Sample collection and processing
  sample_collected_by: string
  other_sample_collected_by: string
  study_site_id: string
  population: string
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
  diagnostic_procedure_of_malaria: string
  other_diagnostic_procedure_of_malaria: string
  biospecimen_processing_date: string
  
  // Strain and isolation information
  other_organism: string
  strain: string
  genotype: string
  phenotype: string
  other_phenotype: string
  drug_resistance_type: string
  other_drug_resistance_type: string
  diagnostic_resistance_type: string
  other_diagnostic_resistance_type: string
  
  // Host information
  host_subject_id: string
  host_scientific_name: string
  other_host_scientific_name: string
  host_age: number | string
  host_age_unit: string
  host_age_bin: string
  host_sex: string
  other_host_sex: string
  host_health_state: string
  other_host_health_state: string
  infectious_agent: string
  host_disease: string
  other_host_disease: string
  host_disease_stage: string
  other_host_disease_stage: string
  host_health_outcome: string
  other_host_health_outcome: string
  host_residence_geo_loc_name_country: string
  symptom_onset_date: string
  signs_and_symptoms: string
  antimalarials: string
  other_antimalarials: string
  
  // Host vaccination information
  host_vaccination_status: string
  vaccine_name: string
  vaccination_history: string
  
  // Host exposure information
  location_of_exposure_geo_loc_name_country: string
  travel_history: string
  
  // Host reinfection information
  prior_malaria_infection_isolate_id: string
  prior_antibiotic_treatment_during_prior_malaria_infection: string
  prior_antimalarial_treatment_agent: string
  
  // Sequencing
  fasta_header_name: string
  fasta_file_name: string
  sequenced_by: string
  other_purpose_of_sequencing: string
  sequencing_date: string
  sequencing_assay_type: string
  other_sequencing_assay_type: string
  other_sequencing_instrument: string
  
  // Bioinformatics and QC metrics
  breadth_of_coverage_value: number | string
  depth_of_coverage_value: number | string
  reference_genome_accession: string
  bioinformatics_protocol: string
  virulence_factor_gene: string
  resistance_gene_name: string
  other_resistance_gene_name: string
  resistance_gene_symbol: string
  resistance_variant: string
  other_resistance_variant: string
  
  // Lineage and Variant information
  lineage_clade_name: string
}

export type MalariaHumanCaseRow = CommonCaseData & Partial<MalariaHumanSpecificData>

export function getMalariaHumanSpecificColumns(): ColumnDef<MalariaHumanCaseRow>[] {
  return [
    // Database Identifiers
    c.text<MalariaHumanCaseRow>('case_id', 'Case ID', { showByDefault: false, group: 'Sample Identification' }),
    c.text<MalariaHumanCaseRow>('biosample_accession', 'Biosample Accession', { showByDefault: false, group: 'Sample Identification' }),
    c.text<MalariaHumanCaseRow>('sequence_read_accession', 'Read Accession', { showByDefault: false, group: 'Sample Identification' }),
    c.text<MalariaHumanCaseRow>('assembly_accession', 'Assembly Accession', { showByDefault: false, group: 'Sample Identification' }),

    // Sample Collection Details
    c.text<MalariaHumanCaseRow>('sample_collected_by', 'Collected By', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaHumanCaseRow>('other_sample_collected_by', 'Other Collected By', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaHumanCaseRow>('study_site_id', 'Site ID', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaHumanCaseRow>('population', 'Population', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaHumanCaseRow>('purpose_of_sampling', 'Sampling Purpose', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaHumanCaseRow>('geo_loc_name_state_province_territory', 'Province', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaHumanCaseRow>('anatomical_material', 'Anatomical Material', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaHumanCaseRow>('other_anatomical_material', 'Other Anatomical Material', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaHumanCaseRow>('anatomical_part', 'Anatomical Part', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaHumanCaseRow>('other_anatomical_part', 'Other Anatomical Part', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaHumanCaseRow>('body_product', 'Body Product', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaHumanCaseRow>('other_body_product', 'Other Body Product', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaHumanCaseRow>('environmental_material', 'Environmental Material', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaHumanCaseRow>('other_environmental_material', 'Other Environmental Material', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaHumanCaseRow>('diagnostic_procedure_of_malaria', 'Diagnostic Procedure', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaHumanCaseRow>('other_diagnostic_procedure_of_malaria', 'Other Diagnostic Procedure', { showByDefault: false, group: 'Collection Details' }),
    c.date<MalariaHumanCaseRow>('biospecimen_processing_date', 'Processing Date', { showByDefault: false, group: 'Collection Details' }),

    // Strain and Isolation
    c.text<MalariaHumanCaseRow>('other_organism', 'Other Organism', { showByDefault: false, group: 'Pathogen Information' }),
    c.text<MalariaHumanCaseRow>('strain', 'Strain', { showByDefault: false, group: 'Pathogen Information' }),
    c.text<MalariaHumanCaseRow>('genotype', 'Genotype', { showByDefault: false, group: 'Pathogen Information' }),
    c.text<MalariaHumanCaseRow>('phenotype', 'Phenotype', { showByDefault: false, group: 'Pathogen Information' }),
    c.text<MalariaHumanCaseRow>('other_phenotype', 'Other Phenotype', { showByDefault: false, group: 'Pathogen Information' }),
    c.text<MalariaHumanCaseRow>('drug_resistance_type', 'Drug Resistance', { showByDefault: false, group: 'Pathogen Information' }),
    c.text<MalariaHumanCaseRow>('other_drug_resistance_type', 'Other Drug Resistance', { showByDefault: false, group: 'Pathogen Information' }),
    c.text<MalariaHumanCaseRow>('diagnostic_resistance_type', 'Diagnostic Resistance', { showByDefault: false, group: 'Pathogen Information' }),
    c.text<MalariaHumanCaseRow>('other_diagnostic_resistance_type', 'Other Diagnostic Resistance', { showByDefault: false, group: 'Pathogen Information' }),

    // Host Information
    c.text<MalariaHumanCaseRow>('host_subject_id', 'Subject ID', { showByDefault: false, group: 'Host Information' }),
    c.text<MalariaHumanCaseRow>('host_scientific_name', 'Scientific Name', { showByDefault: false, group: 'Host Information' }),
    c.text<MalariaHumanCaseRow>('other_host_scientific_name', 'Other Scientific Name', { showByDefault: false, group: 'Host Information' }),
    c.number<MalariaHumanCaseRow>('host_age', 'Age', { showByDefault: false, group: 'Host Information' }),
    c.text<MalariaHumanCaseRow>('host_age_unit', 'Age Unit', { showByDefault: false, group: 'Host Information' }),
    c.text<MalariaHumanCaseRow>('host_age_bin', 'Age Bin', { showByDefault: false, group: 'Host Information' }),
    c.text<MalariaHumanCaseRow>('host_sex', 'Sex', { showByDefault: false, group: 'Host Information' }),
    c.text<MalariaHumanCaseRow>('other_host_sex', 'Other Sex', { showByDefault: false, group: 'Host Information' }),
    c.text<MalariaHumanCaseRow>('host_health_state', 'Health State', { showByDefault: false, group: 'Host Information' }),
    c.text<MalariaHumanCaseRow>('other_host_health_state', 'Other Health State', { showByDefault: false, group: 'Host Information' }),
    c.text<MalariaHumanCaseRow>('infectious_agent', 'Infectious Agent', { showByDefault: false, group: 'Host Information' }),
    c.text<MalariaHumanCaseRow>('host_disease', 'Disease', { showByDefault: false, group: 'Host Information' }),
    c.text<MalariaHumanCaseRow>('other_host_disease', 'Other Disease', { showByDefault: false, group: 'Host Information' }),
    c.text<MalariaHumanCaseRow>('host_disease_stage', 'Disease Stage', { showByDefault: false, group: 'Host Information' }),
    c.text<MalariaHumanCaseRow>('other_host_disease_stage', 'Other Disease Stage', { showByDefault: false, group: 'Host Information' }),
    c.text<MalariaHumanCaseRow>('host_health_outcome', 'Health Outcome', { showByDefault: false, group: 'Host Information' }),
    c.text<MalariaHumanCaseRow>('other_host_health_outcome', 'Other Health Outcome', { showByDefault: false, group: 'Host Information' }),
    c.text<MalariaHumanCaseRow>('host_residence_geo_loc_name_country', 'Residence Country', { showByDefault: false, group: 'Host Information' }),
    c.date<MalariaHumanCaseRow>('symptom_onset_date', 'Symptoms Begin', { showByDefault: false, group: 'Host Information' }),
    c.text<MalariaHumanCaseRow>('signs_and_symptoms', 'Symptoms', { showByDefault: false, group: 'Host Information' }),
    c.text<MalariaHumanCaseRow>('antimalarials', 'Antimalarials', { showByDefault: false, group: 'Host Information' }),
    c.text<MalariaHumanCaseRow>('other_antimalarials', 'Other Antimalarials', { showByDefault: false, group: 'Host Information' }),

    // Vaccination Information
    c.text<MalariaHumanCaseRow>('host_vaccination_status', 'Vaccination Status', { showByDefault: false, group: 'Vaccination Information' }),
    c.text<MalariaHumanCaseRow>('vaccine_name', 'Vaccine', { showByDefault: false, group: 'Vaccination Information' }),
    c.text<MalariaHumanCaseRow>('vaccination_history', 'Vaccination History', { showByDefault: false, group: 'Vaccination Information' }),

    // Exposure Information
    c.text<MalariaHumanCaseRow>('location_of_exposure_geo_loc_name_country', 'Exposure Country', { showByDefault: false, group: 'Exposure Information' }),
    c.text<MalariaHumanCaseRow>('travel_history', 'Travel History', { showByDefault: false, group: 'Exposure Information' }),

    // Reinfection Information
    c.text<MalariaHumanCaseRow>('prior_malaria_infection_isolate_id', 'Prior Infection Isolate', { showByDefault: false, group: 'Reinfection Information' }),
    c.text<MalariaHumanCaseRow>('prior_antibiotic_treatment_during_prior_malaria_infection', 'Prior Treatment', { showByDefault: false, group: 'Reinfection Information' }),
    c.text<MalariaHumanCaseRow>('prior_antimalarial_treatment_agent', 'Treatment Agent', { showByDefault: false, group: 'Reinfection Information' }),

    // Sequencing
    c.text<MalariaHumanCaseRow>('fasta_header_name', 'Fasta Header', { showByDefault: false, group: 'Sequencing Information' }),
    c.text<MalariaHumanCaseRow>('fasta_file_name', 'Fasta File', { showByDefault: false, group: 'Sequencing Information' }),
    c.text<MalariaHumanCaseRow>('sequenced_by', 'Sequenced By', { showByDefault: false, group: 'Sequencing Information' }),
    c.text<MalariaHumanCaseRow>('other_purpose_of_sequencing', 'Other Sequencing Purpose', { showByDefault: false, group: 'Sequencing Information' }),
    c.date<MalariaHumanCaseRow>('sequencing_date', 'Sequencing Date', { showByDefault: false, group: 'Sequencing Information' }),
    c.text<MalariaHumanCaseRow>('sequencing_assay_type', 'Sequencing Assay', { showByDefault: false, group: 'Sequencing Information' }),
    c.text<MalariaHumanCaseRow>('other_sequencing_assay_type', 'Other Sequencing Assay', { showByDefault: false, group: 'Sequencing Information' }),
    c.text<MalariaHumanCaseRow>('other_sequencing_instrument', 'Other Sequencing Instrument', { showByDefault: false, group: 'Sequencing Information' }),

    // Bioinformatics & QC
    c.number<MalariaHumanCaseRow>('breadth_of_coverage_value', 'Coverage Breadth', { showByDefault: false, group: 'Sequencing Quality' }),
    c.number<MalariaHumanCaseRow>('depth_of_coverage_value', 'Coverage Depth', { showByDefault: false, group: 'Sequencing Quality' }),
    c.text<MalariaHumanCaseRow>('reference_genome_accession', 'Reference Accession', { showByDefault: false, group: 'Sequencing Quality' }),
    c.text<MalariaHumanCaseRow>('bioinformatics_protocol', 'Bioinformatics Protocol', { showByDefault: false, group: 'Sequencing Quality' }),
    c.text<MalariaHumanCaseRow>('virulence_factor_gene', 'Virulence Factor', { showByDefault: false, group: 'Sequencing Quality' }),
    c.text<MalariaHumanCaseRow>('resistance_gene_name', 'Resistance Gene', { showByDefault: false, group: 'Sequencing Quality' }),
    c.text<MalariaHumanCaseRow>('other_resistance_gene_name', 'Other Resistance Gene', { showByDefault: false, group: 'Sequencing Quality' }),
    c.text<MalariaHumanCaseRow>('resistance_gene_symbol', 'Gene Symbol', { showByDefault: false, group: 'Sequencing Quality' }),
    c.text<MalariaHumanCaseRow>('resistance_variant', 'Resistance Variant', { showByDefault: false, group: 'Sequencing Quality' }),
    c.text<MalariaHumanCaseRow>('other_resistance_variant', 'Other Resistance Variant', { showByDefault: false, group: 'Sequencing Quality' }),

    // Lineage Information
    c.text<MalariaHumanCaseRow>('lineage_clade_name', 'Lineage', { showByDefault: false, group: 'Lineage Information' }),
  ]
}

export function getMalariaHumanSpecificFilters<T extends MalariaHumanCaseRow>(): FilterSpec<T, any>[] {
  return [
    // Sample Collection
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
      id: 'diagnostic_procedure_of_malaria',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).diagnostic_procedure_of_malaria,
      gateByColumnVisibility: true,
    },

    // Pathogen Information
    {
      id: 'drug_resistance_type',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).drug_resistance_type,
      gateByColumnVisibility: true,
    },
    {
      id: 'phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).phenotype,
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
      id: 'signs_and_symptoms',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).signs_and_symptoms,
      gateByColumnVisibility: true,
    },
    {
      id: 'antimalarials',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).antimalarials,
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

    // Resistance Information
    {
      id: 'resistance_gene_name',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).resistance_gene_name,
      gateByColumnVisibility: true,
    },
  ]
}
