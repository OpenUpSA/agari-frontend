import type { ColumnDef } from '@/components/custom/grid/useDataGrid'
import type { FilterSpec } from '@/components/custom/grid/filters/registry'
import { c } from '@/components/custom/grid/utils'
import type { CommonCaseData } from './types'

export interface MalariaHumanSpecificData {
  organism: string
  host_scientific_name: string
  host_disease: string
  sequenced_by: string
  study_id: string
  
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
  other_host_scientific_name: string
  host_age: number | string
  host_age_unit: string
  host_age_bin: string
  host_sex: string
  other_host_sex: string
  host_health_state: string
  other_host_health_state: string
  infectious_agent: string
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
    c.text<MalariaHumanCaseRow>('organism', 'Organism', { 
      showByDefault: true, // UNIVERSAL DEFAULT
      group: 'Pathogen Information' 
    }),
    c.text<MalariaHumanCaseRow>('host_scientific_name', 'Scientific Name', { 
      showByDefault: true, // UNIVERSAL DEFAULT
      group: 'Host Information' 
    }),
    c.text<MalariaHumanCaseRow>('host_disease', 'Disease', { 
      showByDefault: true, // UNIVERSAL DEFAULT
      group: 'Host Information' 
    }),
    c.text<MalariaHumanCaseRow>('sequenced_by', 'Sequenced By', { 
      showByDefault: true, // UNIVERSAL DEFAULT
      group: 'Sequencing Information' 
    }),
    c.text<MalariaHumanCaseRow>('study_id', 'Study ID', { 
      showByDefault: true, // UNIVERSAL DEFAULT
      group: 'Sample Identification' 
    }),
    
    // Database Identifiers
    c.text<MalariaHumanCaseRow>('case_id', 'Case ID', { showByDefault: false, group: 'Sample Identification' }),
    c.text<MalariaHumanCaseRow>('biosample_accession', 'Biosample Accession', { showByDefault: false, group: 'Sample Identification' }),
    c.text<MalariaHumanCaseRow>('sequence_read_accession', 'Read Accession', { showByDefault: false, group: 'Sample Identification' }),
    c.text<MalariaHumanCaseRow>('assembly_accession', 'Assembly Accession', { showByDefault: false, group: 'Sample Identification' }),

