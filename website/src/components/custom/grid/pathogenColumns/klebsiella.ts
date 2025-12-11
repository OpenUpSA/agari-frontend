import type { ColumnDef } from '@/components/custom/grid/useDataGrid'
import type { FilterSpec } from '@/components/custom/grid/filters/registry'
import { c } from '@/components/custom/grid/utils'
import type { CommonCaseData } from './types'

export interface KlebsiellaSpecificData {
  organism: string
  sequenced_by: string
  study_id: string
  specimen_source_material_category: string
  biospecimen: string
  
  // Database Identifiers
  sra_accession: string
  genbank_accession: string
  gisaid_accession: string
  
  // Sample collection and processing
  collected_by: string
  collector_sample_id: string
  sample_storage_conditions: string
  
  // Strain and isolation information
  strain: string
  isolate: string
  collected_by_laboratory_typing: string
  
  // Subject (host) information
  subject_exposure: string
  subject_sex: string
  subject_age: number | string
  signs_and_symptoms: string
  
  // Specimen source
  anatomical_material: string
  anatomical_part: string
  body_product: string
  environmental_material: string
  environmental_site: string
  collection_device: string
  collection_method: string
  
  // Sample processing
  specimen_processing: string
  lab_host: string
  passage_number: string
  passage_method: string
  biomaterial_extracted: string
  
  // Strain and isolate details
  serovar: string
  serotype: string
  
  // Antimicrobial resistance and testing
  antimicrobial_resistance_phenotype: string
  antimicrobial_agent: string
  resistance_mechanism: string
  antimicrobial_phenotype: string
  
  // Sequencing
  library_id: string
  amplicon_pcr_primer_scheme: string
  amplicon_size: string
  library_preparation_kit: string
  flow_cell_barcode: string
  sequencing_protocol_name: string
  sequencing_kit_number: string
  
  // Raw sequence data processing
  dehosting_method: string
  
  // Bioinformatics and quality control
  bioinformatics_protocol: string
  gene_name_1: string
  diagnostic_pcr_ct_value_1: string
  authors: string
  
  // Public health information
  purpose_of_surveillance: string
  
  // Database identifiers
  bioproject_accession: string
  biosample_accession: string
}

export type KlebsiellaCaseRow = CommonCaseData & Partial<KlebsiellaSpecificData>

