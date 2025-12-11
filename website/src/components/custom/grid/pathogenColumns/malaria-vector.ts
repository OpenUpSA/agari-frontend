import type { ColumnDef } from '@/components/custom/grid/useDataGrid'
import type { FilterSpec } from '@/components/custom/grid/filters/registry'
import { c } from '@/components/custom/grid/utils'
import type { CommonCaseData } from './types'

export interface MalariaVectorSpecificData {
  organism: string
  sequenced_by: string
  study_id: string
  
  // Database Identifiers
  case_id: string
  sequence_read_accession: string
  assembly_accession: string
  
  // Sample collection and processing
  other_sample_collected_by: string
  study_site_id: string
  population: string
  altitude: number | string
  depth: number | string
  breeding_habitat: string
  mosquito_density: string
  man_biting_rate: string
  anatomical_material: string
  other_anatomical_material: string
  anatomical_part: string
  other_anatomical_part: string
  body_product: string
  other_body_product: string
  environmental_material: string
  other_environmental_material: string
  detection_of_parasite_procedure: string
  other_detection_of_parasite_procedure: string
  biospecimen_processing_date: string
  
  // Insecticide and resistance information
  insecticide_class: string
  insecticide: string
  insecticide_resistance_type: string
  insecticide_resistance_mechanism: string
  
  // Strain and isolation information
  other_organism: string
  
  // Host information
  second_host_subject_id: string
  second_host_scientific_name: string
  other_host_scientific_name: string
  second_host_complex: string
  second_host_strain: string
  second_host_sex: string
  second_host_genotype: string
  second_host_phenotype: string
  infectious_agent: string
  second_host_health_state: string
  attribute_of_vector: string
  second_vector_invasive_status: string
  
  // Specimen processing
  specimen_processing: string
  species_identification_method: string
  anopheles_developmental_stage: string
  
  // Sequencing
  sequencing_assay_type: string
  other_sequencing_assay_type: string
  other_sequencing_instrument: string
  
  // Bioinformatics and QC metrics
  breadth_of_coverage_value: number | string
  depth_of_coverage_value: number | string
  bioinformatics_protocol: string
  other_lineage_clade_name: string
  virulence_factor_gene: string
  resistance_variant: string
  other_resistance_variant: string
}

export type MalariaVectorCaseRow = CommonCaseData & Partial<MalariaVectorSpecificData>