    // Sample Collection Details
    c.text<MalariaHumanCaseRow>('other_sample_collected_by', 'Other Collected By', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaHumanCaseRow>('study_site_id', 'Site ID', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaHumanCaseRow>('population', 'Population', { showByDefault: false, group: 'Collection Details' }),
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
    c.text<MalariaHumanCaseRow>('other_host_scientific_name', 'Other Scientific Name', { showByDefault: false, group: 'Host Information' }),
    c.number<MalariaHumanCaseRow>('host_age', 'Age', { showByDefault: false, group: 'Host Information' }),
    c.text<MalariaHumanCaseRow>('host_age_unit', 'Age Unit', { showByDefault: false, group: 'Host Information' }),
    c.text<MalariaHumanCaseRow>('host_age_bin', 'Age Bin', { showByDefault: false, group: 'Host Information' }),
    c.text<MalariaHumanCaseRow>('host_sex', 'Sex', { showByDefault: false, group: 'Host Information' }),
    c.text<MalariaHumanCaseRow>('other_host_sex', 'Other Sex', { showByDefault: false, group: 'Host Information' }),
    c.text<MalariaHumanCaseRow>('host_health_state', 'Health State', { showByDefault: false, group: 'Host Information' }),
    c.text<MalariaHumanCaseRow>('other_host_health_state', 'Other Health State', { showByDefault: false, group: 'Host Information' }),
    c.text<MalariaHumanCaseRow>('infectious_agent', 'Infectious Agent', { showByDefault: false, group: 'Host Information' }),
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
    c.text<MalariaHumanCaseRow>('lineage_clade_name', 'Lineage', { showByDefault: false, group: 'Pathogen Information' }),
  ]
}

export function getMalariaHumanSpecificFilters<T extends MalariaHumanCaseRow>(): FilterSpec<T, any>[] {
  const filters: FilterSpec<T, any>[] = [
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
    {
      id: 'study_id',
      type: 'text' as const,
      defaultValue: '',
      getValue: (r: T) => (r as any).study_id,
      gateByColumnVisibility: false,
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

    // Host Information)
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

    // Database Identifiers
    {
      id: 'case_id',
      type: 'text' as const,
      defaultValue: '',
      getValue: (r: T) => (r as any).case_id,
      gateByColumnVisibility: true,
    },
    {
      id: 'biosample_accession',
      type: 'text' as const,
      defaultValue: '',
      getValue: (r: T) => (r as any).biosample_accession,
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

    // Collection Details (Additional)
    {
      id: 'other_sample_collected_by',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_sample_collected_by,
      gateByColumnVisibility: true,
    },
    {
      id: 'study_site_id',
      type: 'text' as const,
      defaultValue: '',
      getValue: (r: T) => (r as any).study_site_id,
      gateByColumnVisibility: true,
    },
    {
      id: 'population',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).population,
      gateByColumnVisibility: true,
    },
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
    {
      id: 'other_diagnostic_procedure_of_malaria',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_diagnostic_procedure_of_malaria,
      gateByColumnVisibility: true,
    },
    {
      id: 'biospecimen_processing_date',
      type: 'dateRange' as const,
      defaultValue: { from: undefined, to: undefined },
      getValue: (r: T) => (r as any).biospecimen_processing_date,
      gateByColumnVisibility: true,
    },

    // Pathogen Information (Additional)
    {
      id: 'other_organism',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_organism,
      gateByColumnVisibility: true,
    },
    {
      id: 'strain',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).strain,
      gateByColumnVisibility: true,
    },
    {
      id: 'genotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).genotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'other_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_phenotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'other_drug_resistance_type',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_drug_resistance_type,
      gateByColumnVisibility: true,
    },
    {
      id: 'diagnostic_resistance_type',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).diagnostic_resistance_type,
      gateByColumnVisibility: true,
    },
    {
      id: 'other_diagnostic_resistance_type',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_diagnostic_resistance_type,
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
      id: 'host_age',
      type: 'numberRange' as const,
      defaultValue: [0, 120] as [number, number],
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
      id: 'other_host_sex',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_host_sex,
      gateByColumnVisibility: true,
    },
    {
      id: 'other_host_health_state',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_host_health_state,
      gateByColumnVisibility: true,
    },
    {
      id: 'infectious_agent',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).infectious_agent,
      gateByColumnVisibility: true,
    },
    {
      id: 'other_host_disease',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_host_disease,
      gateByColumnVisibility: true,
    },
    {
      id: 'host_disease_stage',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).host_disease_stage,
      gateByColumnVisibility: true,
    },
    {
      id: 'other_host_disease_stage',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_host_disease_stage,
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
      id: 'host_residence_geo_loc_name_country',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).host_residence_geo_loc_name_country,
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
      id: 'other_antimalarials',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_antimalarials,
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

    // Travel/Exposure
    {
      id: 'travel_history',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).travel_history,
      gateByColumnVisibility: true,
    },

    // Sequencing (Additional)
    {
      id: 'fasta_header_name',
      type: 'text' as const,
      defaultValue: '',
      getValue: (r: T) => (r as any).fasta_header_name,
      gateByColumnVisibility: true,
    },
    {
      id: 'fasta_file_name',
      type: 'text' as const,
      defaultValue: '',
      getValue: (r: T) => (r as any).fasta_file_name,
      gateByColumnVisibility: true,
    },
    {
      id: 'other_purpose_of_sequencing',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_purpose_of_sequencing,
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
      id: 'sequencing_assay_type',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).sequencing_assay_type,
      gateByColumnVisibility: true,
    },
    {
      id: 'other_sequencing_assay_type',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_sequencing_assay_type,
      gateByColumnVisibility: true,
    },
    {
      id: 'other_sequencing_instrument',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_sequencing_instrument,
      gateByColumnVisibility: true,
    },

    // Bioinformatics & QC (Additional)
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
      id: 'reference_genome_accession',
      type: 'text' as const,
      defaultValue: '',
      getValue: (r: T) => (r as any).reference_genome_accession,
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
      id: 'virulence_factor_gene',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).virulence_factor_gene,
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
    {
      id: 'other_resistance_gene_name',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_resistance_gene_name,
      gateByColumnVisibility: true,
    },
    {
      id: 'resistance_gene_symbol',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).resistance_gene_symbol,
      gateByColumnVisibility: true,
    },
    {
      id: 'resistance_variant',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).resistance_variant,
      gateByColumnVisibility: true,
    },
    {
      id: 'other_resistance_variant',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_resistance_variant,
      gateByColumnVisibility: true,
    },

    // Lineage
    {
      id: 'lineage_clade_name',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).lineage_clade_name,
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