export function getKlebsiellaSpecificColumns(): ColumnDef<KlebsiellaCaseRow>[] {
  return [
    // Additional required fields
    c.text<KlebsiellaCaseRow>('organism', 'Organism', { showByDefault: true, group: 'Pathogen Information' }),
    c.text<KlebsiellaCaseRow>('sequenced_by', 'Sequenced By', { showByDefault: false, group: 'Sequencing Information' }),
    c.text<KlebsiellaCaseRow>('study_id', 'Study ID', { showByDefault: true, group: 'Sample Identification' }),
    c.text<KlebsiellaCaseRow>('specimen_source_material_category', 'Specimen Source', { showByDefault: false, group: 'Collection Details' }),
    c.text<KlebsiellaCaseRow>('biospecimen', 'Biospecimen', { showByDefault: false, group: 'Collection Details' }),
    
    // Database Identifiers
    c.text<KlebsiellaCaseRow>('sra_accession', 'SRA Accession', { showByDefault: false, group: 'Sample Identification' }),
    c.text<KlebsiellaCaseRow>('genbank_accession', 'GenBank Accession', { showByDefault: false, group: 'Sample Identification' }),
    c.text<KlebsiellaCaseRow>('gisaid_accession', 'GISAID Accession', { showByDefault: false, group: 'Sample Identification' }),
    c.text<KlebsiellaCaseRow>('bioproject_accession', 'BioProject Accession', { showByDefault: false, group: 'Sample Identification' }),

    // Sample Collection
    c.text<KlebsiellaCaseRow>('collected_by', 'Collected By', { showByDefault: false, group: 'Collection Details' }),
    c.text<KlebsiellaCaseRow>('collector_sample_id', 'Collector Sample ID', { showByDefault: false, group: 'Collection Details' }),
    c.text<KlebsiellaCaseRow>('sample_storage_conditions', 'Storage Conditions', { showByDefault: false, group: 'Collection Details' }),

    // Strain and Isolation
    c.text<KlebsiellaCaseRow>('strain', 'Strain', { showByDefault: false, group: 'Pathogen Information' }),
    c.text<KlebsiellaCaseRow>('isolate', 'Isolate', { showByDefault: false, group: 'Pathogen Information' }),
    c.text<KlebsiellaCaseRow>('collected_by_laboratory_typing', 'Lab Typing', { showByDefault: false, group: 'Pathogen Information' }),

    // Subject Information
    c.text<KlebsiellaCaseRow>('subject_exposure', 'Subject Exposure', { showByDefault: false, group: 'Subject Information' }),
    c.text<KlebsiellaCaseRow>('subject_sex', 'Sex', { showByDefault: false, group: 'Subject Information' }),
    c.number<KlebsiellaCaseRow>('subject_age', 'Age', { showByDefault: false, group: 'Subject Information' }),
    c.text<KlebsiellaCaseRow>('signs_and_symptoms', 'Symptoms', { showByDefault: false, group: 'Subject Information' }),

    // Specimen Source
    c.text<KlebsiellaCaseRow>('anatomical_material', 'Anatomical Material', { showByDefault: false, group: 'Specimen Source' }),
    c.text<KlebsiellaCaseRow>('anatomical_part', 'Anatomical Part', { showByDefault: false, group: 'Specimen Source' }),
    c.text<KlebsiellaCaseRow>('body_product', 'Body Product', { showByDefault: false, group: 'Specimen Source' }),
    c.text<KlebsiellaCaseRow>('environmental_material', 'Environmental Material', { showByDefault: false, group: 'Specimen Source' }),
    c.text<KlebsiellaCaseRow>('environmental_site', 'Environmental Site', { showByDefault: false, group: 'Specimen Source' }),
    c.text<KlebsiellaCaseRow>('collection_device', 'Collection Device', { showByDefault: false, group: 'Specimen Source' }),
    c.text<KlebsiellaCaseRow>('collection_method', 'Collection Method', { showByDefault: false, group: 'Specimen Source' }),

    // Sample Processing
    c.text<KlebsiellaCaseRow>('specimen_processing', 'Specimen Processing', { showByDefault: false, group: 'Processing Information' }),
    c.text<KlebsiellaCaseRow>('lab_host', 'Lab Host', { showByDefault: false, group: 'Processing Information' }),
    c.text<KlebsiellaCaseRow>('passage_number', 'Passage Number', { showByDefault: false, group: 'Processing Information' }),
    c.text<KlebsiellaCaseRow>('passage_method', 'Passage Method', { showByDefault: false, group: 'Processing Information' }),
    c.text<KlebsiellaCaseRow>('biomaterial_extracted', 'Biomaterial Extracted', { showByDefault: false, group: 'Processing Information' }),

    // Strain Details
    c.text<KlebsiellaCaseRow>('serovar', 'Serovar', { showByDefault: false, group: 'Pathogen Information' }),
    c.text<KlebsiellaCaseRow>('serotype', 'Serotype', { showByDefault: false, group: 'Pathogen Information' }),

    // Antimicrobial Resistance
    c.text<KlebsiellaCaseRow>('antimicrobial_resistance_phenotype', 'Resistance Phenotype', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<KlebsiellaCaseRow>('antimicrobial_agent', 'Antimicrobial Agent', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<KlebsiellaCaseRow>('resistance_mechanism', 'Resistance Mechanism', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<KlebsiellaCaseRow>('antimicrobial_phenotype', 'Antimicrobial Phenotype', { showByDefault: false, group: 'Antimicrobial Resistance' }),

    // Sequencing
    c.text<KlebsiellaCaseRow>('library_id', 'Library ID', { showByDefault: false, group: 'Sequencing Information' }),
    c.text<KlebsiellaCaseRow>('amplicon_pcr_primer_scheme', 'PCR Primer Scheme', { showByDefault: false, group: 'Sequencing Information' }),
    c.text<KlebsiellaCaseRow>('amplicon_size', 'Amplicon Size', { showByDefault: false, group: 'Sequencing Information' }),
    c.text<KlebsiellaCaseRow>('library_preparation_kit', 'Library Prep Kit', { showByDefault: false, group: 'Sequencing Information' }),
    c.text<KlebsiellaCaseRow>('flow_cell_barcode', 'Flow Cell Barcode', { showByDefault: false, group: 'Sequencing Information' }),
    c.text<KlebsiellaCaseRow>('sequencing_protocol_name', 'Sequencing Protocol', { showByDefault: false, group: 'Sequencing Information' }),
    c.text<KlebsiellaCaseRow>('sequencing_kit_number', 'Sequencing Kit', { showByDefault: false, group: 'Sequencing Information' }),

    // Data Processing
    c.text<KlebsiellaCaseRow>('dehosting_method', 'Dehosting Method', { showByDefault: false, group: 'Sequencing Quality' }),
    c.text<KlebsiellaCaseRow>('bioinformatics_protocol', 'Bioinformatics Protocol', { showByDefault: false, group: 'Sequencing Quality' }),
    c.text<KlebsiellaCaseRow>('gene_name_1', 'Gene Name', { showByDefault: false, group: 'Sequencing Quality' }),
    c.text<KlebsiellaCaseRow>('diagnostic_pcr_ct_value_1', 'PCR Ct Value', { showByDefault: false, group: 'Sequencing Quality' }),

    // Additional Information
    c.text<KlebsiellaCaseRow>('authors', 'Authors', { showByDefault: false, group: 'Sample Identification' }),
    c.text<KlebsiellaCaseRow>('purpose_of_surveillance', 'Surveillance Purpose', { showByDefault: false, group: 'Collection Details' }),
  ]
}

export function getKlebsiellaSpecificFilters<T extends KlebsiellaCaseRow>(): FilterSpec<T, any>[] {
  const filters: FilterSpec<T, any>[] = [
    {
      id: 'organism',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).organism,
      gateByColumnVisibility: false,
    },
    {
      id: 'sequenced_by',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).sequenced_by,
      gateByColumnVisibility: true,
      optionSource: { type: 'aggregation', field: 'sequenced_by', keyword: false },
    },
    {
      id: 'specimen_source_material_category',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).specimen_source_material_category,
      gateByColumnVisibility: true,
    },
    {
      id: 'biospecimen',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).biospecimen,
      gateByColumnVisibility: true,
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
      id: 'collected_by',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).collected_by,
      gateByColumnVisibility: true,
    },
    {
      id: 'sample_storage_conditions',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).sample_storage_conditions,
      gateByColumnVisibility: true,
    },

    // Pathogen Information
    {
      id: 'strain',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).strain,
      gateByColumnVisibility: true,
    },
    {
      id: 'isolate',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).isolate,
      gateByColumnVisibility: true,
    },
    {
      id: 'serovar',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).serovar,
      gateByColumnVisibility: true,
    },
    {
      id: 'serotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).serotype,
      gateByColumnVisibility: true,
    },

    // Subject Information
    {
      id: 'subject_exposure',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).subject_exposure,
      gateByColumnVisibility: true,
    },
    {
      id: 'subject_sex',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).subject_sex,
      gateByColumnVisibility: true,
    },
    {
      id: 'signs_and_symptoms',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).signs_and_symptoms,
      gateByColumnVisibility: true,
    },

    // Specimen Source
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
    {
      id: 'collection_device',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).collection_device,
      gateByColumnVisibility: true,
    },
    {
      id: 'collection_method',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).collection_method,
      gateByColumnVisibility: true,
    },

    // Processing Information
    {
      id: 'specimen_processing',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).specimen_processing,
      gateByColumnVisibility: true,
    },
    {
      id: 'lab_host',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).lab_host,
      gateByColumnVisibility: true,
    },
    {
      id: 'biomaterial_extracted',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).biomaterial_extracted,
      gateByColumnVisibility: true,
    },

    // Antimicrobial Resistance
    {
      id: 'antimicrobial_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).antimicrobial_resistance_phenotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'antimicrobial_agent',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).antimicrobial_agent,
      gateByColumnVisibility: true,
    },
    {
      id: 'resistance_mechanism',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).resistance_mechanism,
      gateByColumnVisibility: true,
    },
    {
      id: 'antimicrobial_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).antimicrobial_phenotype,
      gateByColumnVisibility: true,
    },

    // Sequencing Information
    {
      id: 'library_preparation_kit',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).library_preparation_kit,
      gateByColumnVisibility: true,
    },
    {
      id: 'sequencing_protocol_name',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).sequencing_protocol_name,
      gateByColumnVisibility: true,
    },

    // Data Processing
    {
      id: 'dehosting_method',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).dehosting_method,
      gateByColumnVisibility: true,
    },
    {
      id: 'bioinformatics_protocol',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).bioinformatics_protocol,
      gateByColumnVisibility: true,
    },

    // Database Identifiers
    {
      id: 'sra_accession',
      type: 'text' as const,
      defaultValue: '',
      getValue: (r: T) => (r as any).sra_accession,
      gateByColumnVisibility: true,
    },
    {
      id: 'genbank_accession',
      type: 'text' as const,
      defaultValue: '',
      getValue: (r: T) => (r as any).genbank_accession,
      gateByColumnVisibility: true,
    },
    {
      id: 'gisaid_accession',
      type: 'text' as const,
      defaultValue: '',
      getValue: (r: T) => (r as any).gisaid_accession,
      gateByColumnVisibility: true,
    },
    {
      id: 'bioproject_accession',
      type: 'text' as const,
      defaultValue: '',
      getValue: (r: T) => (r as any).bioproject_accession,
      gateByColumnVisibility: true,
    },
    {
      id: 'collector_sample_id',
      type: 'text' as const,
      defaultValue: '',
      getValue: (r: T) => (r as any).collector_sample_id,
      gateByColumnVisibility: true,
    },

    // Missing Laboratory and Processing Filters
    {
      id: 'collected_by_laboratory_typing',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).collected_by_laboratory_typing,
      gateByColumnVisibility: true,
    },
    {
      id: 'subject_age',
      type: 'numberRange' as const,
      defaultValue: [0, 120] as [number, number],
      getValue: (r: T) => (r as any).subject_age,
      gateByColumnVisibility: true,
    },
    {
      id: 'passage_number',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).passage_number,
      gateByColumnVisibility: true,
    },
    {
      id: 'passage_method',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).passage_method,
      gateByColumnVisibility: true,
    },

    // Missing Sequencing Filters
    {
      id: 'library_id',
      type: 'text' as const,
      defaultValue: '',
      getValue: (r: T) => (r as any).library_id,
      gateByColumnVisibility: true,
    },
    {
      id: 'amplicon_pcr_primer_scheme',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).amplicon_pcr_primer_scheme,
      gateByColumnVisibility: true,
    },
    {
      id: 'amplicon_size',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).amplicon_size,
      gateByColumnVisibility: true,
    },
    {
      id: 'flow_cell_barcode',
      type: 'text' as const,
      defaultValue: '',
      getValue: (r: T) => (r as any).flow_cell_barcode,
      gateByColumnVisibility: true,
    },
    {
      id: 'sequencing_kit_number',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).sequencing_kit_number,
      gateByColumnVisibility: true,
    },

    // Missing QC and Analysis Filters
    {
      id: 'gene_name_1',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).gene_name_1,
      gateByColumnVisibility: true,
    },
    {
      id: 'diagnostic_pcr_ct_value_1',
      type: 'numberRange' as const,
      defaultValue: [0, 40] as [number, number],
      getValue: (r: T) => (r as any).diagnostic_pcr_ct_value_1,
      gateByColumnVisibility: true,
    },
    {
      id: 'authors',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).authors,
      gateByColumnVisibility: true,
    },

    // Additional
    {
      id: 'purpose_of_surveillance',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).purpose_of_surveillance,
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