export function getMalariaVectorSpecificColumns(): ColumnDef<MalariaVectorCaseRow>[] {
  return [
    c.text<MalariaVectorCaseRow>('organism', 'Organism', { showByDefault: true, group: 'Pathogen Information' }),
    c.text<MalariaVectorCaseRow>('second_host_scientific_name', 'Scientific Name', { showByDefault: false, group: 'Vector Information' }),
    c.text<MalariaVectorCaseRow>('sequenced_by', 'Sequenced By', { showByDefault: false, group: 'Sequencing Information' }),
    c.text<MalariaVectorCaseRow>('study_id', 'Study ID', { showByDefault: true, group: 'Sample Identification' }),
    
    // Database Identifiers
    c.text<MalariaVectorCaseRow>('case_id', 'Case ID', { showByDefault: false, group: 'Sample Identification' }),
    c.text<MalariaVectorCaseRow>('sequence_read_accession', 'Read Accession', { showByDefault: false, group: 'Sample Identification' }),
    c.text<MalariaVectorCaseRow>('assembly_accession', 'Assembly Accession', { showByDefault: false, group: 'Sample Identification' }),

    // Sample Collection Details
    c.text<MalariaVectorCaseRow>('other_sample_collected_by', 'Other Collected By', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaVectorCaseRow>('study_site_id', 'Site ID', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaVectorCaseRow>('population', 'Population', { showByDefault: false, group: 'Collection Details' }),
    c.number<MalariaVectorCaseRow>('altitude', 'Altitude', { showByDefault: false, group: 'Collection Details' }),
    c.number<MalariaVectorCaseRow>('depth', 'Depth', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaVectorCaseRow>('breeding_habitat', 'Breeding Habitat', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaVectorCaseRow>('mosquito_density', 'Mosquito Density', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaVectorCaseRow>('man_biting_rate', 'Biting Rate', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaVectorCaseRow>('anatomical_material', 'Anatomical Material', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaVectorCaseRow>('other_anatomical_material', 'Other Anatomical Material', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaVectorCaseRow>('anatomical_part', 'Anatomical Part', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaVectorCaseRow>('other_anatomical_part', 'Other Anatomical Part', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaVectorCaseRow>('body_product', 'Body Product', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaVectorCaseRow>('other_body_product', 'Other Body Product', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaVectorCaseRow>('environmental_material', 'Environmental Material', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaVectorCaseRow>('other_environmental_material', 'Other Environmental Material', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaVectorCaseRow>('detection_of_parasite_procedure', 'Parasite Detection', { showByDefault: false, group: 'Collection Details' }),
    c.text<MalariaVectorCaseRow>('other_detection_of_parasite_procedure', 'Other Parasite Detection', { showByDefault: false, group: 'Collection Details' }),
    c.date<MalariaVectorCaseRow>('biospecimen_processing_date', 'Processing Date', { showByDefault: false, group: 'Collection Details' }),

    // Insecticide and Resistance Information
    c.text<MalariaVectorCaseRow>('insecticide_class', 'Insecticide Class', { showByDefault: false, group: 'Insecticide Resistance' }),
    c.text<MalariaVectorCaseRow>('insecticide', 'Insecticide Type', { showByDefault: false, group: 'Insecticide Resistance' }),
    c.text<MalariaVectorCaseRow>('insecticide_resistance_type', 'Resistance Type', { showByDefault: false, group: 'Insecticide Resistance' }),
    c.text<MalariaVectorCaseRow>('insecticide_resistance_mechanism', 'Resistance Mechanism', { showByDefault: false, group: 'Insecticide Resistance' }),

    // Pathogen Information
    c.text<MalariaVectorCaseRow>('other_organism', 'Other Organism', { showByDefault: false, group: 'Pathogen Information' }),

    // Vector/Host Information
    c.text<MalariaVectorCaseRow>('second_host_subject_id', 'Subject ID', { showByDefault: false, group: 'Vector Information' }),
    c.text<MalariaVectorCaseRow>('other_host_scientific_name', 'Other Scientific Name', { showByDefault: false, group: 'Vector Information' }),
    c.text<MalariaVectorCaseRow>('second_host_complex', 'Complex', { showByDefault: false, group: 'Vector Information' }),
    c.text<MalariaVectorCaseRow>('second_host_strain', 'Strain', { showByDefault: false, group: 'Vector Information' }),
    c.text<MalariaVectorCaseRow>('second_host_sex', 'Sex', { showByDefault: false, group: 'Vector Information' }),
    c.text<MalariaVectorCaseRow>('second_host_genotype', 'Genotype', { showByDefault: false, group: 'Vector Information' }),
    c.text<MalariaVectorCaseRow>('second_host_phenotype', 'Phenotype', { showByDefault: false, group: 'Vector Information' }),
    c.text<MalariaVectorCaseRow>('infectious_agent', 'Infectious Agent', { showByDefault: false, group: 'Vector Information' }),
    c.text<MalariaVectorCaseRow>('second_host_health_state', 'Health State', { showByDefault: false, group: 'Vector Information' }),
    c.text<MalariaVectorCaseRow>('attribute_of_vector', 'Vector Attributes', { showByDefault: false, group: 'Vector Information' }),
    c.text<MalariaVectorCaseRow>('second_vector_invasive_status', 'Invasive Status', { showByDefault: false, group: 'Vector Information' }),

    // Specimen Processing
    c.text<MalariaVectorCaseRow>('specimen_processing', 'Specimen Processing', { showByDefault: false, group: 'Processing Information' }),
    c.text<MalariaVectorCaseRow>('species_identification_method', 'Identification Method', { showByDefault: false, group: 'Processing Information' }),
    c.text<MalariaVectorCaseRow>('anopheles_developmental_stage', 'Development Stage', { showByDefault: false, group: 'Processing Information' }),

    // Sequencing
    c.text<MalariaVectorCaseRow>('sequencing_assay_type', 'Sequencing Assay', { showByDefault: false, group: 'Sequencing Information' }),
    c.text<MalariaVectorCaseRow>('other_sequencing_assay_type', 'Other Sequencing Assay', { showByDefault: false, group: 'Sequencing Information' }),
    c.text<MalariaVectorCaseRow>('other_sequencing_instrument', 'Other Sequencing Instrument', { showByDefault: false, group: 'Sequencing Information' }),

    // Bioinformatics & QC
    c.number<MalariaVectorCaseRow>('breadth_of_coverage_value', 'Coverage Breadth', { showByDefault: false, group: 'Sequencing Quality' }),
    c.number<MalariaVectorCaseRow>('depth_of_coverage_value', 'Coverage Depth', { showByDefault: false, group: 'Sequencing Quality' }),
    c.text<MalariaVectorCaseRow>('bioinformatics_protocol', 'Bioinformatics Protocol', { showByDefault: false, group: 'Sequencing Quality' }),
    c.text<MalariaVectorCaseRow>('other_lineage_clade_name', 'Other Lineage Name', { showByDefault: false, group: 'Sequencing Quality' }),
    c.text<MalariaVectorCaseRow>('virulence_factor_gene', 'Virulence Factor', { showByDefault: false, group: 'Sequencing Quality' }),
    c.text<MalariaVectorCaseRow>('resistance_variant', 'Resistance Variant', { showByDefault: false, group: 'Sequencing Quality' }),
    c.text<MalariaVectorCaseRow>('other_resistance_variant', 'Other Resistance Variant', { showByDefault: false, group: 'Sequencing Quality' }),
  ]
}

export function getMalariaVectorSpecificFilters<T extends MalariaVectorCaseRow>(): FilterSpec<T, any>[] {
  const filters: FilterSpec<T, any>[] = [
    {
      id: 'organism',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).organism,
      gateByColumnVisibility: false,
    },
    {
      id: 'second_host_scientific_name',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).second_host_scientific_name,
      gateByColumnVisibility: true,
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
      id: 'study_id',
      type: 'text' as const,
      defaultValue: '',
      getValue: (r: T) => (r as any).study_id,
      gateByColumnVisibility: true,
    },
    
    // Database Identifiers (positions 4-6)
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
    
    // Sample Collection Details (positions 7-24)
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
      id: 'altitude',
      type: 'numberRange' as const,
      defaultValue: [0, 0] as [number, number],
      getValue: (r: T) => (r as any).altitude,
      gateByColumnVisibility: true,
    },
    {
      id: 'depth',
      type: 'numberRange' as const,
      defaultValue: [0, 0] as [number, number],
      getValue: (r: T) => (r as any).depth,
      gateByColumnVisibility: true,
    },
    {
      id: 'breeding_habitat',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).breeding_habitat,
      gateByColumnVisibility: true,
    },
    {
      id: 'mosquito_density',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).mosquito_density,
      gateByColumnVisibility: true,
    },
    {
      id: 'man_biting_rate',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).man_biting_rate,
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
      id: 'other_anatomical_material',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_anatomical_material,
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
      id: 'other_anatomical_part',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_anatomical_part,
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
      id: 'other_body_product',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_body_product,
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
      id: 'other_environmental_material',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_environmental_material,
      gateByColumnVisibility: true,
    },
    {
      id: 'detection_of_parasite_procedure',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).detection_of_parasite_procedure,
      gateByColumnVisibility: true,
    },
    {
      id: 'other_detection_of_parasite_procedure',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_detection_of_parasite_procedure,
      gateByColumnVisibility: true,
    },
    {
      id: 'biospecimen_processing_date',
      type: 'dateRange' as const,
      defaultValue: { from: undefined, to: undefined },
      getValue: (r: T) => (r as any).biospecimen_processing_date,
      gateByColumnVisibility: true,
    },

    // Insecticide Resistance (positions 25-28)
    {
      id: 'insecticide_class',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).insecticide_class,
      gateByColumnVisibility: true,
    },
    {
      id: 'insecticide',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).insecticide,
      gateByColumnVisibility: true,
    },
    {
      id: 'insecticide_resistance_type',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).insecticide_resistance_type,
      gateByColumnVisibility: true,
    },
    {
      id: 'insecticide_resistance_mechanism',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).insecticide_resistance_mechanism,
      gateByColumnVisibility: true,
    },

    // Pathogen Information (position 29)
    {
      id: 'other_organism',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).other_organism,
      gateByColumnVisibility: true,
    },

    // Vector/Host Information (positions 30-40)
    {
      id: 'second_host_subject_id',
      type: 'text' as const,
      defaultValue: '',
      getValue: (r: T) => (r as any).second_host_subject_id,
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
      id: 'second_host_complex',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).second_host_complex,
      gateByColumnVisibility: true,
    },
    {
      id: 'second_host_strain',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).second_host_strain,
      gateByColumnVisibility: true,
    },
    {
      id: 'second_host_sex',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).second_host_sex,
      gateByColumnVisibility: true,
    },
    {
      id: 'second_host_genotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).second_host_genotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'second_host_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).second_host_phenotype,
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
      id: 'second_host_health_state',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).second_host_health_state,
      gateByColumnVisibility: true,
    },
    {
      id: 'attribute_of_vector',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).attribute_of_vector,
      gateByColumnVisibility: true,
    },
    {
      id: 'second_vector_invasive_status',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).second_vector_invasive_status,
      gateByColumnVisibility: true,
    },

    // Specimen Processing (positions 41-43)
    {
      id: 'specimen_processing',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).specimen_processing,
      gateByColumnVisibility: true,
    },
    {
      id: 'species_identification_method',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).species_identification_method,
      gateByColumnVisibility: true,
    },
    {
      id: 'anopheles_developmental_stage',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).anopheles_developmental_stage,
      gateByColumnVisibility: true,
    },

    // Sequencing (positions 44-46)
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

    // Bioinformatics & QC (positions 47-52)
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
    {
      id: 'virulence_factor_gene',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).virulence_factor_gene,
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
