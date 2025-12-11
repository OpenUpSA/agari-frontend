import type { ColumnDef } from '@/components/custom/grid/useDataGrid'
import type { FilterSpec } from '@/components/custom/grid/filters/registry'
import { c } from '@/components/custom/grid/utils'
import type { CommonCaseData } from './types'

export interface CholeraSpecificData {
  // Database Identifiers
  sra_accession: string
  case_identifier: string

  // Demographic data
  subject_age_unit: string
  subject_sex: string
  subject_disease_outcome: string

  // Treatment and Vaccination
  vaccination_status: string
  number_of_vaccine_doses_received: number | string
  date_of_last_vaccine_dose: string

  // Geographic Location (additional to common)
  geo_loc_name_city: string

  // Travel History
  destination_of_most_recent_travel_country: string
  most_recent_departure_date: string

  // Sample collection and processing
  sample_receive_date: string
  specimen_source_material_category: string
  biospecimen: string
  collection_device: string
  nucleic_acid_extraction_method: string

  // Bioinformatics and QC metrics
  sequencing_depth: number | string
  median_read_depth: number | string
  sequence_assembly_software_name: string
  sequence_assembly_software_version: string
  assembly_genome_size: number | string
  consensus_genome_length: number | string
  n50: number | string
  percent_gc: number | string

  // Lineage and variant information
  serogroup: string
  serotype: string
  lineage_name: string
  biotype: string

  // Antimicrobial susceptibility testing result (7 total)
  azithromycin_resistance_phenotype: string
  chloramphenicol_resistance_phenotype: string
  trimethoprim_sulfamethoxazole_resistance_phenotype: string
  sulfinamides_resistance_phenotype: string
  ampicillin_resistance_phenotype: string
  tretracycline_or_doxycycline_resistance_phenotype: string
  ciprofloxacin_resistance_phenotype: string

  // Genomic features
  resistance_genes: string
  virulence_factor_gene: string
  other_virulence_factor_gene: string
  plasmids_identified: string
  other_plasmids_identified: string
  sequencing_typing_method: string
  sequencing_type: string
}

export type CholeraCaseRow = CommonCaseData & Partial<CholeraSpecificData>

export function getCholeraSpecificColumns(): ColumnDef<CholeraCaseRow>[] {
  return [
    // Database Identifiers
    c.text<CholeraCaseRow>('sra_accession', 'SRA Accession', { showByDefault: false, group: 'Sample Identification' }),
    c.text<CholeraCaseRow>('case_identifier', 'Case ID', { showByDefault: false, group: 'Sample Identification' }),

    // Demographic data
    c.text<CholeraCaseRow>('subject_age_unit', 'Age Unit', { showByDefault: false, group: 'Subject Information' }),
    c.text<CholeraCaseRow>('subject_sex', 'Subject Sex', { showByDefault: false, group: 'Subject Information' }),
    c.text<CholeraCaseRow>('subject_disease_outcome', 'Disease Outcome', { showByDefault: false, group: 'Subject Information' }),

    // Treatment and Vaccination
    c.text<CholeraCaseRow>('vaccination_status', 'Vaccination Status', { showByDefault: false, group: 'Vaccination' }),
    c.number<CholeraCaseRow>('number_of_vaccine_doses_received', 'Vaccine Doses', { showByDefault: false, group: 'Vaccination' }),
    c.date<CholeraCaseRow>('date_of_last_vaccine_dose', 'Last Vaccine', { showByDefault: false, group: 'Vaccination' }),

    // Geographic Location (additional to common)
    c.text<CholeraCaseRow>('geo_loc_name_city', 'City', { showByDefault: false, group: 'Geographic Information' }),

    // Travel History
    c.text<CholeraCaseRow>('destination_of_most_recent_travel_country', 'Recent Destination', { showByDefault: false, group: 'Travel History' }),
    c.date<CholeraCaseRow>('most_recent_departure_date', 'Departure Date', { showByDefault: false, group: 'Travel History' }),

    // Sample collection and processing
    c.date<CholeraCaseRow>('sample_receive_date', 'Receive Date', { showByDefault: false, group: 'Collection Details' }),
    c.text<CholeraCaseRow>('specimen_source_material_category', 'Source Material', { showByDefault: false, group: 'Collection Details' }),
    c.text<CholeraCaseRow>('biospecimen', 'Biospecimen', { showByDefault: false, group: 'Collection Details' }),
    c.text<CholeraCaseRow>('collection_device', 'Collection Device', { showByDefault: false, group: 'Collection Details' }),
    c.text<CholeraCaseRow>('nucleic_acid_extraction_method', 'Extraction Method', { showByDefault: false, group: 'Collection Details' }),

    // Bioinformatics and QC metrics
    c.number<CholeraCaseRow>('sequencing_depth', 'Read Depth', { showByDefault: false, group: 'Sequencing Quality' }),
    c.number<CholeraCaseRow>('median_read_depth', 'Median Depth', { showByDefault: false, group: 'Sequencing Quality' }),
    c.text<CholeraCaseRow>('sequence_assembly_software_name', 'Assembly Software', { showByDefault: false, group: 'Sequencing Quality' }),
    c.text<CholeraCaseRow>('sequence_assembly_software_version', 'Software Version', { showByDefault: false, group: 'Sequencing Quality' }),
    c.number<CholeraCaseRow>('assembly_genome_size', 'Genome Size', { showByDefault: false, group: 'Sequencing Quality' }),
    c.number<CholeraCaseRow>('consensus_genome_length', 'Genome Length', { showByDefault: false, group: 'Sequencing Quality' }),
    c.number<CholeraCaseRow>('n50', 'N50 Value', { showByDefault: false, group: 'Sequencing Quality' }),
    c.number<CholeraCaseRow>('percent_gc', 'GC Content', { showByDefault: false, group: 'Sequencing Quality' }),

    // Lineage and variant information
    c.text<CholeraCaseRow>('serogroup', 'Serogroup', { showByDefault: false, group: 'Pathogen Typing' }),
    c.text<CholeraCaseRow>('serotype', 'Serotype', { showByDefault: false, group: 'Pathogen Typing' }),
    c.text<CholeraCaseRow>('biotype', 'Biotype', { showByDefault: false, group: 'Pathogen Typing' }),
    // lineage_name is already in common columns

    // Genomic features
    c.text<CholeraCaseRow>('sequencing_typing_method', 'Typing Method', { showByDefault: false, group: 'Molecular Typing' }),
    c.text<CholeraCaseRow>('sequencing_type', 'Sequence Type', { showByDefault: false, group: 'Molecular Typing' }),
    c.text<CholeraCaseRow>('plasmids_identified', 'Plasmid Identified', { showByDefault: false, group: 'Genomic Features' }),
    c.text<CholeraCaseRow>('other_plasmids_identified', 'Other Plasmid', { showByDefault: false, group: 'Genomic Features' }),
    c.text<CholeraCaseRow>('virulence_factor_gene', 'Virulence Gene', { showByDefault: false, group: 'Genomic Features' }),
    c.text<CholeraCaseRow>('other_virulence_factor_gene', 'Other Virulence Gene', { showByDefault: false, group: 'Genomic Features' }),
    c.text<CholeraCaseRow>('resistance_genes', 'Resistance Gene', { showByDefault: false, group: 'Genomic Features' }),

    // Antimicrobial susceptibility testing (7 total)
    c.text<CholeraCaseRow>('azithromycin_resistance_phenotype', 'Azithromycin Result', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<CholeraCaseRow>('chloramphenicol_resistance_phenotype', 'Chloramphenicol Result', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<CholeraCaseRow>('trimethoprim_sulfamethoxazole_resistance_phenotype', 'TMP-SMX Result', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<CholeraCaseRow>('sulfinamides_resistance_phenotype', 'Sulfinamide Result', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<CholeraCaseRow>('ampicillin_resistance_phenotype', 'Ampicillin Result', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<CholeraCaseRow>('tretracycline_or_doxycycline_resistance_phenotype', 'Tetra/Doxy Result', { showByDefault: false, group: 'Antimicrobial Resistance' }),
    c.text<CholeraCaseRow>('ciprofloxacin_resistance_phenotype', 'Ciprofloxacin Result', { showByDefault: false, group: 'Antimicrobial Resistance' }),
  ]
}

export function getCholeraSpecificFilters<T extends CholeraCaseRow>(): FilterSpec<T, any>[] {
  const filters: FilterSpec<T, any>[] = [
    // Database Identifiers
    {
      id: 'sra_accession',
      type: 'text' as const,
      defaultValue: '',
      getValue: (r: T) => (r as any).sra_accession,
      gateByColumnVisibility: true,
    },
    {
      id: 'case_identifier',
      type: 'text' as const,
      defaultValue: '',
      getValue: (r: T) => (r as any).case_identifier,
      gateByColumnVisibility: true,
    },

    // Sample Collection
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
      id: 'collection_device',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).collection_device,
      gateByColumnVisibility: true,
    },
    {
      id: 'sample_receive_date',
      type: 'dateRange' as const,
      defaultValue: { from: undefined, to: undefined },
      getValue: (r: T) => (r as any).sample_receive_date,
      gateByColumnVisibility: true,
    },
    {
      id: 'nucleic_acid_extraction_method',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).nucleic_acid_extraction_method,
      gateByColumnVisibility: true,
    },

    // Demographics
    {
      id: 'subject_age_unit',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).subject_age_unit,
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
      id: 'subject_disease_outcome',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).subject_disease_outcome,
      gateByColumnVisibility: true,
    },

    // Vaccination
    {
      id: 'vaccination_status',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).vaccination_status,
      gateByColumnVisibility: true,
    },

    // Lineage/Typing
    {
      id: 'serogroup',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).serogroup,
      gateByColumnVisibility: true,
    },
    {
      id: 'serotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).serotype,
      gateByColumnVisibility: true,
    },

    // Antimicrobial Resistance
    {
      id: 'azithromycin_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).azithromycin_resistance_phenotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'chloramphenicol_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).chloramphenicol_resistance_phenotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'trimethoprim_sulfamethoxazole_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).trimethoprim_sulfamethoxazole_resistance_phenotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'sulfinamides_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).sulfinamides_resistance_phenotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'ampicillin_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).ampicillin_resistance_phenotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'tretracycline_or_doxycycline_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).tretracycline_or_doxycycline_resistance_phenotype,
      gateByColumnVisibility: true,
    },
    {
      id: 'ciprofloxacin_resistance_phenotype',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).ciprofloxacin_resistance_phenotype,
      gateByColumnVisibility: true,
    },

    // Genomic Features
    {
      id: 'resistance_genes',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).resistance_genes,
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
      id: 'plasmids_identified',
      type: 'multiSelect' as const,
      defaultValue: new Set<string>(),
      getValue: (r: T) => (r as any).plasmids_identified,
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
